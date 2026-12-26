"use client";
import { useState } from "react";
import { withState } from "../Store";
import { Button, EngineLabel, Field, Meter, Notice, Panel, Stack, Status } from "../ui";
import { BidSelect, Message, toMsg, type Msg } from "./shared";
import { daysLeft, fmtDay } from "@/lib/dates";
import { goNoGo, qcbs, securityValidUntil, securityValidityDays, type GoResult } from "@/lib/scoring";
import type { GoInputs } from "@/lib/types";

const FIELDS: [keyof GoInputs, string][] = [
  ["eligibilityMet", "Eligibility clauses we can meet"], ["eligibilityTotal", "Eligibility clauses in total"], ["techMet", "Technical clauses with evidence"], ["techTotal", "Technical clauses in total"],
  ["hoursFree", "Staff hours free"], ["hoursNeeded", "Staff hours needed"], ["marginPct", "Expected margin, %"], ["marginTargetPct", "Margin goal, %"],
];

export const Score = withState(function Score({ s, run, t }) {
  const [bid, setBid] = useState("A"), o = s.opportunities.find((x) => x.id === bid) ?? s.opportunities[0];
  const [draft, setDraft] = useState<GoInputs>(o.goInputs), [res, setRes] = useState<GoResult | null>(null), [msg, setMsg] = useState<Msg>(null);
  const [q, setQ] = useState({ tech: "82", weight: "80", ours: "9000000", low: "7200000" });
  const days = daysLeft(o.deadlineUtc, o.timeZone, new Date());
  const pick = (id: string) => { setBid(id); setDraft(s.opportunities.find((x) => x.id === id)!.goInputs); setRes(null); setMsg(null); };
  function calc() {
    const r = run({ type: "calculateGo", opportunityId: o.id, inputs: draft });
    setMsg(r.ok ? null : toMsg(r)); setRes(r.ok ? goNoGo(draft, days, s.settings.weights) : null);
  }
  let fin: { financial: number; combined: number } | string;
  try { fin = qcbs(+q.tech, +q.weight, +q.ours, +q.low); } catch (e) { fin = (e as Error).message; }
  return (
    <Stack>
      <Panel>
        <div className="grid gap-4">
          <BidSelect s={s} value={o.id} onChange={pick} />
          {o.note && <p className="text-soft">{o.note}</p>}
          <details><summary className="font-semibold text-leaf">Change the inputs</summary>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              {FIELDS.map(([k, label]) => <Field key={k} label={label}><input type="number" className="field" value={Number.isNaN(draft[k] as number) ? "" : (draft[k] as number)} onChange={(e) => { setDraft({ ...draft, [k]: e.target.value === "" ? NaN : +e.target.value }); setRes(null); }} /></Field>)}
              <label className="flex items-center gap-3"><input type="checkbox" className="size-5" checked={draft.eligibilityFailed} onChange={(e) => { setDraft({ ...draft, eligibilityFailed: e.target.checked }); setRes(null); }} />A mandatory eligibility rule cannot be met</label>
            </div>
          </details>
          <div><Button onClick={calc}>{t("bCalculate")}</Button></div>
        </div>
      </Panel>
      <Message msg={msg} />
      {!res && !msg && <Notice>No score yet. Click Calculate to see the total and the reasons.</Notice>}
      {res && (
        <Panel title="Result" aside={<EngineLabel engine="Code, no AI" />}>
          <p role="status" className="flex flex-wrap items-center gap-3"><span className="font-head text-5xl font-bold">{res.total}</span><Status>{res.verdict}</Status><span className="text-soft">Go from 70, Review from 50, No-go below 50.</span></p>
          {res.override && <div className="mt-3"><Notice tone="stop">{res.override}</Notice></div>}
          <ul className="mt-4 grid gap-4">{res.subs.map((x) => <li key={x.key} className="max-w-none"><div className="flex justify-between gap-3"><strong>{x.label}</strong><span className="tabular-nums">{x.points} of {x.max}</span></div><Meter label={x.label} value={x.points} max={x.max} /><p className="mt-1 text-soft">{x.reason}</p></li>)}</ul>
          <div className="mt-5 border-t border-line pt-4">
            <p>The score advises. A reviewer decides. {o.goDecision && <strong>Recorded: {o.goDecision}.</strong>}</p>
            <div className="mt-3 flex flex-wrap gap-3">{(["Go", "Review", "No-go"] as const).map((d) => <Button key={d} kind="plain" onClick={() => setMsg(toMsg(run({ type: "decideGo", opportunityId: o.id, decision: d })))}>Record {d}</Button>)}</div>
          </div>
        </Panel>
      )}
      <Panel title="Quality and price score (QCBS)">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Technical score"><input type="number" className="field" value={q.tech} onChange={(e) => setQ({ ...q, tech: e.target.value })} /></Field>
          <Field label="Technical weight, %"><input type="number" className="field" value={q.weight} onChange={(e) => setQ({ ...q, weight: e.target.value })} /></Field>
          <Field label="Our price"><input type="number" className="field" value={q.ours} onChange={(e) => setQ({ ...q, ours: e.target.value })} /></Field>
          <Field label="Lowest price"><input type="number" className="field" value={q.low} onChange={(e) => setQ({ ...q, low: e.target.value })} /></Field>
        </div>
        <div className="mt-4">{typeof fin === "string" ? <Notice tone="stop">{fin}</Notice> : <p>Financial score <strong>{fin.financial}</strong>. Combined score <strong>{fin.combined}</strong>. <span className="text-soft">Rule R7. Use the formula in the RFP if it differs (R9).</span></p>}</div>
      </Panel>
      {o.bidValidityDays !== null && o.securityExtraDays !== null && (
        <Panel title="Tender security"><p>{o.bidValidityDays} days of bid validity plus {o.securityExtraDays} extra days is <strong>{securityValidityDays(o.bidValidityDays, o.securityExtraDays)} days</strong> after the deadline, so it must stay valid until <strong>{fmtDay(securityValidUntil(o.deadlineUtc, o.timeZone, o.bidValidityDays, o.securityExtraDays))}</strong>. <span className="text-soft">Rule R4.</span></p></Panel>
      )}
    </Stack>
  );
});
