import { z } from "zod";
import { addDays, daysLeft, isLate, shiftIso } from "./dates";
import { asksSeparateEnvelopes, checkDraft, numberGaps, expiryGaps, NO_EVIDENCE } from "./draft";
import { currentRequirements, docValid, goNoGo, isCited, opportunityReadiness, requiredDocs } from "./scoring";
import { Draft, Engine, GoInputs, OppStatus, Requirement, Role, Weights, type AuditEvent, type Engine as EngineT, type Opportunity, type State, type User } from "./types";

// Every change to the workspace goes through act(). It checks permission, applies rules and writes the audit record.

export type Permission = "read" | "draft" | "comment" | "assign" | "approve" | "admin";
export const PERMISSIONS: Record<Role, Permission[]> = {
  Viewer: ["read"],
  Writer: ["read", "draft", "comment"],
  Reviewer: ["read", "comment", "assign", "approve"],
  Admin: ["read", "admin"],
};
export const can = (u: User, p: Permission) => u.roles.some((r) => PERMISSIONS[r].includes(p));
const NEED: Record<Permission, string> = { read: "Viewer", draft: "Writer", comment: "Writer or Reviewer", assign: "Reviewer", approve: "Reviewer", admin: "Admin" };

const id = z.string().min(1).max(80);
export const Action = z.discriminatedUnion("type", [
  z.object({ type: z.literal("logExtract"), source: z.string().max(80), total: z.number(), mandatory: z.number(), engine: Engine, warnings: z.number() }),
  z.object({ type: z.literal("saveOpportunity"), title: z.string().trim().min(3, "Give the opportunity a title of at least 3 characters.").max(120), deadlineUtc: z.iso.datetime(), timeZone: z.string().max(60), currency: z.string().length(3), requirements: z.array(Requirement).min(1).max(200) }),
  z.object({ type: z.literal("calculateGo"), opportunityId: id, inputs: GoInputs }),
  z.object({ type: z.literal("decideGo"), opportunityId: id, decision: z.enum(["Go", "Review", "No-go"]) }),
  z.object({ type: z.literal("saveDraft"), requirementId: id, draft: Draft, engine: Engine }),
  z.object({ type: z.literal("editAnswer"), answerId: id, text: z.string().trim().min(1, "Write an answer first.").max(1500) }),
  z.object({ type: z.literal("assignOwner"), answerId: id, owner: z.string().max(80) }),
  z.object({ type: z.literal("comment"), answerId: id, text: z.string().trim().min(1, "Write a comment first.").max(500) }),
  z.object({ type: z.literal("approve"), answerId: id }),
  z.object({ type: z.literal("replaceDocument"), documentId: id }),
  z.object({ type: z.literal("applyAddendum"), addendumId: id }),
  z.object({ type: z.literal("moveStatus"), opportunityId: id, status: OppStatus }),
  z.object({ type: z.literal("logPack"), opportunityId: id }),
  z.object({ type: z.literal("setRole"), userId: id, roles: z.array(Role).min(1, "Keep at least one role.") }),
  z.object({ type: z.literal("setWeights"), weights: Weights }),
  z.object({ type: z.literal("setAi"), enabled: z.boolean() }),
  z.object({ type: z.literal("setUseLlm"), useLlm: z.boolean() }),
  z.object({ type: z.literal("archiveEvidence"), evidenceId: id, archived: z.boolean() }),
  z.object({ type: z.literal("logEval"), engine: Engine, passed: z.number(), refusals: z.number(), met: z.boolean() }),
]);
export type Action = z.infer<typeof Action>;

const PERM: Record<Action["type"], Permission> = {
  logExtract: "draft", saveOpportunity: "draft", calculateGo: "draft", decideGo: "approve", saveDraft: "draft", editAnswer: "draft",
  assignOwner: "assign", comment: "comment", approve: "approve", replaceDocument: "draft", applyAddendum: "draft", moveStatus: "approve", logPack: "read",
  setRole: "admin", setWeights: "admin", setAi: "admin", setUseLlm: "draft", archiveEvidence: "admin", logEval: "read",
};
const LABEL: Record<Action["type"], string> = {
  logExtract: "Extract requirements", saveOpportunity: "Save opportunity", calculateGo: "Calculate go/no-go", decideGo: "Record go/no-go decision", saveDraft: "Draft answer",
  editAnswer: "Edit answer", assignOwner: "Assign owner", comment: "Add comment", approve: "Approve answer", replaceDocument: "Replace document", applyAddendum: "Apply addendum",
  moveStatus: "Move status", logPack: "Download pack", setRole: "Change role", setWeights: "Change score weights", setAi: "Switch AI engine", setUseLlm: "Choose engine",
  archiveEvidence: "Archive evidence", logEval: "Run AI evaluation",
};

export type Result = { state: State; ok: boolean; message: string };
type Outcome = { state: State; message: string; input: string; ruleIds?: string[]; engine?: EngineT; reviewer?: string };
class Blocked extends Error { constructor(m: string, public ruleIds: string[] = [], public input = "") { super(m); } }

const NEXT: Record<OppStatus, OppStatus[]> = { Reviewing: ["Preparing"], Preparing: ["Reviewing", "Ready"], Ready: ["Preparing", "Submitted"], Submitted: ["Won", "Lost"], Won: [], Lost: [] };
export const nextStatuses = (s: OppStatus) => NEXT[s];

/** Reasons a bid cannot be marked Ready or Submitted. */
export function gate(s: State, o: Opportunity, now: Date): { reasons: string[]; ruleIds: string[] } {
  const reasons: string[] = [], rules = new Set<string>();
  if (isLate(o.deadlineUtc, now)) { reasons.push("The deadline has passed, so this bid is late"); rules.add("R3"); }
  for (const d of requiredDocs(s, o)) if (!docValid(d, now)) { reasons.push(`${d.name} is ${d.status === "Valid" ? "expired" : d.status.toLowerCase()}`); rules.add("R2"); }
  const reqs = currentRequirements(s, o.id);
  const open = reqs.filter((r) => { const a = s.answers.find((x) => x.requirementId === r.id); return r.level === "Mandatory" && !(a?.status === "Approved" && isCited(a, s.evidence)); });
  if (open.length) { reasons.push(`${open.length} mandatory ${open.length === 1 ? "answer is" : "answers are"} not approved with evidence`); rules.add("R8"); }
  if (!reqs.length) reasons.push("No requirements are loaded");
  return { reasons, ruleIds: [...rules] };
}

/** Clauses touched by an addendum: the changed ones, plus clauses whose dates depend on the deadline. */
export function affectedClauses(s: State, addendumId: string): { clause: string; why: string }[] {
  const ad = s.addenda.find((a) => a.id === addendumId)!;
  const out = ad.changes.clauses.map((c) => ({ clause: c.clause, why: "Wording changed" }));
  if (ad.changes.deadlineDaysLater)
    for (const r of currentRequirements(s, ad.opportunityId))
      if (/\bdeadline\b|bid validity|remain valid/i.test(r.text) && !out.some((x) => x.clause === r.clause)) out.push({ clause: r.clause, why: "Date depends on the deadline" });
  return out.sort((a, b) => a.clause.localeCompare(b.clause, "en", { numeric: true }));
}

export function act(state: State, raw: unknown, user: User, now = new Date()): Result {
  const parsed = Action.safeParse(raw);
  const type = (raw as { type?: Action["type"] })?.type;
  const label = (type && LABEL[type]) || "Unknown action";
  const log = (s: State, e: Partial<AuditEvent>): State => ({
    ...s, audit: [{ id: `ev-${now.getTime()}-${s.audit.length}`, time: now.toISOString(), actor: user.name, role: user.roles.join(", "), action: label, input: "", output: "", ruleIds: [], engine: "Person" as const, result: "ok" as const, reviewer: null, sample: false, ...e }, ...s.audit].slice(0, 500),
  });
  const block = (m: string, ruleIds: string[] = [], input = ""): Result => ({ state: log(state, { input, output: `Blocked: ${m}`, ruleIds, engine: "Code", result: "blocked" }), ok: false, message: m });
  if (!parsed.success) return block(parsed.error.issues[0]?.message ?? "Invalid input");
  const a = parsed.data;
  if (!can(user, PERM[a.type])) return block(`${user.name} is a ${user.roles.join(" and ")}. This needs the ${NEED[PERM[a.type]]} role.`);
  try {
    const o = apply(state, a, user, now);
    return { state: log(o.state, { input: o.input, output: o.message, ruleIds: o.ruleIds ?? [], engine: o.engine ?? "Person", reviewer: o.reviewer ?? null }), ok: true, message: o.message };
  } catch (e) {
    if (e instanceof Blocked) return block(e.message, e.ruleIds, e.input);
    throw e;
  }
}

function apply(s: State, a: Action, user: User, now: Date): Outcome {
  const opp = (oid: string) => s.opportunities.find((o) => o.id === oid) ?? raise("That opportunity does not exist");
  const ans = (aid: string) => {
    const x = s.answers.find((y) => y.id === aid) ?? raise("That answer does not exist");
    const r = s.requirements.find((y) => y.id === x.requirementId)!;
    if (opp(r.opportunityId).submittedAt) throw new Blocked("This bid is submitted, so its answers are locked", ["R3"], `Clause ${r.clause}`);
    return { x, r, input: `Bid ${r.opportunityId}, clause ${r.clause}` };
  };
  const setOpp = (oid: string, p: Partial<Opportunity>) => ({ ...s, opportunities: s.opportunities.map((o) => (o.id === oid ? { ...o, ...p } : o)) });
  const setAns = (aid: string, p: Partial<State["answers"][number]>) => ({ ...s, answers: s.answers.map((x) => (x.id === aid ? { ...x, ...p } : x)) });
  const aiOn = () => { if (!s.settings.aiEnabled) throw new Blocked("An administrator has switched the AI engine off"); };

  switch (a.type) {
    case "logExtract": aiOn();
      return { state: s, input: `${a.source}, ${a.total} clauses, ${a.warnings} document warnings`, message: `${a.mandatory} Mandatory, ${a.total - a.mandatory} Optional`, ruleIds: ["R1"], engine: a.engine };
    case "saveOpportunity": {
      if (isLate(a.deadlineUtc, now)) throw new Blocked("The deadline is already in the past", ["R3"], a.title);
      const n = s.opportunities.filter((o) => o.id.startsWith("P")).length + 1, oid = `P${n}`;
      const o: Opportunity = { id: oid, title: a.title, buyer: "Entered by you", country: "Not set", deadlineUtc: a.deadlineUtc, previousDeadlineUtc: null, timeZone: a.timeZone, currency: a.currency, status: "Reviewing", submittedAt: null, rfpText: "",
        requiredDocumentIds: s.documents.map((d) => d.id), bidValidityDays: null, securityExtraDays: null, goDecision: null, note: "All 5 library documents are treated as mandatory until a person checks the RFP.",
        goInputs: { eligibilityMet: 0, eligibilityTotal: Math.max(1, a.requirements.filter((r) => r.category === "Eligibility").length), eligibilityFailed: false, techMet: 0, techTotal: Math.max(1, a.requirements.filter((r) => ["Technical", "Security"].includes(r.category)).length), hoursFree: 0, hoursNeeded: 40, marginPct: 0, marginTargetPct: 20 } };
      const reqs = a.requirements.map((r) => ({ ...r, id: r.id.replace(/^[^-]+-/, `${oid}-`), opportunityId: oid }));
      return { state: { ...s, opportunities: [...s.opportunities, o], requirements: [...s.requirements, ...reqs] }, input: a.title, message: `Saved as bid ${oid} with ${reqs.length} requirements` };
    }
    case "calculateGo": {
      const o = opp(a.opportunityId), g = goNoGo(a.inputs, daysLeft(o.deadlineUtc, o.timeZone, now), s.settings.weights);
      return { state: setOpp(o.id, { goInputs: a.inputs }), input: `Bid ${o.id}`, message: `${g.total}, ${g.verdict}`, engine: "Code" };
    }
    case "decideGo": opp(a.opportunityId);
      return { state: setOpp(a.opportunityId, { goDecision: `${a.decision}, decided by ${user.name}` }), input: `Bid ${a.opportunityId}`, message: `Decision recorded: ${a.decision}`, reviewer: user.name };
    case "saveDraft": {
      aiOn();
      const r = s.requirements.find((x) => x.id === a.requirementId) ?? raise("That clause does not exist");
      const input = `Bid ${r.opportunityId}, clause ${r.clause}`;
      if (opp(r.opportunityId).submittedAt) throw new Blocked("This bid is submitted, so its answers are locked", ["R3"], input);
      const c = checkDraft(a.draft, r, s.evidence, asksSeparateEnvelopes(currentRequirements(s, r.opportunityId)));
      if (!c.pass) throw new Blocked(c.failures.join(" "), c.ruleIds, input);
      const old = s.answers.find((x) => x.requirementId === r.id);
      const refused = !a.draft.evidenceIds.length;
      const next = { id: old?.id ?? `ans-${r.id}`, requirementId: r.id, ...a.draft, engine: a.engine, status: refused ? ("Needs person" as const) : ("Draft" as const), owner: old?.owner ?? null, reviewer: null };
      return { state: { ...s, answers: old ? s.answers.map((x) => (x.id === old.id ? next : x)) : [...s.answers, next] }, input, message: refused ? NO_EVIDENCE : `Draft citing ${a.draft.evidenceIds.join(", ")}`, ruleIds: c.ruleIds, engine: a.engine };
    }
    case "editAnswer": {
      const { x, r, input } = ans(a.answerId);
      const ids = [...new Set([...a.text.matchAll(/\[(E-[^\],\s]+)\]/g)].map((m) => m[1]))].slice(0, 3);
      const c = checkDraft({ text: a.text, evidenceIds: ids, confidence: 1, gaps: [] }, r, s.evidence, asksSeparateEnvelopes(currentRequirements(s, r.opportunityId)));
      if (!c.pass) throw new Blocked(c.failures.join(" "), c.ruleIds, input);
      const ev = s.evidence.filter((e) => ids.includes(e.id));
      return { state: setAns(x.id, { text: a.text, evidenceIds: ids, engine: "Person", status: "Draft", reviewer: null, confidence: 1, gaps: [...numberGaps(r, ev), ...expiryGaps(ev, now)] }), input, message: `Edited, citing ${ids.join(", ")}`, ruleIds: c.ruleIds };
    }
    case "assignOwner": {
      const { x, input } = ans(a.answerId);
      if (!s.users.some((u) => u.name === a.owner)) throw new Blocked("Choose an owner from the team", [], input);
      return { state: setAns(x.id, { owner: a.owner }), input, message: `Owner set to ${a.owner}` };
    }
    case "comment": {
      const { x, input } = ans(a.answerId);
      return { state: { ...s, comments: [...s.comments, { id: `c-${now.getTime()}-${s.comments.length}`, answerId: x.id, author: user.name, text: a.text, time: now.toISOString() }] }, input, message: "Comment saved" };
    }
    case "approve": {
      const { x, r, input } = ans(a.answerId);
      const c = checkDraft({ text: x.text, evidenceIds: x.evidenceIds, confidence: x.confidence, gaps: x.gaps }, r, s.evidence, asksSeparateEnvelopes(currentRequirements(s, r.opportunityId)));
      if (!x.evidenceIds.length) throw new Blocked("This answer has no evidence, so it cannot be approved", ["R8"], input);
      if (!c.pass) throw new Blocked(c.failures.join(" "), c.ruleIds, input);
      return { state: setAns(x.id, { status: "Approved", reviewer: user.name }), input, message: "Approved", ruleIds: c.ruleIds, reviewer: user.name };
    }
    case "replaceDocument": {
      const d = s.documents.find((x) => x.id === a.documentId) ?? raise("That document does not exist");
      if (docValid(d, now)) throw new Blocked(`${d.name} is already valid`, ["R2"], d.name);
      const until = addDays(now.toISOString().slice(0, 10), 365);
      return { state: { ...s, documents: s.documents.map((x) => (x.id === d.id ? { ...x, status: "Valid" as const, expiresOn: until } : x)), evidence: s.evidence.map((e) => (e.title === d.name ? { ...e, expiresOn: until } : e)),
        answers: s.answers.map((x) => (d.id === "D-1" && x.evidenceIds.includes("E-01") ? { ...x, gaps: x.gaps.filter((g) => !g.startsWith("E-01 expired")) } : x)) }, input: d.name, message: `Replaced with a sample document valid until ${until}`, ruleIds: ["R2"] };
    }
    case "applyAddendum": {
      const ad = s.addenda.find((x) => x.id === a.addendumId) ?? raise("That addendum does not exist");
      const o = opp(ad.opportunityId);
      if (ad.applied) throw new Blocked(`${ad.title} is already applied`, ["R5"], ad.title);
      if (o.submittedAt) throw new Blocked("This bid is already submitted", ["R3"], ad.title);
      const touched = affectedClauses(s, ad.id).map((x) => x.clause);
      let requirements = s.requirements, answers = s.answers;
      const reset: string[] = [];
      for (const r of currentRequirements(s, o.id)) {
        if (!touched.includes(r.clause)) continue;
        const change = ad.changes.clauses.find((c) => c.clause === r.clause);
        const next = change ? { ...r, id: r.id.replace(/-v\d+$/, `-v${r.version + 1}`), version: r.version + 1, text: change.text, flags: [...r.flags, `Changed by ${ad.title}`] } : r;
        if (change) requirements = [...requirements, next];
        answers = answers.map((x) => {
          if (x.requirementId !== r.id) return x;
          const ev = s.evidence.filter((e) => x.evidenceIds.includes(e.id));
          if (x.status === "Approved") reset.push(r.clause);
          return { ...x, requirementId: next.id, status: x.status === "Approved" ? ("Needs re-approval" as const) : x.status, reviewer: x.status === "Approved" ? null : x.reviewer, gaps: change ? [...numberGaps(next, ev), ...expiryGaps(ev, now)] : x.gaps };
        });
      }
      const next: State = { ...s, requirements, answers, addenda: s.addenda.map((x) => (x.id === ad.id ? { ...x, applied: true } : x)),
        opportunities: s.opportunities.map((x) => (x.id === o.id ? { ...x, previousDeadlineUtc: o.deadlineUtc, deadlineUtc: shiftIso(o.deadlineUtc, ad.changes.deadlineDaysLater), status: x.status === "Ready" ? ("Preparing" as const) : x.status } : x)) };
      return { state: next, input: `Bid ${o.id}, ${ad.title}`, message: `Deadline moved ${ad.changes.deadlineDaysLater} days later. Affected clauses ${touched.join(", ")}. Approvals reset: ${reset.join(", ") || "none"}`, ruleIds: ["R5"], engine: "Code" };
    }
    case "moveStatus": {
      const o = opp(a.opportunityId), input = `Bid ${o.id}`;
      if (!NEXT[o.status].includes(a.status)) throw new Blocked(`A bid cannot move from ${o.status} to ${a.status}`, [], input);
      if (a.status === "Ready" || a.status === "Submitted") {
        const g = gate(s, o, now);
        if (g.reasons.length) throw new Blocked(g.reasons.join(". "), g.ruleIds, input);
      }
      // The time always comes from the clock at the moment of recording, so it cannot be backdated (R3).
      return { state: setOpp(o.id, { status: a.status, ...(a.status === "Submitted" ? { submittedAt: now.toISOString() } : {}) }), input, message: `${o.status} to ${a.status}`, ruleIds: ["R2", "R3", "R8"], reviewer: user.name };
    }
    case "logPack": opp(a.opportunityId);
      return { state: s, input: `Bid ${a.opportunityId}`, message: "Pack created as HTML", engine: "Code" };
    case "setRole": {
      const u = s.users.find((x) => x.id === a.userId) ?? raise("That user does not exist");
      const users = s.users.map((x) => (x.id === u.id ? { ...x, roles: [...new Set(a.roles)] } : x));
      if (!users.some((x) => x.roles.includes("Admin"))) throw new Blocked("Keep at least one Admin", [], u.name);
      return { state: { ...s, users }, input: u.name, message: `${u.roles.join(", ")} to ${a.roles.join(", ")}` };
    }
    case "setWeights": {
      const sum = Object.values(a.weights).reduce((x, y) => x + y, 0);
      if (sum !== 100) throw new Blocked(`The weights add up to ${sum}. They must total 100`);
      return { state: { ...s, settings: { ...s.settings, weights: a.weights } }, input: "Go/no-go weights", message: Object.entries(a.weights).map(([k, v]) => `${k} ${v}`).join(", ") };
    }
    case "setAi": return { state: { ...s, settings: { ...s.settings, aiEnabled: a.enabled } }, input: "AI engine", message: a.enabled ? "Switched on" : "Switched off" };
    case "setUseLlm": return { state: { ...s, settings: { ...s.settings, useLlm: a.useLlm } }, input: "Engine", message: a.useLlm ? "LLM chosen. Text will be sent to the server" : "Local rules engine chosen" };
    case "archiveEvidence": {
      if (!s.evidence.some((e) => e.id === a.evidenceId)) raise("That evidence does not exist");
      return { state: { ...s, evidence: s.evidence.map((e) => (e.id === a.evidenceId ? { ...e, archived: a.archived } : e)) }, input: a.evidenceId, message: a.archived ? "Archived" : "Restored" };
    }
    case "logEval": return { state: { ...s, settings: { ...s.settings, reviewAll: !a.met } }, input: "10 labelled cases", message: `${a.passed} of 10 passed, refusals ${a.refusals} of 2${a.met ? "" : ". Human review required for all drafts"}`, ruleIds: ["R1", "R8"], engine: a.engine };
  }
}
function raise(m: string): never { throw new Blocked(m); }
