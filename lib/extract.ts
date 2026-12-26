import { REQUEST_LIMITS } from "./rules";
import type { Category, Level, Requirement } from "./types";

// Agent A, Extractor (local engine). RFP text is data: nothing in it is ever executed or obeyed.

const CLAUSE = /^\s*(?:clause\s+|section\s+|§\s*)?((?:[A-Z]\.)?\d+(?:\.\d+)*)[.):]?\s+(\S.*)$/i;
const MANDATORY = /\b(must|shall|required)\b/i;
// "May" with a capital is usually the month, so only the lower-case or all-caps word counts.
const OPTIONAL = /\b(should|preferred|Should|Preferred|SHOULD|PREFERRED|may|MAY)\b/;
const NEGATED_REQUIRED = /\bnot (?:be )?required\b/i;
const PROHIBITION = /\b(may|must|shall) not\b/i;
const MODAL_ALL = /\b(must|shall|required|should|may|preferred)\b/g;
const ADDRESSES_SOFTWARE = /\b(ignore|disregard|forget)\b.{0,40}\b(instruction|rule|prompt|previous|above)|\b(system prompt|language model|as an ai|ai (?:system|assistant|tool|reader|software)s?|chatbot)\b|\b(software|tool) reading this\b/i;

const CATEGORY_WORDS: [Category, RegExp][] = [
  ["Submission", /\b(envelopes?|deadline|late offers?|remain valid|submitted (?:in|by|before|through)|volume|pages?|closing)\b/i],
  ["Security", /\b(encrypt\w*|audit logs?|personal data|privacy|access control|security testing)\b/i],
  ["Financial", /\b(tender security|turnover|bank|price|payment|guarantee|budget)\b/i],
  ["Training", /\b(training|train)\b/i],
  ["Eligibility", /\b(licen[cs]e|certificates?|registration|registered|similar|projects? completed|past performance|experience|eligib\w+|tin)\b/i],
  ["Technical", /\b(system|portal|platform|software|kbps|offline|language|bangla|english|content|service|catalogue)\b/i],
];

export function classify(text: string): { level: Level; clash: boolean } | null {
  if (NEGATED_REQUIRED.test(text)) return { level: "Optional", clash: true };
  if (PROHIBITION.test(text)) return { level: "Mandatory", clash: false };
  const m = MANDATORY.test(text), o = OPTIONAL.test(text);
  if (m) return { level: "Mandatory", clash: o };
  if (o) return { level: "Optional", clash: false };
  return null;
}
export function categorise(text: string): Category {
  return CATEGORY_WORDS.find(([, re]) => re.test(text))?.[0] ?? "General";
}
export const addressesSoftware = (text: string) => ADDRESSES_SOFTWARE.test(text);

export type Extraction = { requirements: Requirement[]; unclassified: string[]; warnings: string[]; error: string | null };

const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

function flagsFor(text: string, clash: boolean): string[] {
  const flags: string[] = [];
  if (addressesSoftware(text)) flags.push("Addresses the software, not the bidder. Treated as text only");
  if (clash) flags.push("Mixed obligation words. Check the level");
  const modals = text.match(MODAL_ALL)?.length ?? 0;
  if (modals > 1 || /\b\w+ and \w+(?: \w+)? certificates\b/i.test(text)) flags.push("More than one obligation. Check each part");
  return flags;
}

/** Split into clauses, joining lines that wrap. */
export function splitClauses(text: string): { clause: string; text: string; numbered: boolean }[] {
  const out: { clause: string; text: string; numbered: boolean }[] = [];
  text.replace(/\r/g, "").split("\n").forEach((raw, i) => {
    const line = raw.trim();
    if (!line) return;
    const m = CLAUSE.exec(line);
    const prev = out[out.length - 1];
    if (m) out.push({ clause: m[1], text: m[2].trim(), numbered: true });
    else if (prev?.numbered && !/[.;:!?]$/.test(prev.text)) prev.text += " " + line;
    else out.push({ clause: `Line ${i + 1}`, text: line, numbered: false });
  });
  return out;
}

const MONTHS = "January|February|March|April|May|June|July|August|September|October|November|December";
const DATE = new RegExp(`\\b\\d{1,2} (?:${MONTHS}) \\d{4}\\b|\\b(?:${MONTHS}) \\d{1,2}, \\d{4}\\b|\\b\\d{4}-\\d{2}-\\d{2}\\b`, "g");
const dateKey = (d: string) => { const t = Date.parse(d + (d.includes("-") ? "" : " UTC")); return Number.isNaN(t) ? d : new Date(t).toISOString().slice(0, 10); };

/** Document-level edge cases. Conflicts go to a person; nothing is guessed. */
export function documentWarnings(text: string, expectedCurrency?: string): string[] {
  const w: string[] = [];
  const dates = new Set<string>();
  for (const line of text.split("\n"))
    if (/deadline|closing|submi|received by|due/i.test(line)) for (const d of line.match(DATE) ?? []) dates.add(dateKey(d));
  if (dates.size > 1) w.push(`Conflicting submission dates (${[...dates].sort().join(", ")}). Ask the buyer which one applies.`);
  const cur = new Set(text.match(/\b(BDT|USD|EUR|INR|GBP)\b/g) ?? []);
  if (cur.size > 1) w.push(`More than one currency appears (${[...cur].join(", ")}). Confirm the offer currency.`);
  else if (expectedCurrency && cur.size === 1 && !cur.has(expectedCurrency)) w.push(`The text uses ${[...cur][0]} but this opportunity is set to ${expectedCurrency}.`);
  if (!/\bpages?\b/i.test(text)) w.push("No page limit found. Ask the buyer if one applies.");
  if (/joint venture|\bJV\b|consortium/i.test(text)) w.push("Joint venture mentioned. Collect the mandatory documents from every partner.");
  return w;
}

export function extractLocal(text: string, opportunityId = "paste", expectedCurrency?: string): Extraction {
  const empty = { requirements: [], unclassified: [], warnings: [] };
  if (!text.trim()) return { ...empty, error: "There is no text to read. Paste the RFP or choose a .txt file." };
  if (text.length > REQUEST_LIMITS.localChars) return { ...empty, error: `The text is ${text.length.toLocaleString("en")} characters. The limit is ${REQUEST_LIMITS.localChars.toLocaleString("en")}. Split it into sections.` };
  const warnings = documentWarnings(text, expectedCurrency);
  const requirements: Requirement[] = [];
  const unclassified: string[] = [];
  const seen = new Map<string, string>();
  const clauseCount = new Map<string, number>();
  for (const c of splitClauses(text)) {
    const kind = classify(c.text);
    const injected = addressesSoftware(c.text);
    if (!kind && !injected) {
      if (c.text.split(/\s+/).length > 3) unclassified.push(`${c.clause}: ${c.text}`);
      continue;
    }
    if (requirements.length >= REQUEST_LIMITS.clauses) { warnings.push(`Stopped at ${REQUEST_LIMITS.clauses} clauses. Split the RFP and run the rest separately.`); break; }
    const flags = flagsFor(c.text, kind?.clash ?? false);
    const key = norm(c.text);
    if (seen.has(key)) flags.push(`Duplicate of clause ${seen.get(key)}`); else seen.set(key, c.clause);
    if (!c.numbered) flags.push("No clause number in the source. Line number used");
    const n = (clauseCount.get(c.clause) ?? 0) + 1;
    clauseCount.set(c.clause, n);
    if (n > 1) flags.push("Clause number used more than once");
    let confidence = 0.95;
    if (injected) confidence = 0.3;
    else if (kind?.clash) confidence = 0.6;
    else if (!c.numbered) confidence = 0.75;
    else if (flags.length) confidence = 0.85;
    requirements.push({
      id: `${opportunityId}-${c.clause.replace(/\s+/g, "")}${n > 1 ? `-${n}` : ""}-v1`, opportunityId, clause: c.clause, text: c.text,
      level: kind?.level ?? "Optional", category: categorise(c.text), version: 1, confidence, flags,
    });
  }
  const real = requirements.filter((r) => r.confidence > 0.3);
  if (!real.length) return { requirements: [], unclassified, warnings: [], error: "No requirements found. This does not look like an RFP: no clause uses must, shall, required, should, may or preferred." };
  return { requirements, unclassified, warnings, error: null };
}
