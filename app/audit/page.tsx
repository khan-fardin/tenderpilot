import type { Metadata } from "next";
import { Notice, PageHead, Panel, Status, Table } from "@/components/ui";
import { Audit } from "@/components/work/Audit";
import results from "@/data/test-results.json";

export const metadata: Metadata = { title: "Audit" };
type Row = { name: string; command: string; result: string; detail: string };
const commands = results.commands as Row[], claims = results.claims as { id: string; result: string; detail: string }[];
export default function Page() {
  return (
    <>
      <PageHead title="Audit"><p>Every action, with its actor, engine, rules and result. Sample events are labelled.</p></PageHead>
      <Audit />
      <div id="build-tests" className="mt-5">
        <Panel title="Build tests">
          {results.generatedAt ? (
            <>
              <p className="mb-3">Recorded {results.generatedAt} against {results.target}. These are results from the build, not sample events.</p>
              <Table label="Build test commands" head={["Check", "Command", "Result", "Detail"]} rows={commands.map((c) => [c.name, <code key="c" className="text-sm">{c.command}</code>, <Status key="r">{c.result}</Status>, <div key="d" className="min-w-52">{c.detail}</div>])} />
              <h3 className="mb-2 mt-5">Feature claims</h3>
              <Table label="Feature claim results" head={["Claim", "Result", "What the test saw"]} rows={claims.map((c) => [c.id, <Status key="r">{c.result}</Status>, <div key="d" className="min-w-52">{c.detail}</div>])} />
            </>
          ) : <Notice>No build results are recorded yet.</Notice>}
        </Panel>
      </div>
    </>
  );
}
