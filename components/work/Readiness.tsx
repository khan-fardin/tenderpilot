"use client";
import Link from "next/link";
import { useState } from "react";
import { withState } from "../Store";
import { Button, EngineLabel, Meter, Notice, Panel, Stack, Status, Table } from "../ui";
import { BidSelect, Message, toMsg, type Msg } from "./shared";
import { fmtDay } from "@/lib/dates";
import { docValid, opportunityReadiness, requiredDocs, type Readiness as R } from "@/lib/scoring";

export const Readiness = withState(function Readiness({ s, run, t }) {
  const [bid, setBid] = useState("A"), [msg, setMsg] = useState<Msg>(null), [before, setBefore] = useState<R | null>(null);
  const now = new Date(), o = s.opportunities.find((x) => x.id === bid)!, r = opportunityReadiness(s, bid, now), docs = requiredDocs(s, o), i = r.input;
  const bad = docs.find((d) => !docValid(d, now));
  function replace() {
    if (!bad) return;
    setBefore(r); setMsg(toMsg(run({ type: "replaceDocument", documentId: bad.id })));
  }
  const parts: [string, number, number, string][] = [
    ["Valid mandatory documents", r.docs, 40, `${i.docsValid} of ${i.docsTotal} are valid.`], ["Requirements with cited answers", r.citedPts, 30, `${i.cited} of ${i.requirements} cite evidence.`],
    ["Approved answers", r.approvedPts, 20, `${i.approved} of ${i.requirements} are approved.`], ["Deadline buffer", r.buffer, 10, `${i.days} days left. 5 or more earns full points.`],
  ];
  return (
    <Stack>
      <Panel><BidSelect s={s} value={bid} onChange={(id) => { setBid(id); setBefore(null); setMsg(null); }} /></Panel>
      <Panel title="Readiness score" aside={<EngineLabel engine="Code, no AI" />}>
        <div role="status" className="flex flex-wrap items-center gap-3">
          {before && before.score !== r.score && <><span className="font-head text-3xl font-bold text-soft">{before.score}{before.blocked ? " Blocked" : ""}</span><span aria-label="changed to">→</span></>}
          <span className="font-head text-5xl font-bold">{r.score}</span>{r.blocked ? <Status>Blocked</Status> : <span>of 100</span>}
        </div>
        {r.blocked && <p className="mt-2">The parts add up to {r.raw}. The score is capped at 49 because a mandatory document is missing or expired (R2).</p>}
        <ul className="mt-4 grid gap-4">{parts.map(([l, v, m, why]) => <li key={l} className="max-w-none"><div className="flex justify-between gap-3"><strong>{l}</strong><span className="tabular-nums">{v} of {m}</span></div><Meter label={l} value={v} max={m} /><p className="mt-1 text-soft">{why}</p></li>)}</ul>
      </Panel>
      <Message msg={msg} />
      <Panel title="Mandatory documents">
        <Table label="Mandatory documents" head={["Document", "Status", "Expires"]} rows={docs.map((d) => [d.name, <Status key="s">{docValid(d, now) ? "Valid" : d.status === "Valid" ? "Expired" : d.status}</Status>, d.expiresOn ? fmtDay(d.expiresOn) : "No expiry"])} />
        <div className="mt-4">{bad ? <><Button onClick={replace}>{bad.id === "D-1" ? t("bReplace") : `Replace ${bad.name}`}</Button><p className="mt-2 text-soft">This swaps in a sample licence dated one year ahead.</p></> : <Notice tone="good">All mandatory documents are valid. To see the block again, use Reset demo at <Link href="/data">Data</Link>.</Notice>}</div>
      </Panel>
    </Stack>
  );
});
