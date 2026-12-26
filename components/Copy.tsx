"use client";
import { useState } from "react";
import { Button } from "./ui";
export function Copy({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState<"" | "yes" | "no">("");
  return <span className="inline-flex items-center gap-3"><Button kind="plain" onClick={async () => { try { await navigator.clipboard.writeText(text); setDone("yes"); } catch { setDone("no"); } }}>{label}</Button><span role="status">{done === "yes" ? "Copied" : done === "no" ? "Select the text and copy it" : ""}</span></span>;
}
