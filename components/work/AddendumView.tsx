"use client";
import Link from "next/link";
import { useState } from "react";
import { withState } from "../Store";
import { Badge, Button, EngineLabel, Panel, Stack, Status, Table } from "../ui";
import { Message, toMsg, type Msg } from "./shared";
import { affectedClauses } from "@/lib/actions";
import { daysLeft, fmtDateTime, shiftIso } from "@/lib/dates";
import { currentRequirements } from "@/lib/scoring";

export const AddendumView = withState(function AddendumView({ s, run, t }) {
  const [msg, setMsg] = useState<Msg>(null), now = new Date();
  const ad = s.addenda[0], o = s.opportunities.find((x) => x.id === ad.opportunityId)!, reqs = currentRequirements(s, o.id);
  const oldUtc = o.previousDeadlineUtc ?? o.deadlineUtc, newUtc = ad.applied ? o.deadlineUtc : shiftIso(o.deadlineUtc, ad.changes.deadlineDaysLater);
  const list = affectedClauses(s, ad.id);
  return (
    <Stack>
      <Panel title={`${ad.title}, ${o.title}`} aside={<Badge tone={ad.applied ? "good" : "warn"}>{ad.applied ? "Applied" : "Not applied"}</Badge>}>
        <p>The buyer moves the deadline {ad.changes.deadlineDaysLater} days later and rewrites clause {ad.changes.clauses.map((c) => c.clause).join(", ")}.</p>
        <div className="mt-4"><Button disabled={ad.applied} onClick={() => setMsg(toMsg(run({ type: "applyAddendum", addendumId: ad.id })))}>{t("bAddendum")}</Button></div>
      </Panel>
      <Message msg={msg} />
      {ad.applied ? (
        <>
          <Panel title="Deadline" aside={<EngineLabel engine="Code, no AI" />}><Table label="Deadline change" head={["", "Date", "Days left"]} rows={[["Old deadline", fmtDateTime(oldUtc, o.timeZone), daysLeft(oldUtc, o.timeZone, now)], [<strong key="n">New deadline</strong>, <strong key="d">{fmtDateTime(newUtc, o.timeZone)}</strong>, daysLeft(newUtc, o.timeZone, now)]]} /></Panel>
          <Panel title="Affected clauses">
            <Table label="Affected clauses" head={["Clause", "Why", "Earlier wording", "Current wording", "Answer"]} rows={list.map(({ clause, why }) => {
              const cur = reqs.find((r) => r.clause === clause)!, prev = s.requirements.find((r) => r.opportunityId === o.id && r.clause === clause && r.version === cur.version - 1), a = s.answers.find((x) => x.requirementId === cur.id);
              return [<strong key="c">{clause}</strong>, why, <div key="o" className="min-w-52">{prev ? `${prev.text} (version ${prev.version})` : "Same wording"}</div>, <div key="n" className="min-w-52">{cur.text} (version {cur.version})</div>, <div key="a" className="min-w-48">{a ? <Status>{a.status}</Status> : "None"}{a?.status === "Needs re-approval" && <span className="mt-1 block text-sm text-amber-ink">! Approval reset</span>}{prev && a?.gaps.map((g) => <span key={g} className="mt-1 block text-sm">{g}</span>)}</div>];
            })} />
            <p className="mt-4">Both versions are kept (R5). <Link href="/app/review">Approve the answers again</Link></p>
          </Panel>
        </>
      ) : <Panel title="Before you apply it"><p>Current deadline: <strong>{fmtDateTime(o.deadlineUtc, o.timeZone)}</strong>. Clauses that will be checked: {list.map((x) => x.clause).join(", ")}.</p></Panel>}
    </Stack>
  );
});
