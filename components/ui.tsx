import type { ButtonHTMLAttributes, ReactNode } from "react";
import Link from "next/link";

const BTN = "inline-flex items-center justify-center min-h-11 rounded-md px-4 py-2 font-semibold transition-colors";
const KIND = {
  primary: "bg-leaf text-white hover:bg-leaf-deep disabled:bg-[#dfe4dc] disabled:text-soft",
  plain: "border border-[#87938b] bg-white text-ink hover:bg-leaf-pale disabled:bg-[#eceee8] disabled:text-soft",
};
export function Button({ kind = "primary", className = "", ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { kind?: keyof typeof KIND }) {
  return <button type="button" className={`${BTN} ${KIND[kind]} ${className}`} {...p} />;
}
export function LinkButton({ href, kind = "primary", children }: { href: string; kind?: keyof typeof KIND; children: ReactNode }) {
  return <Link href={href} className={`${BTN} ${KIND[kind]}`}>{children}</Link>;
}

// Status always has a symbol and a word, never color alone.
const TONE = { good: ["bg-leaf-pale text-leaf-deep", "✓"], warn: ["bg-amber-pale text-amber-ink", "!"], stop: ["bg-stop-pale text-stop", "✕"], plain: ["bg-[#e9ece5] text-ink", ""] } as const;
export type Tone = keyof typeof TONE;
export function Badge({ tone = "plain", children }: { tone?: Tone; children: ReactNode }) {
  const [cls, mark] = TONE[tone];
  return <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded px-2 py-0.5 text-sm font-semibold ${cls}`}>{mark && <span aria-hidden="true">{mark}</span>}{children}</span>;
}
export const statusTone = (s: string): Tone =>
  ["Approved", "Valid", "Ready", "Submitted", "Won", "Go", "Works", "Pass", "pass", "ok"].includes(s) ? "good"
  : ["Expired", "Missing", "Blocked", "No-go", "Not built", "Fail", "fail", "blocked", "Lost"].includes(s) ? "stop"
  : ["Needs person", "Needs re-approval", "Review", "Not run", "not run"].includes(s) ? "warn" : "plain";
export const Status = ({ children }: { children: string }) => <Badge tone={statusTone(children)}>{children}</Badge>;

export function Notice({ tone = "plain", title, children, live }: { tone?: Tone; title?: string; children?: ReactNode; live?: boolean }) {
  const edge = { good: "border-leaf bg-leaf-pale", warn: "border-[#c98a1b] bg-amber-pale", stop: "border-stop bg-stop-pale", plain: "border-line bg-card" }[tone];
  return <div role={live ? (tone === "stop" ? "alert" : "status") : undefined} className={`rounded-md border px-4 py-3 ${edge}`}>{title && <p className="font-semibold">{title}</p>}{children && <div>{children}</div>}</div>;
}
export function Panel({ title, children, aside }: { title?: ReactNode; children: ReactNode; aside?: ReactNode }) {
  return <section className="min-w-0 rounded-lg border border-line bg-card p-4 sm:p-5">{(title || aside) && <div className="mb-3 flex flex-wrap items-center justify-between gap-2">{title && <h2>{title}</h2>}{aside}</div>}{children}</section>;
}
/** Wide tables scroll inside this box, never the page. */
export function TableBox({ label, children }: { label: string; children: ReactNode }) {
  return <div role="region" aria-label={label} tabIndex={0} className="overflow-x-auto rounded-md border border-line bg-white">{children}</div>;
}
export function Table({ label, head, rows }: { label: string; head: string[]; rows: ReactNode[][] }) {
  return <TableBox label={label}><table><thead><tr>{head.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody></table></TableBox>;
}
export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return <label className="block"><span className="mb-1 block font-semibold">{label}</span>{children}{hint && <span className="mt-1 block text-sm text-soft">{hint}</span>}</label>;
}
export function PageHead({ title, children }: { title: string; children?: ReactNode }) {
  return <header className="mb-6"><h1>{title}</h1>{children && <div className="mt-2 text-soft">{children}</div>}</header>;
}
export const Stack = ({ children }: { children: ReactNode }) => <div className="grid min-w-0 gap-5">{children}</div>;
export function Meter({ value, max, tone = "good", label }: { value: number; max: number; tone?: Tone; label: string }) {
  return <div role="img" aria-label={`${label}: ${value} of ${max}`} className="meter h-2.5 overflow-hidden rounded-full bg-[#dfe4dc]"><span className={`block h-full rounded-full ${tone === "stop" ? "bg-stop" : tone === "warn" ? "bg-[#c98a1b]" : "bg-leaf"}`} style={{ width: `${max ? Math.min(100, (100 * value) / max) : 0}%` }} /></div>;
}
export const EngineLabel = ({ engine }: { engine: string }) => <Badge>Engine: {engine}</Badge>;
