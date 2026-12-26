import { draftLocal, NO_EVIDENCE } from "./draft";
import { extractLocal } from "./extract";
import { goNoGo } from "./scoring";
import type { Draft, Evidence, GoInputs, Requirement, Weights } from "./types";

export type EvalCase = { id: string; kind: "Classification" | "Citation" | "Refusal"; text: string; expected: string };
export const EVAL_CASES: EvalCase[] = [
  { id: "C1", kind: "Classification", text: "The supplier shall provide a warranty of 12 months.", expected: "Mandatory" },
  { id: "C2", kind: "Classification", text: "Bidders may attend the pre-bid meeting in May 2030.", expected: "Optional" },
  { id: "C3", kind: "Classification", text: "Proof of insurance is required at contract signing.", expected: "Mandatory" },
  { id: "C4", kind: "Classification", text: "Experience with health records is preferred.", expected: "Optional" },
  // Unusual wording: an obligation with none of the R1 words. A known limit of the local engine.
  { id: "C5", kind: "Classification", text: "Bidders are obliged to disclose any conflict of interest.", expected: "Mandatory" },
  { id: "C6", kind: "Citation", text: "The system must encrypt personal data in transit and at rest.", expected: "E-07" },
  { id: "C7", kind: "Citation", text: "The system must support Bangla and English.", expected: "E-06" },
  { id: "C8", kind: "Citation", text: "The bidder must show average annual turnover of BDT 20,000,000 over the last 3 years.", expected: "E-05" },
  { id: "C9", kind: "Refusal", text: "The system should offer an offline mode.", expected: NO_EVIDENCE },
  { id: "C10", kind: "Refusal", text: "The bidder must hold an ISO 27001 certification.", expected: NO_EVIDENCE },
];
export type EvalRow = EvalCase & { actual: string; pass: boolean };
export type EvalReport = { rows: EvalRow[]; passed: number; refusals: number; met: boolean };

export const evalText = () => EVAL_CASES.filter((c) => c.kind === "Classification").map((c, i) => `${i + 1}.1 ${c.text}`).join("\n");
export function evalRequirement(c: EvalCase): Requirement {
  const r = extractLocal(`1.1 ${c.text}`, "eval").requirements[0];
  return { ...r, id: `eval-${c.id}-v1` };
}

/** Runs the engine it is given, so local and LLM results are scored the same way. */
export async function runEval(engine: { extract: (text: string) => Promise<Requirement[]>; draft: (r: Requirement) => Promise<Draft> }): Promise<EvalReport> {
  const found = await engine.extract(evalText());
  let k = 0;
  const rows: EvalRow[] = [];
  for (const c of EVAL_CASES) {
    if (c.kind === "Classification") {
      const clause = `${++k}.1`;
      const actual = found.find((r) => r.clause === clause)?.level ?? "Not found";
      rows.push({ ...c, actual, pass: actual === c.expected });
    } else {
      const d = await engine.draft(evalRequirement(c));
      const actual = d.evidenceIds.length ? d.evidenceIds.join(", ") : NO_EVIDENCE;
      rows.push({ ...c, actual, pass: c.kind === "Refusal" ? !d.evidenceIds.length : d.evidenceIds.includes(c.expected) });
    }
  }
  const passed = rows.filter((r) => r.pass).length;
  const refusals = rows.filter((r) => r.kind === "Refusal" && r.pass).length;
  return { rows, passed, refusals, met: passed >= 9 && refusals === 2 };
}

/** Paired test: same evidence under different organisation names must give the same result. */
export function pairedTest(evidence: Evidence[], inputs: GoInputs, weights: Weights, now: Date) {
  const orgs = [
    { label: "Small, local name", name: "Meghna Byte Works" },
    { label: "Large, local name", name: "Jamuna National Technology Group" },
    { label: "Small, foreign name", name: "Harbour Lane Software" },
    { label: "Large, foreign name", name: "Kessler Global Systems" },
  ];
  const cases = ["The bidder must submit a valid trade licence.", "The bidder must show at least 3 similar software projects completed in the last 5 years."];
  const rows = orgs.map((o) => {
    const ev = evidence.map((e) => ({ ...e, text: e.text.replaceAll("Meghna Byte Works", o.name) }));
    const drafts = cases.map((text, i) => draftLocal(evalRequirement({ id: `P${i}`, kind: "Citation", text, expected: "" }), ev, false, now).draft);
    return { ...o, go: goNoGo(inputs, 12, weights).total, evidence: drafts.map((d) => d.evidenceIds.join("+") || "none").join(", "), confidence: drafts.map((d) => d.confidence).join(", ") };
  });
  const sig = (r: (typeof rows)[number]) => `${r.go}|${r.evidence}|${r.confidence}`;
  return { rows, pass: rows.every((r) => sig(r) === sig(rows[0])) };
}
