"use client";
import { useState } from "react";
import { withState } from "../Store";
import { Button, Field, Notice, Panel, Stack, Status } from "../ui";
import { Message, toMsg, type Msg } from "./shared";
import { gate, nextStatuses } from "@/lib/actions";
import { daysLeft, fmtDateTime } from "@/lib/dates";
import { buildPack } from "@/lib/pack";
import type { OppStatus } from "@/lib/types";

export const Tracker = withState(function Tracker({ s, run, t }) {
  const [msg, setMsg] = useState<{ id: string; m: Msg } | null>(null), now = new Date();
  function pack(id: string) {
    const url = URL.createObjectURL(new Blob([buildPack(s, id)], { type: "text/html" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `tenderpilot-bid-${id}.html` });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000);
    run({ type: "logPack", opportunityId: id });
    setMsg({ id, m: { tone: "good", text: `Downloaded tenderpilot-bid-${id}.html with the matrix, answers and evidence list.` } });
  }
  return (
    <Stack>
      <Notice>TenderPilot does not contact the buyer. Submit through the buyer’s own channel, then record it here. The time is taken from the clock and cannot be backdated.</Notice>
      {s.opportunities.map((o) => {
        const g = gate(s, o, now), next = nextStatuses(o.status), open = !["Submitted", "Won", "Lost"].includes(o.status);
        return (
          <Panel key={o.id} title={`${o.id}: ${o.title}`} aside={<Status>{o.status}</Status>}>
            <p>Deadline {fmtDateTime(o.deadlineUtc, o.timeZone)}, {daysLeft(o.deadlineUtc, o.timeZone, now)} days left.</p>
            {o.submittedAt && <p><strong>Submitted {fmtDateTime(o.submittedAt, o.timeZone)}</strong>, recorded by a person.</p>}
            {open && g.reasons.length > 0 && <div className="mt-3"><Notice tone="stop" title="Cannot be submitted yet"><ul className="list-disc pl-5">{g.reasons.map((r) => <li key={r}>{r}.</li>)}</ul></Notice></div>}
            <div className="mt-4 flex flex-wrap items-end gap-3">
              {next.length > 0 && <div className="w-56"><Field label="Move to"><select className="field" aria-label={`Move bid ${o.id} to`} value="" onChange={(e) => setMsg({ id: o.id, m: toMsg(run({ type: "moveStatus", opportunityId: o.id, status: e.target.value as OppStatus })) })}><option value="" disabled>Choose a status</option>{next.map((n) => <option key={n}>{n}</option>)}</select></Field></div>}
              <Button kind={o.status === "Submitted" ? "primary" : "plain"} onClick={() => pack(o.id)}>{t("bPack")}</Button>
            </div>
            {msg?.id === o.id && <div className="mt-3"><Message msg={msg.m} /></div>}
          </Panel>
        );
      })}
    </Stack>
  );
});
