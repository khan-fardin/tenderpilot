"use client";
import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from "react";
import { createSeed, rollForward } from "@/data/seed";
import { act, type Action } from "@/lib/actions";
import { translate, type Key, type Lang } from "@/lib/i18n";
import { State, type User } from "@/lib/types";

const KEY = "tenderpilot.v1", LANG = "tenderpilot.lang", TOUR = "tenderpilot.tour";
// Storage can be blocked or full. The app then keeps working from memory.
export const storage = {
  get(k: string) { try { return window.localStorage.getItem(k); } catch { return null; } },
  set(k: string, v: string) { try { window.localStorage.setItem(k, v); return true; } catch { return false; } },
  clear() { try { [KEY, LANG, TOUR].forEach((k) => window.localStorage.removeItem(k)); } catch { /* nothing stored */ } },
};
function load(): State {
  const raw = storage.get(KEY);
  if (raw) try { const p = State.safeParse(JSON.parse(raw)); if (p.success) return rollForward(p.data); } catch { /* damaged data: start again */ }
  return createSeed();
}

type Ctx = {
  state: State | null; user: User | null; saved: boolean; lang: Lang; setLang: (l: Lang) => void; t: (k: Key) => string;
  run: (a: Action) => { ok: boolean; message: string }; setUser: (id: string) => void; reset: () => void; wipe: () => void;
  tourDone: boolean; finishTour: () => void;
};
const C = createContext<Ctx | null>(null);
export const useStore = () => useContext(C)!;

export function StoreProvider({ children }: { children: ReactNode }) {
  const path = usePathname();
  const ref = useRef<State | null>(null);
  const [state, set] = useState<State | null>(null);
  const [saved, setSaved] = useState(true);
  const [lang, setL] = useState<Lang>("en");
  const [tourDone, setTour] = useState(true);

  useEffect(() => {
    const read = () => { ref.current = load(); set(ref.current); };
    read();
    setL(storage.get(LANG) === "bn" ? "bn" : "en");
    setTour(storage.get(TOUR) === "done");
    const onStorage = (e: StorageEvent) => { if (e.key === KEY) read(); };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);

  const put = useCallback((s: State) => { ref.current = s; set(s); setSaved(storage.set(KEY, JSON.stringify(s))); }, []);
  // A first visit starts as the bid manager, or as the admin when /admin is opened directly.
  const who = useCallback((s: State) => s.users.find((u) => u.id === (s.currentUserId ?? (path.startsWith("/admin") ? "u-arif" : "u-nadia"))) ?? s.users[0], [path]);

  const value = useMemo<Ctx>(() => ({
    state, user: state && who(state), saved, lang, t: (k) => translate(k, lang),
    setLang: (l) => { setL(l); storage.set(LANG, l); },
    run: (a) => {
      const s = ref.current;
      if (!s) return { ok: false, message: "The workspace is still loading." };
      const r = act(s, a, who(s));
      put(r.state);
      return { ok: r.ok, message: r.message };
    },
    setUser: (id) => ref.current && put({ ...ref.current, currentUserId: id }),
    reset: () => { const keep = ref.current?.currentUserId ?? null; put({ ...createSeed(), currentUserId: keep }); },
    wipe: () => { storage.clear(); ref.current = createSeed(); set(ref.current); setL("en"); setTour(false); },
    tourDone, finishTour: () => { setTour(true); storage.set(TOUR, "done"); },
  }), [state, saved, lang, tourDone, put, who]);
  return <C.Provider value={value}>{children}</C.Provider>;
}

export type Live = Omit<Ctx, "state" | "user"> & { s: State; user: User };
/** Shows a loading state until browser data is ready, then passes it in. */
export function withState<P extends object>(Inner: ComponentType<P & Live>) {
  return function Loaded(props: P) {
    const { state, user, ...rest } = useStore();
    if (!state || !user) return <div role="status" className="rounded-lg border border-line bg-card p-5 text-soft">Loading the workspace…<noscript> This part needs JavaScript.</noscript></div>;
    return <Inner {...props} {...rest} s={state} user={user} />;
  };
}
