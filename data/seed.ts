import { addDays, dayIn, shiftIso, zonedToUtc } from "@/lib/dates";
import { asksSeparateEnvelopes, draftLocal } from "@/lib/draft";
import { extractLocal } from "@/lib/extract";
import type { Answer, AuditEvent, Evidence, Opportunity, State } from "@/lib/types";
import { RFP_A, RFP_B, RFP_C } from "./rfps";

// Synthetic data only. Every person, buyer and organisation here is fictional.
export const DEFAULT_WEIGHTS = { eligibility: 30, capability: 25, capacity: 15, margin: 15, time: 15 };
const APPROVED_A = ["1.2", "1.4", "1.5", "2.1", "2.2", "2.5"];

export function seedEvidence(today: string): Evidence[] {
  const e = (id: string, title: string, text: string, source: string, owner: string, expiresOn: string | null, category: Evidence["category"]): Evidence =>
    ({ id, title, text, source, owner, expiresOn, category, archived: false });
  return [
    e("E-01", "Trade licence", "Meghna Byte Works holds a trade licence issued by the city corporation for software services.", "Company registry folder", "Nadia", addDays(today, -20), "Eligibility"),
    e("E-02", "TIN and VAT certificates", "TIN and VAT registration certificates are current and match the registered company name.", "Finance folder", "Farhan", addDays(today, 300), "Eligibility"),
    e("E-03", "Tender security draft", "The bank has confirmed tender security of BDT 500,000. It stays valid for 28 days beyond the bid validity period, which is 148 days after the deadline.", "Bank letter", "Farhan", addDays(today, 240), "Financial"),
    e("E-04", "Similar projects list", "Meghna Byte Works completed 4 similar software projects in the last 5 years, above the usual minimum of 3. Completion certificates are on file for all 4 projects.", "Completion certificates", "Nadia", null, "Eligibility"),
    e("E-05", "Audited turnover", "Average annual turnover over the last 3 years is BDT 26,400,000, above a BDT 20,000,000 minimum.", "Audited accounts", "Farhan", null, "Financial"),
    e("E-06", "Bilingual interface", "Delivered interfaces run in Bangla and English, with a language switch on every page.", "Product test report", "Ishrat", null, "Technical"),
    e("E-07", "Data encryption", "Personal data is encrypted in transit and at rest.", "Security design note", "Ishrat", null, "Security"),
    e("E-08", "Low-bandwidth test", "Core screens load and save on a 512 kbps connection in lab tests.", "Performance test report", "Ishrat", null, "Technical"),
    e("E-09", "Audit log retention", "Audit logs are stored in append-only form and retained for 5 years.", "Operations handbook", "Ishrat", null, "Security"),
    e("E-10", "Offer packing procedure", "Technical and financial offers are packed in separate envelopes. The packing checklist has offers received by the buyer one working day before the deadline, so none are late or rejected for timing.", "Bid procedure", "Nadia", null, "Submission"),
    e("E-11", "Offer validity statement", "Signed offers remain valid for 120 days from the deadline.", "Bid procedure", "Nadia", null, "Submission"),
    e("E-12", "Delivery team", "The company employs 45 staff, including 14 engineers and 3 bid staff.", "Staff register", "Nadia", null, "General"),
  ];
}

function seedAnswers(o: Opportunity, evidence: Evidence[], approved: (clause: string) => boolean, now: Date) {
  const requirements = extractLocal(o.rfpText, o.id, o.currency).requirements;
  const env = asksSeparateEnvelopes(requirements);
  const answers: Answer[] = requirements.map((r) => {
    const { draft } = draftLocal(r, evidence, env, now);
    const ok = approved(r.clause) && draft.evidenceIds.length > 0;
    return {
      id: `ans-${o.id}-${r.clause}`, requirementId: r.id, text: draft.text, evidenceIds: draft.evidenceIds, engine: "Local rules engine",
      status: ok ? "Approved" : draft.evidenceIds.length ? "Draft" : "Needs person",
      owner: ok ? "Farhan" : null, reviewer: ok ? "Nadia" : null, confidence: draft.confidence, gaps: draft.gaps,
    };
  });
  return { requirements, answers };
}

export function createSeed(now = new Date()): State {
  const today = now.toISOString().slice(0, 10);
  const evidence = seedEvidence(today);
  const opp = (o: Pick<Opportunity, "id" | "title" | "buyer" | "country" | "timeZone" | "currency" | "status" | "rfpText" | "requiredDocumentIds" | "goInputs" | "note"> & { days: number; bidValidityDays?: number; securityExtraDays?: number }): Opportunity => {
    const { days, ...rest } = o;
    return { bidValidityDays: null, securityExtraDays: null, ...rest, deadlineUtc: zonedToUtc(addDays(dayIn(o.timeZone, now), days), "17:00", o.timeZone), previousDeadlineUtc: null, submittedAt: null, goDecision: null };
  };
  const A = opp({ id: "A", title: "Clinic Records System", buyer: "Shapla District Health Office (fictional)", country: "Bangladesh", timeZone: "Asia/Dhaka", currency: "BDT", status: "Preparing", days: 12, rfpText: RFP_A,
    requiredDocumentIds: ["D-1", "D-2", "D-3", "D-4", "D-5"], bidValidityDays: 120, securityExtraDays: 28, note: "The trade licence must be renewed before submission.",
    goInputs: { eligibilityMet: 5, eligibilityTotal: 5, eligibilityFailed: false, techMet: 4, techTotal: 5, hoursFree: 96, hoursNeeded: 160, marginPct: 16, marginTargetPct: 20 } });
  const B = opp({ id: "B", title: "Youth Digital Skills Grant", buyer: "Northlight Learning Fund (fictional)", country: "Bangladesh", timeZone: "Asia/Dhaka", currency: "USD", status: "Ready", days: 20, rfpText: RFP_B,
    requiredDocumentIds: ["D-2", "D-3", "D-5"], note: "Donor call. Every answer is approved and every document is valid.",
    goInputs: { eligibilityMet: 2, eligibilityTotal: 2, eligibilityFailed: false, techMet: 4, techTotal: 4, hoursFree: 90, hoursNeeded: 100, marginPct: 10, marginTargetPct: 12 } });
  const C = opp({ id: "C", title: "City Service Portal", buyer: "City of Alder Falls (fictional)", country: "United States", timeZone: "America/New_York", currency: "USD", status: "Reviewing", days: 30, rfpText: RFP_C,
    requiredDocumentIds: ["D-5"], note: "No SAM.gov registration is on file, so eligibility fails today.",
    goInputs: { eligibilityMet: 1, eligibilityTotal: 2, eligibilityFailed: true, techMet: 2, techTotal: 3, hoursFree: 60, hoursNeeded: 220, marginPct: 18, marginTargetPct: 20 } });
  const a = seedAnswers(A, evidence, (c) => APPROVED_A.includes(c), now);
  const b = seedAnswers(B, evidence, () => true, now);
  const c = seedAnswers(C, evidence, () => false, now);

  const ev = (n: number, hoursAgo: number, actor: string, role: string, action: string, input: string, output: string, ruleIds: string[], engine: AuditEvent["engine"], result: AuditEvent["result"] = "ok"): AuditEvent =>
    ({ id: `sample-${n}`, time: new Date(now.getTime() - hoursAgo * 3_600_000).toISOString(), actor, role, action, input, output, ruleIds, engine, result, reviewer: action === "Approve answer" && result === "ok" ? actor : null, sample: true });

  return {
    version: 1, seedDay: today, currentUserId: null,
    organisation: { id: "org-1", name: "Meghna Byte Works (fictional)", country: "Bangladesh", currency: "BDT" },
    users: [
      { id: "u-nadia", name: "Nadia", title: "Bid manager", roles: ["Writer", "Reviewer"] },
      { id: "u-farhan", name: "Farhan", title: "Bid writer", roles: ["Writer"] },
      { id: "u-ishrat", name: "Ishrat", title: "Technical adviser", roles: ["Viewer"] },
      { id: "u-arif", name: "Arif", title: "Administrator", roles: ["Admin"] },
    ],
    opportunities: [A, B, C], requirements: [...a.requirements, ...b.requirements, ...c.requirements], evidence,
    answers: [...a.answers, ...b.answers, ...c.answers],
    comments: [{ id: "c-1", answerId: "ans-A-2.4", author: "Farhan", text: "Can we attach the security design note as an annex?", time: new Date(now.getTime() - 20 * 3_600_000).toISOString() }],
    documents: [
      { id: "D-1", name: "Trade licence", mandatory: true, status: "Expired", expiresOn: addDays(today, -20) },
      { id: "D-2", name: "TIN certificate", mandatory: true, status: "Valid", expiresOn: addDays(today, 300) },
      { id: "D-3", name: "VAT certificate", mandatory: true, status: "Valid", expiresOn: addDays(today, 300) },
      { id: "D-4", name: "Tender security", mandatory: true, status: "Valid", expiresOn: addDays(today, 240) },
      { id: "D-5", name: "Experience certificates", mandatory: true, status: "Valid", expiresOn: null },
    ],
    addenda: [{ id: "ADD-1", opportunityId: "A", title: "Addendum 1", applied: false, changes: { deadlineDaysLater: 4, clauses: [{ clause: "2.2", text: "The system must work on a 256 kbps connection." }] } }],
    audit: [
      ev(10, 3, "Nadia", "Reviewer", "Check submission", "Bid A", "Blocked: trade licence expired", ["R2"], "Code", "blocked"),
      ev(9, 6, "Nadia", "Reviewer", "Move status", "Bid B", "Preparing to Ready", ["R2", "R8"], "Person"),
      ev(8, 20, "Farhan", "Writer", "Add comment", "Clause 2.4", "Comment saved", [], "Person"),
      ev(7, 22, "Farhan", "Writer", "Approve answer", "Clause 2.4", "Blocked: only a Reviewer can approve", [], "Code", "blocked"),
      ev(6, 26, "Nadia", "Reviewer", "Approve answer", "Clause 2.2", "Approved", ["R8"], "Person"),
      ev(5, 27, "Nadia", "Reviewer", "Approve answer", "Clause 2.1", "Approved", ["R8"], "Person"),
      ev(4, 30, "Farhan", "Writer", "Draft answer", "Clause 2.3", "No evidence found, needs a person", ["R8"], "Local rules engine"),
      ev(3, 31, "Farhan", "Writer", "Draft answer", "Clause 2.4", "Draft citing E-07", ["R8"], "Local rules engine"),
      ev(2, 49, "Nadia", "Writer", "Calculate go/no-go", "Bid A", "86, Go", [], "Code"),
      ev(1, 50, "Nadia", "Writer", "Extract requirements", "Bid A, 14 clauses", "12 Mandatory, 2 Optional", ["R1"], "Local rules engine"),
    ],
    settings: { weights: { ...DEFAULT_WEIGHTS }, aiEnabled: true, useLlm: false, reviewAll: false },
  };
}

/** Moves stored demo dates forward so a returning visitor never sees an expired demo. */
export function rollForward(s: State, now = new Date()): State {
  const today = now.toISOString().slice(0, 10);
  const days = Math.round((Date.parse(today) - Date.parse(s.seedDay)) / 86_400_000);
  if (days <= 0) return s;
  const d = (x: string | null) => (x ? addDays(x, days) : null);
  return {
    ...s, seedDay: today,
    opportunities: s.opportunities.map((o) => ({ ...o, deadlineUtc: shiftIso(o.deadlineUtc, days), previousDeadlineUtc: o.previousDeadlineUtc && shiftIso(o.previousDeadlineUtc, days) })),
    evidence: s.evidence.map((e) => ({ ...e, expiresOn: d(e.expiresOn) })),
    documents: s.documents.map((x) => ({ ...x, expiresOn: d(x.expiresOn) })),
  };
}
