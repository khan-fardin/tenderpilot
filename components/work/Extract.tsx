"use client";
import Link from "next/link";
import { useState } from "react";
import { withState } from "../Store";
import { Badge, Button, EngineLabel, Field, Notice, Panel, Stack, Table } from "../ui";
import { EngineChoice, Message, toMsg, type Msg } from "./shared";
import { exampleRfp } from "@/data/rfps";
import { zonedToUtc } from "@/lib/dates";
import { needsReview } from "@/lib/draft";
import { runExtract } from "@/lib/engine";
import { PROFILES, REQUEST_LIMITS } from "@/lib/rules";

const SAMPLES = ["A", "B", "C"];
const ZONES = ["Asia/Dhaka", "Asia/Kolkata", "Europe/Berlin", "America/New_York", "UTC"];

export const Extract = withState(function Extract({ s, run, t }) {
  const [source, setSource] = useState("A"), [text, setText] = useState(""), [busy, setBusy] = useState(false), [msg, setMsg] = useState<Msg>(null);
  const [res, setRes] = useState<(Awaited<ReturnType<typeof runExtract>> & { source: string }) | null>(null);
  const [form, setForm] = useState({ title: "", day: "", tz: "Asia/Dhaka", currency: "BDT" });
  const own = source === "own";
  const sample = s.opportunities.find((o) => o.id === source);

  async function go() {
    if (!s.settings.aiEnabled) return setMsg({ tone: "stop", text: "The AI engine is switched off." });
    setBusy(true); setMsg(null); setRes(null);
    const r = await runExtract(s, own ? text : sample!.rfpText, own ? undefined : source, own ? undefined : sample!.currency);
    setBusy(false);
    if (r.error) return setMsg({ tone: "stop", text: r.error });
    const log = run({ type: "logExtract", source: own ? "Pasted text" : `Bid ${source}`, total: r.requirements.length, mandatory: r.requirements.filter((x) => x.level === "Mandatory").length, engine: r.engine, warnings: r.warnings.length });
    if (!log.ok) return setMsg(toMsg(log));
    setRes({ ...r, source: own ? "your text" : `RFP ${source}, ${sample!.title}` });
  }
  async function upload(f: File | undefined) {
    if (!f) return;
    setMsg(null);
    if (!/\.txt$/i.test(f.name)) return setMsg({ tone: "stop", text: "Only .txt files work here. Save the RFP as plain text and try again." });
    if (f.size > REQUEST_LIMITS.fileBytes) return setMsg({ tone: "stop", text: "This file is over 200 KB. Split it into sections." });
    const body = await f.text();
    if (body.includes("\0")) return setMsg({ tone: "stop", text: "This file is not plain text." });
    setText(body); setRes(null); setMsg({ tone: "good", text: `Loaded ${f.name}. Now click Extract.` });
  }
  function save() {
    if (!res) return;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.day)) return setMsg({ tone: "stop", text: "Choose the deadline date from the RFP." });
    setMsg(toMsg(run({ type: "saveOpportunity", title: form.title, deadlineUtc: zonedToUtc(form.day, "17:00", form.tz), timeZone: form.tz, currency: form.currency, requirements: res.requirements })));
  }
  const mand = res?.requirements.filter((r) => r.level === "Mandatory").length ?? 0;
  return (
    <Stack>
      <Panel>
        <div className="grid gap-4">
          <Field label="RFP to read"><select className="field" value={source} onChange={(e) => { setSource(e.target.value); setRes(null); setMsg(null); }}>
            {s.opportunities.filter((o) => SAMPLES.includes(o.id)).map((o) => <option key={o.id} value={o.id}>Sample RFP {o.id}: {o.title}</option>)}
            <option value="own">Paste or upload my own</option>
          </select></Field>
          {own ? (
            <Field label="RFP text" hint={`${text.length.toLocaleString("en")} characters. Plain text only, up to 200 KB. Scanned PDFs are not supported.`}><textarea className="field" rows={9} value={text} onChange={(e) => setText(e.target.value)} /></Field>
          ) : <details><summary className="font-semibold text-leaf">Show the RFP text</summary><pre className="mt-2 max-h-72 overflow-auto whitespace-pre-wrap rounded-md border border-line bg-white p-3 font-sans">{sample?.rfpText}</pre></details>}
          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={go} disabled={busy}>{busy ? "Reading…" : t("bExtract")}</Button>
            <Button kind="plain" onClick={() => { setSource("own"); setText(exampleRfp(new Date().toISOString().slice(0, 10))); setRes(null); setMsg(null); }}>Use example text</Button>
            <label className="inline-flex min-h-11 items-center rounded-md border border-[#87938b] bg-white px-4 font-semibold focus-within:outline-3 focus-within:outline-leaf hover:bg-leaf-pale">Upload a .txt file<input type="file" accept=".txt,text/plain" className="sr-only" onChange={(e) => { setSource("own"); void upload(e.target.files?.[0]); e.target.value = ""; }} /></label>
          </div>
          <EngineChoice />
        </div>
      </Panel>
      <Message msg={msg} />
      {!res && !msg && !busy && <Notice>No requirements yet. Choose an RFP and click Extract.</Notice>}
      {res && (
        <Panel title={`${res.requirements.length} requirements`} aside={<EngineLabel engine={res.engine} />}>
          <p role="status" className="mb-3">From {res.source}: <strong>{mand} Mandatory</strong> and <strong>{res.requirements.length - mand} Optional</strong>.</p>
          {res.note && <div className="mb-3"><Notice tone="warn">{res.note}</Notice></div>}
          {res.warnings.length > 0 && <div className="mb-3"><Notice tone="warn" title="For a person to settle"><ul className="list-disc pl-5">{res.warnings.map((w) => <li key={w}>{w}</li>)}</ul></Notice></div>}
          <Table label="Requirements" head={["Clause", "Requirement", "Level", "Category", "Confidence"]} rows={res.requirements.map((r) => [
            <strong key="c">{r.clause}</strong>,
            <div key="t" className="min-w-64">{r.text}{r.flags.map((f) => <span key={f} className="mt-1 block text-sm text-amber-ink">! {f}</span>)}</div>,
            <Badge key="l" tone={r.level === "Mandatory" ? "good" : "plain"}>{r.level}</Badge>, r.category,
            <span key="f">{r.confidence.toFixed(2)}{needsReview(r.confidence) && <span className="block"><Badge tone="warn">Human review</Badge></span>}</span>,
          ])} />
          {res.unclassified.length > 0 && <details className="mt-4"><summary className="font-semibold">{res.unclassified.length} lines without an obligation word</summary><p className="mt-2 text-soft">Read these yourself. Unusual wording can hide a duty.</p><ul className="mt-2 list-disc pl-5">{res.unclassified.map((u) => <li key={u}>{u}</li>)}</ul></details>}
          {!own && <p className="mt-4">These clauses are already loaded for this bid. <Link href="/app/draft">Draft answers</Link></p>}
          {own && (
            <div className="mt-5 border-t border-line pt-4">
              <h3>Save as a bid</h3>
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                <Field label="Title"><input className="field" value={form.title} maxLength={120} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
                <Field label="Deadline date" hint="Saved as 17:00 in the buyer’s time zone."><input type="date" className="field" value={form.day} onChange={(e) => setForm({ ...form, day: e.target.value })} /></Field>
                <Field label="Buyer’s time zone"><select className="field" value={form.tz} onChange={(e) => setForm({ ...form, tz: e.target.value })}>{ZONES.map((z) => <option key={z}>{z}</option>)}</select></Field>
                <Field label="Currency"><select className="field" value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })}>{["BDT", "USD", "EUR", "INR"].map((z) => <option key={z}>{z}</option>)}</select></Field>
              </div>
              <div className="mt-4"><Button kind="plain" onClick={save}>Save bid</Button></div>
            </div>
          )}
        </Panel>
      )}
      <Panel title="Country profiles">
        <p className="mb-3 font-semibold text-amber-ink">Guidance only, check the current official text.</p>
        <Table label="Country profiles" head={["Place", "Where to look"]} rows={Object.values(PROFILES).map((p) => [p.name, p.points.join("; ")])} />
      </Panel>
    </Stack>
  );
});
