"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import type { Key } from "@/lib/i18n";
import { StoreProvider, useStore } from "./Store";

const NAV: { group: Key; items: [Key, string][] }[] = [
  { group: "workspace", items: [["dashboard", "/app"], ["extract", "/app/extract"], ["score", "/app/score"], ["draft", "/app/draft"], ["review", "/app/review"], ["readiness", "/app/readiness"], ["addendum", "/app/addendum"], ["tracker", "/app/tracker"]] },
  { group: "control", items: [["audit", "/audit"], ["admin", "/admin"]] },
  { group: "about", items: [["features", "/features"], ["data", "/data"], ["security", "/security"], ["architecture", "/architecture"], ["presentation", "/presentation"], ["pitchdeck", "/pitchdeck"], ["launch", "/launch"]] },
];

function Nav() {
  const { t } = useStore(), path = usePathname();
  return (
    <nav aria-label="Main" className="grid gap-5">
      {NAV.map((g) => (
        <div key={g.group}>
          <p className="mb-1 px-3 text-sm font-semibold text-soft">{t(g.group)}</p>
          <ul>{g.items.map(([k, href]) => (
            <li key={href}><Link href={href} aria-current={path === href ? "page" : undefined} className={`flex min-h-10 items-center rounded-md px-3 ${path === href ? "bg-leaf font-semibold text-white" : "hover:bg-leaf-pale"}`}>{t(k)}</Link></li>
          ))}</ul>
        </div>
      ))}
    </nav>
  );
}

function Frame({ children }: { children: ReactNode }) {
  const { t, lang, setLang, state, user, setUser, saved } = useStore();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  const landing = path === "/";
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-3">Skip to content</a>
      <p className="max-w-none bg-amber-pale px-4 py-1.5 text-center text-sm text-amber-ink"><strong>Synthetic data.</strong> Every buyer, person and bid here is fictional.</p>
      <header className="border-b border-line bg-card">
        <div className="mx-auto flex max-w-[84rem] flex-wrap items-center gap-2 px-4 py-3 sm:gap-4">
          <Link href="/" className="mr-auto font-head text-xl font-bold text-leaf-deep">TenderPilot</Link>
          {!landing && state && user && (
            <label className="flex items-center gap-2 text-sm"><span className="hidden sm:inline">Demo role</span>
              <select aria-label="Demo role" value={user.id} onChange={(e) => setUser(e.target.value)} className="min-h-10 w-24 rounded-md border border-[#87938b] bg-white px-1 sm:w-48 sm:px-2">
                {state.users.map((u) => <option key={u.id} value={u.id}>{u.name}, {u.title}</option>)}
              </select>
            </label>
          )}
          <button type="button" onClick={() => setLang(lang === "en" ? "bn" : "en")} className="min-h-10 rounded-md border border-[#87938b] bg-white px-2 text-sm font-semibold sm:px-3 hover:bg-leaf-pale" lang={lang === "en" ? "bn" : "en"}>{lang === "en" ? "বাংলা" : "English"}</button>
          <button type="button" aria-expanded={open} aria-controls="mobile-nav" onClick={() => setOpen(!open)} className={`min-h-10 rounded-md border border-[#87938b] bg-white px-2 text-sm font-semibold sm:px-3 ${landing ? "" : "lg:hidden"}`}>{open ? t("close") : t("menu")}</button>
        </div>
        {open && <div id="mobile-nav" className={`border-t border-line px-4 py-4 ${landing ? "" : "lg:hidden"}`}><Nav /></div>}
      </header>
      {lang === "bn" && <p lang="en" className="max-w-none border-b border-line px-4 py-1.5 text-center text-sm text-soft">Bangla covers navigation, dashboard headings and main buttons. Documents and drafts are English in this version.</p>}
      {!saved && <p role="status" className="max-w-none px-4 py-1.5 text-center text-sm text-amber-ink">This browser blocks storage, so changes last only until you close the page.</p>}
      {landing ? <main id="main">{children}</main> : (
        <div className="mx-auto flex max-w-[84rem] gap-8 px-4 py-6">
          <aside className="hidden w-52 shrink-0 lg:block"><Nav /></aside>
          <main id="main" className="min-w-0 flex-1">{children}</main>
        </div>
      )}
      <footer className="mt-12 border-t border-line px-4 py-6 text-center text-sm text-soft"><p className="mx-auto">TenderPilot prepares bids and records status. It never submits to a buyer’s portal and gives no legal advice.</p></footer>
    </>
  );
}
export const Shell = ({ children }: { children: ReactNode }) => <StoreProvider><Frame>{children}</Frame></StoreProvider>;
