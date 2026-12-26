import { fmtDay, isExpired } from "./dates";
import { REQUEST_LIMITS, REVIEW_THRESHOLD } from "./rules";
import { Draft, type Evidence, type Requirement } from "./types";

export const NO_EVIDENCE = "No evidence found, needs a person";

// ---- Agent B, Matcher: read-only search of this organisation's evidence ----
const STOP = new Set(("a an the and or of to in on at for by with be is are was were it its this that any all each our we will not than from as " +
  "must shall should may required preferred bidder applicant offeror contractor system portal platform submit submitted provide provided show support work offer offers " +
  "valid least last years year days period over have has keep keeps use used does do can").split(" "));

export function tokens(text: string): Set<string> {
  const out = new Set<string>();
  for (let w of text.toLowerCase().match(/[a-z]+/g) ?? []) {
    if (STOP.has(w) || w.length < 3) continue;
    if (w === "license") w = "licence";
    if (w.length > 5) w = w.replace(/(?:ing|ed)$/, "");
    if (w.length > 3 && !w.endsWith("ss")) w = w.replace(/s$/, "");
    w = w.replace(/e$/, "");
    if (!STOP.has(w)) out.add(w);
  }
  return out;
}

export const MATCH_THRESHOLD = 0.6;
export type Match = { evidence: Evidence; score: number; matched: string[]; expired: boolean };

export function matchEvidence(req: Pick<Requirement, "text" | "category">, evidence: Evidence[], now: Date): Match[] {
  const want = tokens(req.text);
  if (!want.size) return [];
  return evidence
    .filter((e) => !e.archived)
    .map((e) => {
      const have = tokens(e.title + " " + e.text);
      const matched = [...want].filter((t) => have.has(t));
      const overlap = matched.length / want.size;
      const score = matched.length ? 0.85 * overlap + (e.category === req.category ? 0.15 : 0) : 0;
      return { evidence: e, score: Math.round(score * 100) / 100, matched, expired: isExpired(e.expiresOn, now) };
    })
    .filter((m) => m.score >= MATCH_THRESHOLD)
    .sort((a, b) => b.score - a.score || a.evidence.id.localeCompare(b.evidence.id))
    .slice(0, 3);
}

// ---- Agent C, Drafter (local engine): only repeats evidence sentences, always cited ----
const sentences = (t: string) => t.match(/[^.!?]+(?:\.\d+[^.!?]*)*[.!?]?/g)?.map((s) => s.trim()).filter(Boolean) ?? [];
const words = (t: string) => t.trim().split(/\s+/).filter(Boolean).length;
const numbers = (t: string) => (t.match(/\d[\d,.]*/g) ?? []).map((n) => n.replace(/[,.]+$/g, "").replace(/,/g, ""));

export function numberGaps(req: Pick<Requirement, "text">, ev: Evidence[]): string[] {
  const have = new Set(ev.flatMap((e) => numbers(e.title + " " + e.text)));
  return [...new Set(numbers(req.text))].filter((n) => !have.has(n)).map((n) => `The requirement states ${n}, which the cited evidence does not mention.`);
}
/** Names requirement words the evidence never mentions, so partial matches are visible. */
export function wordGaps(req: Pick<Requirement, "text">, ev: Evidence[]): string[] {
  const have = new Set(ev.flatMap((e) => [...tokens(e.title + " " + e.text)]));
  const words = [...new Set(req.text.toLowerCase().match(/[a-z]+/g) ?? [])].filter((w) => { const t = [...tokens(w)]; return t.length > 0 && !have.has(t[0]); });
  return words.length ? [`The evidence does not mention: ${words.join(", ")}.`] : [];
}
export function expiryGaps(ev: Evidence[], now: Date): string[] {
  return ev.filter((e) => isExpired(e.expiresOn, now)).map((e) => `${e.id} expired on ${fmtDay(e.expiresOn!)}. Renew it before relying on this answer.`);
}

export function refusal(): Draft {
  return { text: NO_EVIDENCE, evidenceIds: [], confidence: 0, gaps: ["No evidence record matches this clause above the threshold."] };
}

export function draftFrom(req: Requirement, matches: Match[], now: Date): Draft {
  if (!matches.length) return refusal();
  const top = matches[0].score;
  const use = matches.filter((m) => m.score >= top * 0.85).slice(0, 2);
  const want = tokens(req.text);
  const parts: string[] = [];
  const cited: Evidence[] = [];
  for (const m of use) {
    const picked = sentences(m.evidence.text).filter((s) => [...tokens(s)].some((t) => want.has(t))).slice(0, 2);
    for (const s of picked) {
      const line = `${s.replace(/[.!?]$/, "")} [${m.evidence.id}].`;
      if (words([...parts, line].join(" ")) > REQUEST_LIMITS.words) continue;
      parts.push(line);
      if (!cited.includes(m.evidence)) cited.push(m.evidence);
    }
  }
  if (!parts.length) return refusal();
  const hard = [...numberGaps(req, cited), ...expiryGaps(cited, now)];
  const gaps = [...hard, ...wordGaps(req, cited)];
  const confidence = Math.max(0, Math.round((Math.min(0.95, 0.4 + 0.55 * top) - 0.2 * Math.min(2, hard.length)) * 100) / 100);
  return { text: parts.join(" "), evidenceIds: cited.map((e) => e.id), confidence, gaps };
}

// ---- Agent D, Checker: reports failures, never rewrites ----
export type Check = { pass: boolean; failures: string[]; ruleIds: string[] };
const PRICE = /\b(?:BDT|USD|EUR|INR|GBP)\s?\d[\d,.]*|[$€৳]\s?\d[\d,.]*/;

export function checkDraft(raw: unknown, req: Requirement, evidence: Evidence[], separateEnvelopes: boolean): Check {
  const parsed = Draft.safeParse(raw);
  if (!parsed.success) return { pass: false, failures: ["The output does not match the required format."], ruleIds: ["R8"] };
  const d = parsed.data;
  if (d.text === NO_EVIDENCE && !d.evidenceIds.length) return { pass: true, failures: [], ruleIds: ["R8"] };
  const failures: string[] = [];
  const ruleIds = new Set<string>(["R8"]);
  const known = new Map(evidence.filter((e) => !e.archived).map((e) => [e.id, e]));
  const inline = [...d.text.matchAll(/\[(E-[^\]]+)\]/g)].flatMap((m) => m[1].split(/[,;]\s*/));
  for (const id of new Set([...d.evidenceIds, ...inline])) if (!known.has(id)) failures.push(`Unknown evidence ID ${id}.`);
  if (!d.evidenceIds.length) failures.push("No evidence is cited.");
  if (inline.some((id) => !d.evidenceIds.includes(id))) failures.push("A citation in the text is missing from the evidence list.");
  if (d.evidenceIds.some((id) => !inline.includes(id))) failures.push("An evidence ID is listed but not cited in the text.");
  // A citation covers the sentence it closes, so every sentence must contain one.
  const uncited = d.text.replace(/\.\s*(\[E-)/g, " $1").split(/(?<=[.!?])\s+/).filter((s) => words(s) > 2 && !/\[E-[^\]]+\]/.test(s));
  if (uncited.length) failures.push("A sentence makes a claim without a citation.");
  if (words(d.text) > REQUEST_LIMITS.words) failures.push(`The answer is over ${REQUEST_LIMITS.words} words.`);
  const have = new Set(d.evidenceIds.flatMap((id) => (known.has(id) ? numbers(known.get(id)!.title + " " + known.get(id)!.text) : [])));
  const loose = numbers(d.text.replace(/\[[^\]]*\]/g, "")).filter((n) => !have.has(n));
  if (loose.length) failures.push(`Numbers not found in the cited evidence: ${[...new Set(loose)].join(", ")}.`);
  if (separateEnvelopes && ["Technical", "Security", "Training", "Submission"].includes(req.category) && PRICE.test(d.text)) {
    failures.push("A price appears in the technical offer."); ruleIds.add("R6");
  }
  return { pass: !failures.length, failures, ruleIds: [...ruleIds] };
}

export const needsReview = (confidence: number) => confidence < REVIEW_THRESHOLD;
export const asksSeparateEnvelopes = (reqs: { text: string }[]) => reqs.some((r) => /separate (?:envelope|volume)/i.test(r.text));

export type DraftResult = { draft: Draft; check: Check; matches: Match[] };
export function draftLocal(req: Requirement, evidence: Evidence[], separateEnvelopes: boolean, now: Date): DraftResult {
  const matches = matchEvidence(req, evidence, now);
  let draft = draftFrom(req, matches, now);
  const check = checkDraft(draft, req, evidence, separateEnvelopes);
  if (!check.pass) draft = { ...refusal(), gaps: check.failures };
  return { draft, check, matches };
}
