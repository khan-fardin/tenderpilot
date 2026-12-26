import { describe, expect, it } from "vitest";
import { createSeed, rollForward } from "@/data/seed";
import { exampleRfp, RFP_A } from "@/data/rfps";
import { act, can } from "@/lib/actions";
import { daysLeft, shiftIso, zonedToUtc } from "@/lib/dates";
import { checkDraft, draftLocal, NO_EVIDENCE } from "@/lib/draft";
import { extractLocal } from "@/lib/extract";
import { pairedTest, runEval } from "@/lib/evals";
import { costToServe, paybackMonths, revenue, total, YEARS } from "@/lib/finance";
import { buildPack } from "@/lib/pack";
import { currentRequirements, goNoGo, opportunityReadiness, qcbs, readiness, securityValidityDays } from "@/lib/scoring";
import { State } from "@/lib/types";

const now = new Date("2030-03-10T06:00:00Z");
const S = () => createSeed(now);
const U = (s: State, id: string) => s.users.find((u) => u.id === id)!;
const nadia = (s: State) => U(s, "u-nadia"), arif = (s: State) => U(s, "u-arif"), viewer = (s: State) => U(s, "u-ishrat");
const req = (s: State, c: string, o = "A") => currentRequirements(s, o).find((r) => r.clause === c)!;
const answer = (s: State, c: string, o = "A") => s.answers.find((a) => a.requirementId === req(s, c, o).id)!;

describe("required tests", () => {
  it("RFP A gives 14 requirements, 12 Mandatory, 2 Optional, all with clause numbers", () => {
    const r = extractLocal(RFP_A, "A", "BDT").requirements;
    expect([r.length, r.filter((x) => x.level === "Mandatory").length, r.filter((x) => x.level === "Optional").length]).toEqual([14, 12, 2]);
    expect(r.every((x) => /^\d\.\d$/.test(x.clause))).toBe(true);
  });
  it("QCBS gives financial 80 and combined 81.6", () => expect(qcbs(82, 80, 9_000_000, 7_200_000)).toEqual({ financial: 80, combined: 81.6 }));
  it("go/no-go gives 30 + 20 + 9 + 12 + 15 = 86, Go", () => {
    const s = S(), o = s.opportunities[0];
    const g = goNoGo(o.goInputs, daysLeft(o.deadlineUtc, o.timeZone, now), s.settings.weights);
    expect(g.subs.map((x) => x.points)).toEqual([30, 20, 9, 12, 15]);
    expect([g.total, g.verdict]).toEqual([86, "Go"]);
  });
  it("readiness gives 49 Blocked, then 84.3 after the licence is replaced", () => {
    const s = S(), before = opportunityReadiness(s, "A", now);
    expect(before).toMatchObject({ raw: 76.3, score: 49, blocked: true, input: { cited: 12, approved: 6, requirements: 14, days: 12 } });
    const r = act(s, { type: "replaceDocument", documentId: "D-1" }, nadia(s), now);
    expect(r.ok).toBe(true);
    expect(opportunityReadiness(r.state, "A", now)).toMatchObject({ score: 84.3, blocked: false });
  });
  it("tender security validity gives 148 days", () => expect(securityValidityDays(120, 28)).toBe(148));
  it("late submission is blocked", () => {
    const s = S(), late = new Date(Date.parse(s.opportunities[1].deadlineUtc) + 60_000);
    const r = act(s, { type: "moveStatus", opportunityId: "B", status: "Submitted" }, nadia(s), late);
    expect(r.ok).toBe(false);
    expect(r.state.audit[0]).toMatchObject({ result: "blocked", ruleIds: ["R3"] });
    expect(r.state.opportunities[1].submittedAt).toBeNull();
  });
  it("clause 2.3 is refused", () => {
    const s = S();
    expect(draftLocal(req(s, "2.3"), s.evidence, true, now).draft).toMatchObject({ text: NO_EVIDENCE, evidenceIds: [] });
  });
  it("an unknown evidence ID is rejected", () => {
    const s = S(), draft = { text: "Personal data is encrypted [E-99].", evidenceIds: ["E-99"], confidence: 0.9, gaps: [] };
    expect(checkDraft(draft, req(s, "2.4"), s.evidence, true).pass).toBe(false);
    expect(act(s, { type: "saveDraft", requirementId: req(s, "2.4").id, draft, engine: "LLM" }, nadia(s), now).ok).toBe(false);
  });
  it("a Viewer cannot approve", () => {
    const s = S(), id = answer(s, "2.4").id;
    expect(can(viewer(s), "approve")).toBe(false);
    const r = act(s, { type: "approve", answerId: id }, viewer(s), now);
    expect(r.ok).toBe(false);
    expect(answer(r.state, "2.4").status).toBe("Draft");
  });
  it("an addendum resets affected approvals and keeps both versions", () => {
    const s = S();
    expect(answer(s, "2.2").status).toBe("Approved");
    const r = act(s, { type: "applyAddendum", addendumId: "ADD-1" }, nadia(s), now);
    expect(req(r.state, "2.2")).toMatchObject({ version: 2, text: expect.stringContaining("256") });
    expect(r.state.requirements.filter((x) => x.opportunityId === "A" && x.clause === "2.2")).toHaveLength(2);
    expect(answer(r.state, "2.2")).toMatchObject({ status: "Needs re-approval", reviewer: null });
    expect(answer(r.state, "2.1").status).toBe("Approved");
    expect(daysLeft(r.state.opportunities[0].deadlineUtc, "Asia/Dhaka", now)).toBe(16);
    expect(act(r.state, { type: "applyAddendum", addendumId: "ADD-1" }, nadia(s), now).ok).toBe(false);
  });
  it("bid B can move to Submitted with a timestamp", () => {
    const s = S(), r = act(s, { type: "moveStatus", opportunityId: "B", status: "Submitted" }, nadia(s), now);
    expect(r.ok).toBe(true);
    expect(r.state.opportunities[1]).toMatchObject({ status: "Submitted", submittedAt: now.toISOString() });
  });
});

describe("seed data", () => {
  it("has the listed record counts and passes its own schema", () => {
    const s = S();
    expect([s.opportunities.length, s.documents.length, s.evidence.length, s.users.length, s.addenda.length, s.audit.length]).toEqual([3, 5, 12, 4, 1, 10]);
    expect(s.audit.every((a) => a.sample)).toBe(true);
    expect(State.safeParse(s).success).toBe(true);
  });
  it("seeds B with 6 approved, cited answers", () => {
    const s = S(), a = currentRequirements(s, "B").map((r) => answer(s, r.clause, "B"));
    expect(a).toHaveLength(6);
    expect(a.every((x) => x.status === "Approved" && x.evidenceIds.length)).toBe(true);
    expect(opportunityReadiness(s, "B", now).score).toBe(100);
  });
  it("keeps the same days left when a visitor returns 40 days later", () => {
    const later = new Date(now.getTime() + 40 * 86_400_000), s = rollForward(S(), later);
    expect(s.opportunities.map((o) => daysLeft(o.deadlineUtc, o.timeZone, later))).toEqual([12, 20, 30]);
  });
  it("cites the right evidence for every answered clause of A", () => {
    const s = S();
    const got = Object.fromEntries(currentRequirements(s, "A").map((r) => [r.clause, answer(s, r.clause).evidenceIds.join()]));
    expect(got).toEqual({ "1.1": "E-01", "1.2": "E-02", "1.3": "E-03", "1.4": "E-04", "1.5": "E-05", "2.1": "E-06", "2.2": "E-08", "2.3": "", "2.4": "E-07", "2.5": "E-09", "3.1": "E-10", "3.2": "E-10", "3.3": "E-11", "3.4": "" });
  });
});

describe("rules and edge cases", () => {
  it("flags the edge cases in the example RFP", () => {
    const x = extractLocal(exampleRfp("2030-03-10"));
    const flags = (c: string) => x.requirements.find((r) => r.clause === c)?.flags.join(" ") ?? "";
    expect(flags("2.4")).toContain("Duplicate of clause 2.1");
    expect(flags("2.5")).toContain("Addresses the software");
    expect(flags("3.1")).toContain("More than one obligation");
    expect(x.warnings.join(" ")).toMatch(/Conflicting submission dates.*More than one currency.*No page limit.*Joint venture/);
    expect(x.unclassified.join(" ")).toContain("named project manager");
  });
  it("rejects empty and non-RFP text", () => {
    expect(extractLocal("  ").error).toMatch(/no text/);
    expect(extractLocal("Dear team, lunch is at noon on 5 May 2030.").error).toMatch(/does not look like an RFP/);
    expect(extractLocal("x".repeat(204_801)).error).toMatch(/limit/);
  });
  it("treats a prohibition as Mandatory and “not required” as Optional", () => {
    expect(extractLocal("1.1 Bidders may not subcontract.\n1.2 A deposit is not required.").requirements.map((r) => r.level)).toEqual(["Mandatory", "Optional"]);
  });
  it("rejects a price in the technical offer when envelopes are separate", () => {
    const s = S(), ev = s.evidence.map((e) => (e.id === "E-07" ? { ...e, text: "Encryption costs BDT 900 a month." } : e));
    const c = checkDraft({ text: "Encryption costs BDT 900 a month [E-07].", evidenceIds: ["E-07"], confidence: 0.9, gaps: [] }, req(s, "2.4"), ev, true);
    expect(c).toMatchObject({ pass: false, ruleIds: ["R8", "R6"] });
  });
  it("rejects uncited sentences and numbers missing from the evidence", () => {
    const s = S(), d = (text: string) => checkDraft({ text, evidenceIds: ["E-07"], confidence: 0.9, gaps: [] }, req(s, "2.4"), s.evidence, true).pass;
    expect(d("Personal data is encrypted in transit and at rest [E-07].")).toBe(true);
    expect(d("Personal data is encrypted [E-07]. We also won three awards.")).toBe(false);
    expect(d("Personal data is encrypted with 4096 bit keys [E-07].")).toBe(false);
  });
  it("refuses look-alike evidence and names words the evidence does not cover", () => {
    const s = S(), d = (t: string) => draftLocal(extractLocal("1.1 " + t).requirements[0], s.evidence, false, now).draft;
    for (const t of ["The portal should offer a Spanish interface.", "The bidder must hold a valid fire safety licence.", "The bidder must submit audited bank statements."]) expect(d(t).text).toBe(NO_EVIDENCE);
    expect(d("The learning system must support Bangla and English.").gaps.join()).toContain("learning");
  });
  it("blocks approval without evidence and submission of bid A", () => {
    const s = S();
    expect(act(s, { type: "approve", answerId: answer(s, "2.3").id }, nadia(s), now).ok).toBe(false);
    expect(act(s, { type: "moveStatus", opportunityId: "A", status: "Ready" }, nadia(s), now).message).toContain("Trade licence is expired");
  });
  it("lets the reviewer assign, comment and approve, with audit entries", () => {
    let s = S(); const id = answer(s, "2.4").id;
    for (const a of [{ type: "assignOwner", answerId: id, owner: "Farhan" }, { type: "comment", answerId: id, text: "Looks right" }, { type: "approve", answerId: id }]) { const r = act(s, a, nadia(s), now); expect(r.ok).toBe(true); s = r.state; }
    expect(answer(s, "2.4")).toMatchObject({ owner: "Farhan", status: "Approved", reviewer: "Nadia" });
    expect(s.audit.filter((e) => !e.sample).map((e) => e.action)).toEqual(["Approve answer", "Add comment", "Assign owner"]);
  });
  it("limits admin changes to admins and to weights that total 100", () => {
    const s = S(), w = { eligibility: 40, capability: 15, capacity: 15, margin: 15, time: 15 };
    expect(act(s, { type: "setWeights", weights: w }, nadia(s), now).ok).toBe(false);
    expect(act(s, { type: "setWeights", weights: w }, arif(s), now).ok).toBe(true);
    expect(act(s, { type: "setWeights", weights: { ...w, time: 20 } }, arif(s), now).ok).toBe(false);
    expect(act(s, { type: "setRole", userId: "u-arif", roles: ["Viewer"] }, arif(s), now).ok).toBe(false);
  });
  it("stops drafting when the AI engine is off, and archived evidence is not used", () => {
    const s = S(), off = act(s, { type: "setAi", enabled: false }, arif(s), now).state;
    const { draft } = draftLocal(req(s, "2.4"), s.evidence, true, now);
    expect(act(off, { type: "saveDraft", requirementId: req(s, "2.4").id, draft, engine: "Local rules engine" }, nadia(s), now).ok).toBe(false);
    const arch = act(s, { type: "archiveEvidence", evidenceId: "E-07", archived: true }, arif(s), now).state;
    expect(draftLocal(req(s, "2.4"), arch.evidence, true, now).draft.text).toBe(NO_EVIDENCE);
  });
  it("failed eligibility is always No-go", () => {
    const s = S(); expect(goNoGo({ ...s.opportunities[0].goInputs, eligibilityFailed: true }, 30, s.settings.weights).verdict).toBe("No-go");
  });
  it("applies the deadline buffer steps", () => expect([5, 4, 2, 1].map((days) => readiness({ docsValid: 1, docsTotal: 1, cited: 0, approved: 0, requirements: 1, days }).buffer)).toEqual([10, 5, 5, 0]));
  it("converts time zones, including daylight saving", () => {
    expect(zonedToUtc("2030-03-22", "17:00", "Asia/Dhaka")).toBe("2030-03-22T11:00:00.000Z");
    expect(zonedToUtc("2030-01-15", "17:00", "America/New_York")).toBe("2030-01-15T22:00:00.000Z");
    expect(zonedToUtc("2030-07-15", "17:00", "America/New_York")).toBe("2030-07-15T21:00:00.000Z");
    expect(shiftIso("2030-03-22T11:00:00.000Z", 4)).toBe("2030-03-26T11:00:00.000Z");
  });
  it("escapes text in the pack", () => {
    const s = S(); s.opportunities[1].title = "<script>alert(1)</script>";
    const html = buildPack(s, "B", now);
    expect(html).not.toContain("<script>");
    for (const h of ["Compliance matrix", "Answers", "Evidence list"]) expect(html).toContain(h);
  });
});

describe("evaluation and fairness", () => {
  it("local engine meets 9 of 10 and 2 of 2 refusals", async () => {
    const s = S();
    const r = await runEval({ extract: async (t) => extractLocal(t, "eval").requirements, draft: async (q) => draftLocal(q, s.evidence, false, now).draft });
    expect(r).toMatchObject({ passed: 9, refusals: 2, met: true });
    expect(r.rows.find((x) => !x.pass)?.id).toBe("C5");
  });
  it("same evidence gives the same result for every organisation name", () => {
    const s = S(); expect(pairedTest(s.evidence, s.opportunities[0].goInputs, s.settings.weights, now).pass).toBe(true);
  });
});

describe("projections", () => {
  it("matches the revenue, cost and payback figures", () => {
    expect(YEARS.map((y) => total(revenue(y)) / 1e6)).toEqual([0.42, 5.32, 21.6, 52.8, 100]);
    expect(total(costToServe(YEARS[4])) / 1e6).toBeCloseTo(20.68);
    expect([0, 1, 2].map(paybackMonths)).toEqual([2.9, 3.8, 5.7]);
  });
});
