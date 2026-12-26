import { z } from "zod";
import { seedEvidence } from "@/data/seed";
import { draftLocal } from "@/lib/draft";
import { extractLocal } from "@/lib/extract";
import { llmAvailable, llmDraft, llmExtract } from "@/lib/llm";
import { allow } from "@/lib/ratelimit";
import { REQUEST_LIMITS } from "@/lib/rules";
import { Requirement } from "@/lib/types";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

const Body = z.discriminatedUnion("task", [
  z.object({ task: z.literal("extract"), text: z.string().min(1).max(REQUEST_LIMITS.chars) }),
  z.object({ task: z.literal("draft"), requirement: Requirement.extend({ text: z.string().min(1).max(2000) }), evidenceIds: z.array(z.string().max(10)).max(50), separateEnvelopes: z.boolean() }),
]);
const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { "cache-control": "no-store" } });

export function GET() {
  return json({ llmAvailable: llmAvailable() });
}

export async function POST(req: Request) {
  const ip = req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  if (!allow(ip)) return json({ error: "Too many requests. Wait a minute and try again." }, 429);
  if (Number(req.headers.get("content-length") ?? 0) > 200_000) return json({ error: "The request is too large." }, 413);
  let raw: unknown;
  try { raw = await req.json(); } catch { return json({ error: "The request is not valid JSON." }, 400); }
  const parsed = Body.safeParse(raw);
  if (!parsed.success) return json({ error: "The request is not valid. Text can be up to 20,000 characters." }, 400);
  const body = parsed.data, now = new Date();

  if (body.task === "extract") {
    if (llmAvailable()) try { return json({ engine: "LLM", requirements: await llmExtract(body.text) }); } catch { console.error("LLM extract failed, using local engine"); }
    return json({ engine: "Local rules engine", requirements: extractLocal(body.text).requirements });
  }
  // The server only trusts evidence IDs it knows. Unknown IDs are rejected.
  const library = seedEvidence(now.toISOString().slice(0, 10));
  if (body.evidenceIds.some((id) => !library.some((e) => e.id === id))) return json({ error: "Unknown evidence ID." }, 400);
  const evidence = library.filter((e) => body.evidenceIds.includes(e.id));
  if (llmAvailable()) try {
    const { draft } = await llmDraft(body.requirement, evidence, body.separateEnvelopes, now);
    // A refusal is decided by the matcher in code, so it is not labelled as model output.
    return json({ engine: draft.evidenceIds.length ? "LLM" : "Local rules engine", draft });
  } catch { console.error("LLM draft failed, using local engine"); }
  return json({ engine: "Local rules engine", draft: draftLocal(body.requirement, evidence, body.separateEnvelopes, now).draft });
}
