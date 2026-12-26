import { addDays, dayIn, daysLeft, isExpired } from "./dates";
import type { Answer, Doc, Evidence, GoInputs, Opportunity, Requirement, State, Weights } from "./types";

const r1 = (n: number) => Math.round(n * 10) / 10;
const clamp = (n: number) => Math.max(0, Math.min(1, n));

// ---- Go/no-go. Takes only bid facts: no names, size, nationality or other personal traits. ----
export type SubScore = { key: keyof Weights; label: string; points: number; max: number; reason: string };
export type GoResult = { total: number; verdict: "Go" | "Review" | "No-go"; subs: SubScore[]; override: string | null };

export function goNoGo(i: GoInputs, days: number, w: Weights): GoResult {
  const sub = (key: keyof Weights, label: string, f: number, reason: string): SubScore => ({ key, label, points: r1(clamp(f) * w[key]), max: w[key], reason });
  const subs = [
    sub("eligibility", "Eligibility", i.eligibilityFailed ? 0 : i.eligibilityMet / i.eligibilityTotal,
      i.eligibilityFailed ? "A mandatory eligibility rule cannot be met." : `${i.eligibilityMet} of ${i.eligibilityTotal} eligibility clauses can be met by the deadline.`),
    sub("capability", "Capability match", i.techMet / i.techTotal, `${i.techMet} of ${i.techTotal} technical clauses have matching evidence.`),
    sub("capacity", "Team capacity", i.hoursFree / i.hoursNeeded, `${i.hoursFree} staff hours are free of the ${i.hoursNeeded} needed.`),
    sub("margin", "Margin", i.marginPct / i.marginTargetPct, `Expected margin is ${i.marginPct}% against a ${i.marginTargetPct}% goal.`),
    sub("time", "Time left", days / 10, `${days} days left. 10 or more days earns full points.`),
  ];
  const total = r1(subs.reduce((s, x) => s + x.points, 0));
  const verdict = i.eligibilityFailed ? "No-go" : total >= 70 ? "Go" : total >= 50 ? "Review" : "No-go";
  return { total, verdict, subs, override: i.eligibilityFailed ? "Failed eligibility always means No-go, whatever the total." : null };
}

// ---- Readiness ----
export type ReadinessInput = { docsValid: number; docsTotal: number; cited: number; approved: number; requirements: number; days: number };
export type Readiness = { raw: number; score: number; blocked: boolean; docs: number; citedPts: number; approvedPts: number; buffer: number; input: ReadinessInput };

export function readiness(i: ReadinessInput): Readiness {
  const docs = i.docsTotal ? (40 * i.docsValid) / i.docsTotal : 40;
  const citedPts = i.requirements ? (30 * i.cited) / i.requirements : 0;
  const approvedPts = i.requirements ? (20 * i.approved) / i.requirements : 0;
  const buffer = i.days >= 5 ? 10 : i.days >= 2 ? 5 : 0;
  const raw = r1(docs + citedPts + approvedPts + buffer);
  const blocked = i.docsValid < i.docsTotal;
  return { raw, score: blocked ? Math.min(49, raw) : raw, blocked, docs: r1(docs), citedPts: r1(citedPts), approvedPts: r1(approvedPts), buffer, input: i };
}

/** Latest version of each clause. Earlier versions stay in state (R5). */
export function currentRequirements(s: State, oppId: string): Requirement[] {
  const all = s.requirements.filter((r) => r.opportunityId === oppId);
  const latest = new Map<string, number>();
  const base = (r: Requirement) => r.id.replace(/-v\d+$/, "");
  for (const r of all) latest.set(base(r), Math.max(latest.get(base(r)) ?? 0, r.version));
  return all.filter((r) => latest.get(base(r)) === r.version);
}
export const docValid = (d: Doc, now: Date) => d.status === "Valid" && !isExpired(d.expiresOn, now);
export function isCited(a: Answer | undefined, evidence: Evidence[]): boolean {
  return !!a && a.evidenceIds.length > 0 && a.evidenceIds.every((id) => evidence.some((e) => e.id === id && !e.archived));
}
export function requiredDocs(s: State, o: Opportunity): Doc[] {
  return s.documents.filter((d) => o.requiredDocumentIds.includes(d.id) && d.mandatory);
}
export function opportunityReadiness(s: State, oppId: string, now: Date): Readiness {
  const o = s.opportunities.find((x) => x.id === oppId)!;
  const reqs = currentRequirements(s, oppId);
  const docs = requiredDocs(s, o);
  const ans = reqs.map((r) => s.answers.find((a) => a.requirementId === r.id));
  return readiness({
    docsValid: docs.filter((d) => docValid(d, now)).length, docsTotal: docs.length,
    cited: ans.filter((a) => isCited(a, s.evidence)).length, approved: ans.filter((a) => a?.status === "Approved").length,
    requirements: reqs.length, days: daysLeft(o.deadlineUtc, o.timeZone, now),
  });
}

// ---- R4 and R7 ----
export const securityValidityDays = (bidValidity: number, extra: number) => bidValidity + extra;
export function securityValidUntil(deadlineUtc: string, tz: string, bidValidity: number, extra: number): string {
  return addDays(dayIn(tz, new Date(deadlineUtc)), securityValidityDays(bidValidity, extra));
}
export function qcbs(technical: number, technicalWeight: number, ourPrice: number, lowestPrice: number) {
  if (ourPrice <= 0 || lowestPrice <= 0) throw new Error("Prices must be above zero.");
  if (lowestPrice > ourPrice) throw new Error("The lowest price cannot be above our price.");
  if (technical < 0 || technical > 100 || technicalWeight < 0 || technicalWeight > 100) throw new Error("Scores and weights must be between 0 and 100.");
  const financial = (100 * lowestPrice) / ourPrice;
  const combined = (technical * technicalWeight + financial * (100 - technicalWeight)) / 100;
  return { financial: Math.round(financial * 100) / 100, combined: Math.round(combined * 100) / 100 };
}
