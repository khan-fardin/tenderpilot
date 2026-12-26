"use client";
import { useStore } from "./Store";
export function DashTitle() { const { t } = useStore(); return <h1 className="mb-2">{t("dashboard")}</h1>; }
