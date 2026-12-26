import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/ai/route";
import { seedEvidence } from "@/data/seed";
import { extractLocal } from "@/lib/extract";
import { allow } from "@/lib/ratelimit";

// The model is mocked: these tests cover the harness around it, not model quality.
let ip = 0;
const reply = (o: unknown, stop_reason = "end_turn") => new Response(JSON.stringify({ stop_reason, content: [{ type: "thinking" }, { type: "text", text: JSON.stringify(o) }] }));
const post = async (body: unknown, from = `t${ip++}`) => { const r = await POST(new Request("http://x/api/ai", { method: "POST", headers: { "x-real-ip": from }, body: JSON.stringify(body) })); return { status: r.status, body: await r.json() }; };
const req = (t: string) => extractLocal(t, "A").requirements[0];
const enc = req("2.4 The system must encrypt personal data in transit and at rest.");
const ids = seedEvidence("2030-01-01").map((e) => e.id);
const draft = { task: "draft", requirement: enc, evidenceIds: ids, separateEnvelopes: true };
const good = { text: "Personal data is encrypted in transit and at rest [E-07].", evidenceIds: ["E-07"], confidence: 0.86, gaps: [] };

describe("AI route", () => {
  const f = vi.fn();
  beforeEach(() => { f.mockReset(); vi.stubGlobal("fetch", f); vi.stubEnv("ANTHROPIC_API_KEY", "test"); vi.spyOn(console, "error").mockImplementation(() => {}); });
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks(); });

  it("labels a valid model draft as LLM", async () => {
    f.mockImplementation(async () => reply(good));
    expect((await post(draft)).body).toMatchObject({ engine: "LLM", draft: { evidenceIds: ["E-07"] } });
    expect(JSON.parse(f.mock.calls[0][1].body).model).toBe("claude-haiku-5-5");
  });
  it("retries once, then falls back to the local engine when evidence is unknown", async () => {
    f.mockImplementation(async () => reply({ ...good, text: "Encrypted [E-99].", evidenceIds: ["E-99"] }));
    expect((await post(draft)).body).toMatchObject({ engine: "Local rules engine", draft: { evidenceIds: ["E-07"] } });
    expect(f).toHaveBeenCalledTimes(2);
  });
  it("rejects unknown clause numbers and falls back", async () => {
    f.mockImplementation(async () => reply({ requirements: [{ clause: "9.9", level: "Mandatory", confidence: 1 }] }));
    const r = await post({ task: "extract", text: "1.1 The bidder must sign." });
    expect(r.body.engine).toBe("Local rules engine");
    expect(r.body.requirements[0].clause).toBe("1.1");
  });
  it("sends a disagreement with rule R1 to human review", async () => {
    f.mockImplementation(async () => reply({ requirements: [{ clause: "1.1", level: "Optional", confidence: 0.99 }] }));
    const r = await post({ task: "extract", text: "1.1 The bidder must sign." });
    expect(r.body).toMatchObject({ engine: "LLM", requirements: [{ confidence: 0.6 }] });
  });
  it("does not call the model when there is no evidence", async () => {
    const r = await post({ ...draft, requirement: req("2.3 The system should offer an offline mode.") });
    expect(r.body.draft.text).toBe("No evidence found, needs a person");
    expect(f).not.toHaveBeenCalled();
  });
  it("works with no key, and rejects bad input", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    expect((await post(draft)).body.engine).toBe("Local rules engine");
    expect(f).not.toHaveBeenCalled();
    expect((await post({ task: "extract", text: "x".repeat(20_001) })).status).toBe(400);
    expect((await post({ ...draft, evidenceIds: ["E-99"] })).status).toBe(400);
  });
  it("allows 10 requests a minute per IP", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    const codes = []; for (let i = 0; i < 11; i++) codes.push((await post(draft, "same")).status);
    expect(codes.filter((c) => c === 200)).toHaveLength(10);
    expect(codes[10]).toBe(429);
    expect(allow("same", Date.now() + 61_000)).toBe(true);
  });
});
