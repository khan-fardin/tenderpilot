import type { Metadata } from "next";
import { Notice, PageHead, Panel, Stack, Table } from "@/components/ui";
import { RULES } from "@/lib/rules";

export const metadata: Metadata = { title: "Architecture" };
const Box = ({ title, text, strong }: { title: string; text: string; strong?: boolean }) => <div className={`rounded-md border p-3 ${strong ? "border-leaf bg-leaf-pale" : "border-line bg-white"}`}><strong>{title}</strong><p className="text-sm">{text}</p></div>;
const Down = ({ children }: { children: string }) => <p className="max-w-none py-1.5 text-center text-sm text-soft"><span aria-hidden="true">↓ </span>{children}</p>;
export default function Page() {
  return (
    <>
      <PageHead title="Architecture"><p>AI reads and drafts. Fixed code checks. People commit.</p></PageHead>
      <Stack>
        <Panel title="How the parts connect">
          <div className="max-w-3xl">
            <Box title="Browser workspace" text="Pages, sample data and saved changes. The local rules engine runs here." />
            <Down>RFP text or one requirement</Down>
            <div className="grid gap-3 sm:grid-cols-2"><Box title="Local rules engine" text="The default. No key, no network, same answer every time." strong /><Box title="LLM engine through /api/ai" text="Optional. Needs a server key and the user’s choice." /></div>
            <Down>structured output</Down>
            <Box title="Checker and Zod validation" text="Known clauses, known evidence IDs, citations, numbers, word limit, price rule." strong />
            <Down>passed output only</Down>
            <div className="grid gap-3 sm:grid-cols-2"><Box title="Shared action functions" text="Permission check, rules, dates and scores. Every action is logged." strong /><Box title="Human reviewer" text="Approves answers, go/no-go, commitments and submission." /></div>
            <Down>approved content</Down>
            <Box title="Pack and audit log" text="A person submits through the buyer’s own channel." />
          </div>
        </Panel>
        <Panel title="Agents"><Table label="Agents" head={["Agent", "Input", "Tools", "Output", "Cannot"]} rows={[
          ["A. Extractor", "RFP text, up to 200 clauses", "Read text, read rules", "Requirements", "Edit evidence"], ["B. Matcher", "One requirement", "Search this organisation’s evidence", "Up to 3 evidence IDs with scores", "Write anything"],
          ["C. Drafter", "Requirement and matched evidence", "None", "Text up to 120 words, evidence IDs, confidence, gaps", "Approve or submit"], ["D. Checker", "Draft, requirement and rules", "Read rules", "Pass, failures, rule IDs", "Rewrite the draft"],
        ]} /></Panel>
        <Panel title="When something fails"><ol className="grid list-decimal gap-1 pl-5"><li>The LLM engine has 20 seconds to answer.</li><li>If the call or a check fails, it is tried once more.</li><li>If it fails again, the local rules engine answers and the label says so.</li><li>If the local engine has no evidence, the clause goes to a person.</li><li>Any confidence below 0.70 goes to human review.</li></ol></Panel>
        <Panel title="Rules"><Table label="Rules" head={["ID", "Rule", "Meaning", "Blocks"]} rows={RULES.map((r) => [<strong key="i">{r.id}</strong>, r.title, <div key="t" className="min-w-64">{r.text}</div>, r.blocks ? "Yes" : "No"])} /></Panel>
        <Panel title="Decisions and trade-offs"><Table label="Decisions" head={["Decision", "Why", "Cost"]} rows={[
          ["Local engine by default", "Works with no key, and text stays on the device", "Misses unusual wording"], ["Store changes in the browser", "No login and no server data to protect", "No sharing between devices"],
          ["Keyword retrieval, not embeddings", "Every match can be explained", "Misses synonyms"], ["Scores in code", "Same input gives the same score", "Weights need tuning by a person"],
          ["Static pages with inline scripts allowed", "Fast on slow connections", "Weaker script policy than one with nonces"], ["Rate limit in memory", "No extra service", "Each server instance counts separately"],
        ]} /></Panel>
        <Panel title="Responsible AI"><ul className="grid list-disc gap-1 pl-5"><li>Every score shows its rule and inputs.</li><li>No person is scored. Nationality, religion and gender are not inputs.</li><li>A paired test at Audit checks that organisation names do not change the result.</li></ul><div className="mt-4"><Notice tone="warn" title="Known limits">No scanned PDFs, no legal advice, no official portal connection, possible missed obligations in unusual wording, and a partial Bangla interface.</Notice></div></Panel>
      </Stack>
    </>
  );
}
