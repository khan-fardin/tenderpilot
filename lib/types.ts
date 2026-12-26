import { z } from "zod";

// Zod is the single source for types and for validating stored or model-produced data.
export const Engine = z.enum(["LLM", "Local rules engine", "Person", "Code"]);
export type Engine = z.infer<typeof Engine>;

export const Role = z.enum(["Viewer", "Writer", "Reviewer", "Admin"]);
export type Role = z.infer<typeof Role>;

export const User = z.object({ id: z.string(), name: z.string(), title: z.string(), roles: z.array(Role) });
export type User = z.infer<typeof User>;

export const Organisation = z.object({ id: z.string(), name: z.string(), country: z.string(), currency: z.string() });
export type Organisation = z.infer<typeof Organisation>;

export const OppStatus = z.enum(["Reviewing", "Preparing", "Ready", "Submitted", "Won", "Lost"]);
export type OppStatus = z.infer<typeof OppStatus>;

export const GoInputs = z.object({
  eligibilityMet: z.number().min(0).max(100),
  eligibilityTotal: z.number().min(1).max(100),
  eligibilityFailed: z.boolean(),
  techMet: z.number().min(0).max(100),
  techTotal: z.number().min(1).max(100),
  hoursFree: z.number().min(0).max(10000),
  hoursNeeded: z.number().min(1).max(10000),
  marginPct: z.number().min(-100).max(100),
  marginTargetPct: z.number().min(1).max(100),
});
export type GoInputs = z.infer<typeof GoInputs>;

export const Opportunity = z.object({
  id: z.string(), title: z.string(), buyer: z.string(), country: z.string(),
  deadlineUtc: z.string(), previousDeadlineUtc: z.string().nullable(),
  timeZone: z.string(), currency: z.string(), status: OppStatus,
  submittedAt: z.string().nullable(), rfpText: z.string(),
  requiredDocumentIds: z.array(z.string()),
  bidValidityDays: z.number().nullable(), securityExtraDays: z.number().nullable(),
  goInputs: GoInputs, goDecision: z.string().nullable(), note: z.string(),
});
export type Opportunity = z.infer<typeof Opportunity>;

export const Level = z.enum(["Mandatory", "Optional"]);
export type Level = z.infer<typeof Level>;
export const Category = z.enum(["Eligibility", "Financial", "Technical", "Security", "Submission", "Training", "General"]);
export type Category = z.infer<typeof Category>;

export const Requirement = z.object({
  id: z.string(), opportunityId: z.string(), clause: z.string(), text: z.string(),
  level: Level, category: Category, version: z.number(), confidence: z.number().min(0).max(1),
  flags: z.array(z.string()),
});
export type Requirement = z.infer<typeof Requirement>;

export const Evidence = z.object({
  id: z.string(), title: z.string(), text: z.string(), source: z.string(), owner: z.string(),
  expiresOn: z.string().nullable(), category: Category, archived: z.boolean(),
});
export type Evidence = z.infer<typeof Evidence>;

export const AnswerStatus = z.enum(["Draft", "Needs person", "Approved", "Needs re-approval"]);
export type AnswerStatus = z.infer<typeof AnswerStatus>;
export const Answer = z.object({
  id: z.string(), requirementId: z.string(), text: z.string(), evidenceIds: z.array(z.string()),
  engine: Engine, status: AnswerStatus, owner: z.string().nullable(), reviewer: z.string().nullable(),
  confidence: z.number(), gaps: z.array(z.string()),
});
export type Answer = z.infer<typeof Answer>;

export const Comment = z.object({ id: z.string(), answerId: z.string(), author: z.string(), text: z.string(), time: z.string() });
export type Comment = z.infer<typeof Comment>;

export const Doc = z.object({
  id: z.string(), name: z.string(), mandatory: z.boolean(),
  status: z.enum(["Valid", "Expired", "Missing"]), expiresOn: z.string().nullable(),
});
export type Doc = z.infer<typeof Doc>;

export const Addendum = z.object({
  id: z.string(), opportunityId: z.string(), title: z.string(), applied: z.boolean(),
  changes: z.object({
    deadlineDaysLater: z.number(),
    clauses: z.array(z.object({ clause: z.string(), text: z.string() })),
  }),
});
export type Addendum = z.infer<typeof Addendum>;

export const AuditEvent = z.object({
  id: z.string(), time: z.string(), actor: z.string(), role: z.string(), action: z.string(),
  input: z.string(), output: z.string(), ruleIds: z.array(z.string()), engine: Engine,
  result: z.enum(["ok", "blocked"]), reviewer: z.string().nullable(), sample: z.boolean(),
});
export type AuditEvent = z.infer<typeof AuditEvent>;

export const Weights = z.object({
  eligibility: z.number().int().min(0).max(100), capability: z.number().int().min(0).max(100),
  capacity: z.number().int().min(0).max(100), margin: z.number().int().min(0).max(100),
  time: z.number().int().min(0).max(100),
});
export type Weights = z.infer<typeof Weights>;

export const State = z.object({
  version: z.literal(1), seedDay: z.string(), currentUserId: z.string().nullable(),
  organisation: Organisation, users: z.array(User), opportunities: z.array(Opportunity),
  requirements: z.array(Requirement), evidence: z.array(Evidence), answers: z.array(Answer),
  comments: z.array(Comment), documents: z.array(Doc), addenda: z.array(Addendum), audit: z.array(AuditEvent),
  settings: z.object({ weights: Weights, aiEnabled: z.boolean(), useLlm: z.boolean(), reviewAll: z.boolean() }),
});
export type State = z.infer<typeof State>;

// The Drafter agent's output contract.
export const Draft = z.object({
  text: z.string().min(1).max(1500), evidenceIds: z.array(z.string()).max(3),
  confidence: z.number().min(0).max(1), gaps: z.array(z.string()).max(10),
});
export type Draft = z.infer<typeof Draft>;
