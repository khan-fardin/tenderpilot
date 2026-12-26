"use client";
import Link from "next/link";
import { useState } from "react";
import { withState } from "../Store";
import { Button, LinkButton, Meter, Notice, Panel, Stack, Status, Table } from "../ui";
import { gate } from "@/lib/actions";
import { daysLeft, fmtDateTime } from "@/lib/dates";
import { opportunityReadiness } from "@/lib/scoring";

const TOUR = [
  ["Find the requirements", "Extract reads the RFP and lists each clause as Mandatory or Optional.", "/app/extract"],
  ["Decide whether to bid", "Go/no-go scores five factors and shows the reason for each.", "/app/score"],
  ["Draft from evidence", "Every sentence cites a record. Clauses without evidence go to a person.", "/app/draft"],
  ["Review and approve", "Assign an owner, comment, then approve. The audit log records each step.", "/app/review"],
  ["Check and track", "Readiness blocks a bid with an expired document. The tracker records submission.", "/app/readiness"],
] as const;

export const Dashboard = withState(function Dashboard({ s, user, t, tourDone, finishTour }) {
  const [step, setStep] = useState(0), now = new Date();
  const [title, text, href] = TOUR[step];
  const attention = s.opportunities.filter((o) => ["Preparing", "Ready"].includes(o.status)).flatMap((o) => gate(s, o, now).reasons.map((r) => ({ o, r })));
  const refused = s.answers.filter((a) => a.status === "Needs person" && a.requirementId.startsWith("A-")).length;
  return (
    <Stack>
      <p className="text-lg">{t("hello")}, {user.name}.</p>
      {!tourDone && (
        <section aria-label="Tour" className="rounded-lg bg-leaf-deep p-5 text-white">
          <p className="text-sm">Tour, step {step + 1} of {TOUR.length}</p>
          <h2 className="mt-1">{title}</h2><p className="mt-1">{text} <Link className="underline underline-offset-4" href={href}>Open this step</Link></p>
          <div className="mt-4 flex flex-wrap gap-3">
            {step > 0 && <Button kind="plain" onClick={() => setStep(step - 1)}>Back</Button>}
            {step < TOUR.length - 1 ? <Button kind="plain" onClick={() => setStep(step + 1)}>Next</Button> : <Button kind="plain" onClick={finishTour}>Finish</Button>}
            {step < TOUR.length - 1 && <button type="button" onClick={finishTour} className="min-h-11 px-2 underline underline-offset-4">Skip tour</button>}
          </div>
        </section>
      )}
      <Panel title={t("yourBids")}>
        <Table label="Your bids" head={["Bid", "Deadline", "Days left", "Readiness", "Status"]} rows={s.opportunities.map((o) => {
          const r = opportunityReadiness(s, o.id, now), d = daysLeft(o.deadlineUtc, o.timeZone, now);
          return [
            <div key="t" className="min-w-52"><strong>{o.title}</strong><br /><span className="text-soft">{o.buyer}, {o.currency}</span></div>,
            <span key="d" className="whitespace-nowrap">{fmtDateTime(o.deadlineUtc, o.timeZone)}</span>, d,
            <div key="r" className="min-w-32"><span className="flex items-center justify-between gap-2"><strong>{r.score}</strong>{r.blocked && <Status>Blocked</Status>}</span><Meter label="Readiness" value={r.score} max={100} tone={r.blocked ? "stop" : r.score < 70 ? "warn" : "good"} /></div>,
            <Status key="s">{o.status}</Status>,
          ];
        })} />
      </Panel>
      <Panel title={t("attention")}>
        {attention.length || refused ? (
          <ul className="grid gap-2">
            {attention.map(({ o, r }) => <li key={o.id + r}><Link href={r.includes("answer") ? "/app/review" : "/app/readiness"} className="text-leaf underline underline-offset-4">{o.title}</Link>: {r}.</li>)}
            {refused > 0 && <li><Link href="/app/draft" className="text-leaf underline underline-offset-4">Clinic Records System</Link>: {refused} clauses have no evidence and need a person.</li>}
          </ul>
        ) : <Notice tone="good">Nothing is blocked. You can move a ready bid forward in the tracker.</Notice>}
      </Panel>
      <Panel title={t("recent")} aside={<LinkButton kind="plain" href="/audit">{t("audit")}</LinkButton>}>
        <ul className="grid gap-2">{s.audit.slice(0, 5).map((e) => <li key={e.id}><strong>{e.actor}</strong>: {e.action}, {e.input}. {e.output}{e.sample && <span className="text-soft"> (Sample)</span>}</li>)}</ul>
      </Panel>
    </Stack>
  );
});
