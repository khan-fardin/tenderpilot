"use client";
import { useRouter } from "next/navigation";
import { useStore } from "./Store";
import { Button, LinkButton } from "./ui";

/** One click sets the demo role and opens the workspace. */
export function Enter({ userId, to, label }: { userId: string; to: string; label: string }) {
  const router = useRouter(), { state, setUser } = useStore();
  return <Button disabled={!state} onClick={() => { setUser(userId); router.push(to); }}>{label}</Button>;
}
export function TryButtons() {
  const { t } = useStore();
  return <div className="flex flex-wrap gap-3"><LinkButton href="/demo-user">{t("bManager")}</LinkButton><LinkButton kind="plain" href="/demo-admin">{t("bAdmin")}</LinkButton></div>;
}
