import { z } from "zod";
import { checkDraft, draftLocal, matchEvidence, type Check, type Match } from "./draft";
import { extractLocal, type Extraction } from "./extract";
import { REQUEST_LIMITS } from "./rules";
import { Draft, Engine, Requirement, type State } from "./types";

// Browser side. The local engine runs here, so text leaves the browser only after the user chooses the LLM.
async function post(body: unknown): Promise<unknown> {
  const res = await fetch("/api/ai", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? "The AI route is not available.");
  return res.json();
}

export async function runExtract(s: State, text: string, oppId?: string, currency?: string): Promise<Extraction & { engine: Engine; note?: string }> {
  const local = extractLocal(text, oppId, currency);
  if (!s.settings.useLlm || local.error) return { ...local, engine: "Local rules engine" };
  if (text.length > REQUEST_LIMITS.chars) return { ...local, engine: "Local rules engine", note: "This text is over the LLM limit of 20,000 characters, so the local rules engine read it." };
  try {
    const r = z.object({ engine: Engine, requirements: z.array(Requirement) }).parse(await post({ task: "extract", text }));
    return { ...local, engine: r.engine, requirements: r.engine === "LLM" ? r.requirements : local.requirements, note: r.engine === "LLM" ? undefined : "The LLM engine did not return a valid result, so the local rules engine was used." };
  } catch (e) {
    return { ...local, engine: "Local rules engine", note: `${(e as Error).message} The local rules engine was used.` };
  }
}

export async function runDraft(s: State, req: Requirement, separateEnvelopes: boolean): Promise<{ draft: Draft; check: Check; matches: Match[]; engine: Engine; note?: string }> {
  const now = new Date();
  const local = () => ({ ...draftLocal(req, s.evidence, separateEnvelopes, now), engine: "Local rules engine" as const });
  if (!s.settings.useLlm) return local();
  try {
    const r = z.object({ engine: Engine, draft: Draft }).parse(await post({ task: "draft", requirement: req, evidenceIds: s.evidence.filter((e) => !e.archived).map((e) => e.id), separateEnvelopes }));
    const check = checkDraft(r.draft, req, s.evidence, separateEnvelopes);
    if (r.engine !== "LLM" || !check.pass) {
      const l = local();
      return l.draft.evidenceIds.length ? { ...l, note: "The LLM engine did not return a valid result, so the local rules engine was used." } : l;
    }
    return { draft: r.draft, check, matches: matchEvidence(req, s.evidence, now), engine: "LLM" };
  } catch (e) {
    return { ...local(), note: `${(e as Error).message} The local rules engine was used.` };
  }
}
