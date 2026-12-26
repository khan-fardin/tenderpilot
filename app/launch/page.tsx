import type { Metadata } from "next";
import { Copy } from "@/components/Copy";
import { Badge, PageHead, Panel, Stack, Table } from "@/components/ui";
import { CALENDAR, EMAIL, EMAIL_SUBJECT, PILOT, PLAN, POST } from "@/content/launch";

export const metadata: Metadata = { title: "Launch plan" };
export default function Page() {
  let day = 0;
  return (
    <>
      <PageHead title="Launch plan"><p>First 100 customers, starting with software firms in Dhaka. Every number here is a target, not a result.</p></PageHead>
      <Stack>
        <Panel title="Offer"><p>A 14-day pilot on one live bid.</p><div className="mt-3"><Table label="Pilot targets" head={["Pilot measure", "Target"]} rows={PILOT} /></div></Panel>
        <Panel title="First 100 customers" aside={<Badge>Target</Badge>}><Table label="First 100 customers" head={["Customers", "Channel", "Owner", "Weekly target", "Measure"]} rows={[...PLAN.map((p) => [<strong key="t">{p.target}</strong>, p.channel, p.owner, <span key="w" className="whitespace-nowrap">{p.weekly}</span>, <div key="m" className="min-w-52">{p.measure}</div>]), [<strong key="s">{PLAN.reduce((a, p) => a + p.target, 0)}</strong>, "Total", "", "12 weeks", ""]]} /></Panel>
        <Panel title="Launch post" aside={<Copy text={POST} label="Copy post" />}><div className="whitespace-pre-line rounded-md border border-line bg-white p-4"><p>{POST}</p></div></Panel>
        <Panel title="Email" aside={<Copy text={`Subject: ${EMAIL_SUBJECT}\n\n${EMAIL}`} label="Copy email" />}><p className="mb-2"><strong>Subject:</strong> {EMAIL_SUBJECT}</p><div className="whitespace-pre-line rounded-md border border-line bg-white p-4"><p>{EMAIL}</p></div><p className="mt-2 text-sm text-soft">{EMAIL.split(/\s+/).length} words</p></Panel>
        <Panel title="30-day calendar"><div className="grid gap-5 md:grid-cols-2">{CALENDAR.map(([w, items]) => <div key={w}><h3 className="mb-2">{w}</h3><ul className="grid gap-1">{items.map((x) => <li key={x} className="flex gap-3"><span className="w-14 shrink-0 font-semibold tabular-nums">Day {++day}</span><span>{x}</span></li>)}</ul></div>)}</div></Panel>
      </Stack>
    </>
  );
}
