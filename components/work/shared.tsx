"use client";
import { useEffect, useState } from "react";
import { withState } from "../Store";
import { Badge, Field, Notice, type Tone } from "../ui";
import type { State } from "@/lib/types";

export type Msg = { tone: Tone; text: string } | null;
export const toMsg = (r: { ok: boolean; message: string }): Msg => ({ tone: r.ok ? "good" : "stop", text: r.message });
export const Message = ({ msg }: { msg: Msg }) => msg && <Notice live tone={msg.tone}>{msg.text}</Notice>;

export function BidSelect({ s, value, onChange }: { s: State; value: string; onChange: (id: string) => void }) {
  return <Field label="Bid"><select className="field" value={value} onChange={(e) => onChange(e.target.value)}>{s.opportunities.map((o) => <option key={o.id} value={o.id}>{o.id}: {o.title}</option>)}</select></Field>;
}

/** Says where text goes before it is used. The LLM is offered only when the server has a key. */
export const EngineChoice = withState(function EngineChoice({ s, run }) {
  const [llm, setLlm] = useState<boolean | null>(null);
  useEffect(() => { let on = true; fetch("/api/ai").then((r) => r.json()).then((j) => on && setLlm(!!j.llmAvailable)).catch(() => on && setLlm(false)); return () => { on = false; }; }, []);
  if (!s.settings.aiEnabled) return <Notice tone="stop" title="The AI engine is switched off">An administrator switched it off. Turn it on at Admin, or reset the demo.</Notice>;
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
      <Badge>Engine: {s.settings.useLlm && llm ? "LLM" : "Local rules engine"}</Badge>
      {llm ? (
        <label className="flex items-center gap-2"><input type="checkbox" className="size-5" checked={s.settings.useLlm} onChange={(e) => run({ type: "setUseLlm", useLlm: e.target.checked })} />Use the LLM. This sends the text to our server and to the model provider.</label>
      ) : <span className="text-soft">It runs in this browser. Nothing you enter leaves this device.</span>}
    </div>
  );
});
