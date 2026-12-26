"use client";
import Link from "next/link";
import { useState } from "react";
import { withState } from "../Store";
import { Button, EngineLabel, Field, Notice, Panel, Stack, Status } from "../ui";
import { BidSelect, Message, toMsg, type Msg } from "./shared";
import { can, type Action } from "@/lib/actions";
import { needsReview } from "@/lib/draft";
import { currentRequirements } from "@/lib/scoring";

export const Review = withState(function Review({ s, run, t, user, lang }) {
  const [bid, setBid] = useState("A"), [picked, setPicked] = useState(""), [comment, setComment] = useState(""), [edit, setEdit] = useState<string | null>(null), [msg, setMsg] = useState<Msg>(null);
  const rows = currentRequirements(s, bid).map((r) => ({ r, a: s.answers.find((a) => a.requirementId === r.id) }));
  const cur = rows.find((x) => x.r.id === picked) ?? rows.find((x) => x.r.clause === "2.4" && x.a) ?? rows.find((x) => x.a) ?? rows[0];
  const a = cur?.a;
  const go = (x: Action) => { const r = run(x); setMsg(toMsg(r)); return r.ok; };
  const select = (id: string) => { setPicked(id); setMsg(null); setEdit(null); setComment(""); };
  return (
    <Stack>
      <Panel><BidSelect s={s} value={bid} onChange={(id) => { setBid(id); select(""); }} /></Panel>
      {!can(user, "approve") && <Notice tone="warn">{user.name} is a {user.roles.join(" and ")}, so approval is not available. Choose Nadia in the Demo role menu to approve.</Notice>}
      <div className="grid items-start gap-5 xl:grid-cols-[22rem_minmax(0,1fr)]">
        <Panel title="Answers">
          <ul className="max-h-80 overflow-y-auto xl:max-h-[40rem]">{rows.map(({ r, a: x }) => (
            <li key={r.id}><button type="button" aria-pressed={cur?.r.id === r.id} onClick={() => select(r.id)} className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left ${cur?.r.id === r.id ? "bg-leaf-pale font-semibold" : "hover:bg-[#eef1ea]"}`}><span>Clause {r.clause}</span><Status>{x?.status ?? "No answer"}</Status></button></li>
          ))}</ul>
        </Panel>
        {cur && (
          <Panel title={`Clause ${cur.r.clause}`} aside={a && <Status>{a.status}</Status>}>
            <p>{cur.r.text}</p>
            {!a ? <div className="mt-4"><Notice>No answer yet. <Link href="/app/draft">Draft one first</Link></Notice></div> : (
              <div className="mt-4 grid gap-5">
                <div>
                  {edit === null ? <p className="rounded-md border border-line bg-white p-3">{a.text}</p> : <Field label="Answer text" hint="End each sentence with an evidence ID, for example [E-07]."><textarea rows={5} className="field" value={edit} onChange={(e) => setEdit(e.target.value)} /></Field>}
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <EngineLabel engine={a.engine} />
                    <span className="text-sm text-soft">Confidence {a.confidence.toFixed(2)}{needsReview(a.confidence) && ", human review needed"}. Reviewer: {a.reviewer ?? "none yet"}</span>
                    {can(user, "draft") && (edit === null ? <Button kind="plain" onClick={() => setEdit(a.text)}>Edit</Button> : <><Button kind="plain" onClick={() => go({ type: "editAnswer", answerId: a.id, text: edit }) && setEdit(null)}>Save edit</Button><Button kind="plain" onClick={() => setEdit(null)}>Cancel</Button></>)}
                  </div>
                  {a.gaps.length > 0 && <div className="mt-3"><Notice tone="warn" title="Gaps to check"><ul className="list-disc pl-5">{a.gaps.map((g) => <li key={g}>{g}</li>)}</ul></Notice></div>}
                </div>
                <Field label="Owner"><select className="field" value={a.owner ?? ""} disabled={!can(user, "assign")} onChange={(e) => go({ type: "assignOwner", answerId: a.id, owner: e.target.value })}><option value="" disabled>Choose an owner</option>{s.users.map((u) => <option key={u.id}>{u.name}</option>)}</select></Field>
                <div>
                  <h3 className="mb-2">Comments</h3>
                  <ul className="mb-3 grid gap-2">{s.comments.filter((c) => c.answerId === a.id).map((c) => <li key={c.id}><strong>{c.author}</strong> <span className="text-sm text-soft">{new Date(c.time).toLocaleString("en-GB")}</span><br />{c.text}</li>)}{!s.comments.some((c) => c.answerId === a.id) && <li className="text-soft">No comments yet.</li>}</ul>
                  <Field label="Add a comment"><textarea rows={2} maxLength={500} className="field" value={comment} onChange={(e) => setComment(e.target.value)} /></Field>
                  <div className="mt-3"><Button kind="plain" onClick={() => go({ type: "comment", answerId: a.id, text: comment }) && setComment("")}>Add comment</Button></div>
                </div>
                <div className="flex flex-wrap items-center gap-3 border-t border-line pt-4"><Button lang={lang} disabled={a.status === "Approved" || !can(user, "approve")} onClick={() => go({ type: "approve", answerId: a.id })}>{t("bApprove")}</Button><Link href="/audit">See the audit log</Link></div>
                <Message msg={msg} />
              </div>
            )}
          </Panel>
        )}
      </div>
    </Stack>
  );
});
