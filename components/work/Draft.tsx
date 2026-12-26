"use client";
import Link from "next/link";
import { useState } from "react";
import { withState } from "../Store";
import { Badge, Button, EngineLabel, Field, Notice, Panel, Stack, Status, Table } from "../ui";
import { BidSelect, EngineChoice, Message, toMsg, type Msg } from "./shared";
import { asksSeparateEnvelopes, needsReview } from "@/lib/draft";
import { runDraft } from "@/lib/engine";
import { currentRequirements } from "@/lib/scoring";

export const DraftView = withState(function DraftView({ s, run, t }) {
  const [bid, setBid] = useState("A"), reqs = currentRequirements(s, bid);
  const [reqId, setReq] = useState(""), [busy, setBusy] = useState(false), [msg, setMsg] = useState<Msg>(null);
  const [res, setRes] = useState<(Awaited<ReturnType<typeof runDraft>> & { clause: string }) | null>(null);
  const req = reqs.find((r) => r.id === reqId) ?? reqs.find((r) => r.clause === "2.4") ?? reqs[0];
  const existing = req && s.answers.find((a) => a.requirementId === req.id);
  async function go() {
    if (!req) return;
    setBusy(true); setMsg(null); setRes(null);
    const r = await runDraft(s, req, asksSeparateEnvelopes(reqs));
    const saved = run({ type: "saveDraft", requirementId: req.id, draft: r.draft, engine: r.engine });
    setBusy(false);
    if (!saved.ok) return setMsg(toMsg(saved));
    setRes({ ...r, clause: req.clause });
  }
  const none = res && !res.draft.evidenceIds.length;
  return (
    <Stack>
      <Panel>
        <div className="grid gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <BidSelect s={s} value={bid} onChange={(id) => { setBid(id); setReq(""); setRes(null); setMsg(null); }} />
            <Field label="Clause"><select className="field" value={req?.id ?? ""} onChange={(e) => { setReq(e.target.value); setRes(null); setMsg(null); }}>{reqs.map((r) => <option key={r.id} value={r.id}>{r.clause} {r.text}</option>)}</select></Field>
          </div>
          {req ? <p><strong>{req.clause}</strong> {req.text} <Badge>{req.level}</Badge></p> : <Notice>This bid has no requirements yet.</Notice>}
          {existing?.status === "Approved" && <Notice tone="warn">This answer is approved. A new draft replaces it and resets the approval.</Notice>}
          <div><Button onClick={go} disabled={busy || !req}>{busy ? "Drafting…" : t("bDraft")}</Button></div>
          <EngineChoice />
        </div>
      </Panel>
      <Message msg={msg} />
      {!res && !msg && !busy && <Notice>{existing ? <>Saved answer, <Status>{existing.status}</Status>: {existing.text}</> : "No draft yet. Choose a clause and click Draft."}</Notice>}
      {res && (
        <Panel title={`Answer to clause ${res.clause}`} aside={<EngineLabel engine={res.engine} />}>
          {res.note && <div className="mb-3"><Notice tone="warn">{res.note}</Notice></div>}
          <div role="status">{none ? <Notice tone="warn" title={res.draft.text}>TenderPilot makes no claim without evidence (R8). Ask a colleague, or change the bid.</Notice> : <p className="text-lg">{res.draft.text}</p>}</div>
          {!none && <p className="mt-2 text-soft">{res.draft.text.split(/\s+/).length} words. Confidence {res.draft.confidence.toFixed(2)}.{needsReview(res.draft.confidence) && " Below 0.70, so it must have human review."}</p>}
          {!none && res.draft.gaps.length > 0 && <div className="mt-3"><Notice tone="warn" title="Gaps to check"><ul className="list-disc pl-5">{res.draft.gaps.map((g) => <li key={g}>{g}</li>)}</ul></Notice></div>}
          {s.settings.reviewAll && <div className="mt-3"><Notice tone="stop">Human review required for all drafts.</Notice></div>}
          {res.matches.length > 0 && <div className="mt-4"><h3 className="mb-2">Matching evidence</h3><Table label="Matching evidence" head={["ID", "Title", "Matching text", "Score"]} rows={res.matches.map((m) => [<strong key="i">{m.evidence.id}</strong>, m.evidence.title, <div key="t" className="min-w-64">{m.evidence.text}{m.expired && <span className="block text-sm text-amber-ink">! This evidence has expired</span>}</div>, m.score.toFixed(2)])} /></div>}
          <p className="mt-4">{none ? "Saved as Needs person." : "Saved as a draft. A reviewer must approve it."} <Link href="/app/review">Open review</Link></p>
        </Panel>
      )}
    </Stack>
  );
});
