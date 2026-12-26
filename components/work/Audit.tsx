"use client";
import { useState } from "react";
import { withState } from "../Store";
import { Badge, Button, EngineLabel, Notice, Panel, Stack, Status, Table } from "../ui";
import { EngineChoice, Message, type Msg } from "./shared";
import { runDraft, runExtract } from "@/lib/engine";
import { pairedTest, runEval, type EvalReport } from "@/lib/evals";
import type { Engine } from "@/lib/types";

export const Audit = withState(function Audit({ s, run }) {
  const [rep, setRep] = useState<(EvalReport & { engine: Engine; mixed: boolean }) | null>(null), [pair, setPair] = useState<ReturnType<typeof pairedTest> | null>(null), [busy, setBusy] = useState(false), [msg, setMsg] = useState<Msg>(null);
  async function evaluate() {
    if (!s.settings.aiEnabled) return setMsg({ tone: "stop", text: "The AI engine is switched off, so there is nothing to evaluate." });
    setBusy(true); setMsg(null);
    const used: Engine[] = [];
    try {
      const r = await runEval({
        extract: async (text) => { const x = await runExtract(s, text); used.push(x.engine); return x.requirements; },
        draft: async (q) => { const x = await runDraft(s, q, false); used.push(x.engine); return x.draft; },
      });
      const engine: Engine = used.includes("LLM") ? "LLM" : "Local rules engine";
      setRep({ ...r, engine, mixed: new Set(used).size > 1 });
      run({ type: "logEval", engine, passed: r.passed, refusals: r.refusals, met: r.met });
    } catch { setMsg({ tone: "stop", text: "The evaluation could not finish. Try again." }); }
    setBusy(false);
  }
  return (
    <Stack>
      <Panel title="AI evaluation" aside={rep && <EngineLabel engine={rep.engine} />}>
        <p>Runs the current engine now on 10 labelled cases. Target: 9 of 10, and 2 of 2 refusals.</p>
        <div className="mt-3 grid gap-3"><div><Button onClick={evaluate} disabled={busy}>{busy ? "Running…" : "Run AI evaluation"}</Button></div><EngineChoice /></div>
        <div className="mt-3"><Message msg={msg} /></div>
        {rep && (
          <div className="mt-4 grid gap-3">
            <Notice live tone={rep.met ? "good" : "stop"} title={`${rep.passed} of 10 passed, ${rep.refusals} of 2 refusals`}>{rep.met ? "Both targets are met." : "Human review required for all drafts"}{rep.mixed && " Some cases were answered by the local rules engine."}</Notice>
            <Table label="Evaluation cases" head={["Case", "Type", "Text", "Expected", "Actual", "Result"]} rows={rep.rows.map((r) => [r.id, r.kind, <div key="t" className="min-w-60">{r.text}</div>, r.expected, r.actual, <Status key="s">{r.pass ? "Pass" : "Fail"}</Status>])} />
          </div>
        )}
      </Panel>
      <Panel title="Paired fairness test">
        <p>Runs the same evidence under four organisation names, small and large, local and foreign. Scores, citations and confidence must match. It tests the local rules engine.</p>
        <div className="mt-3"><Button kind="plain" onClick={() => setPair(pairedTest(s.evidence, s.opportunities[0].goInputs, s.settings.weights, new Date()))}>Run paired test</Button></div>
        {pair && <div className="mt-4 grid gap-3"><Notice live tone={pair.pass ? "good" : "stop"}>{pair.pass ? "Pass. Every organisation got the same result." : "Fail. The results differ by organisation."}</Notice><Table label="Paired test" head={["Organisation", "Type", "Go/no-go", "Evidence", "Confidence"]} rows={pair.rows.map((r) => [r.name, r.label, r.go, r.evidence, r.confidence])} /></div>}
      </Panel>
      <Panel title="Activity">
        <Table label="Activity" head={["Time", "Actor", "Action", "Input", "Result", "Engine", "Rules", "Reviewer"]} rows={s.audit.slice(0, 100).map((e) => [
          <span key="t" className="whitespace-nowrap">{new Date(e.time).toLocaleString("en-GB")}{e.sample && <><br /><Badge>Sample</Badge></>}</span>, <span key="a">{e.actor}<br /><span className="text-sm text-soft">{e.role}</span></span>, e.action, e.input,
          <div key="o" className="min-w-52">{e.result === "blocked" && <Status>Blocked</Status>} {e.output.replace(/^Blocked: /, "")}</div>, e.engine, e.ruleIds.join(", ") || "None", e.reviewer ?? "None",
        ])} />
      </Panel>
    </Stack>
  );
});
