import type { Metadata } from "next";
import { Badge, Notice, PageHead, Panel, Stack, Table } from "@/components/ui";
import { DataTools } from "@/components/work/DataTools";

export const metadata: Metadata = { title: "Data" };
const SCHEMA = [
  ["Organisation", "id, name, country, currency"], ["Opportunity", "id, title, buyer, country, deadlineUtc, timeZone, currency, status"], ["Requirement", "id, opportunityId, clause, text, level, category, version, confidence"],
  ["Evidence", "id, title, text, source, owner, expiresOn"], ["Answer", "id, requirementId, text, evidenceIds, engine, status, owner, reviewer"], ["Comment", "id, answerId, author, text, time"],
  ["Document", "id, name, mandatory, status, expiresOn"], ["Addendum", "id, opportunityId, changes"], ["AuditEvent", "id, time, actor, role, action, input, output, ruleIds, engine"],
];
const LINEAGE = ["RFP clause", "Requirement", "Evidence", "Draft", "Approval", "Pack"];
export default function Page() {
  return (
    <>
      <PageHead title="Data"><p>What TenderPilot holds, where it sits and how to remove it.</p></PageHead>
      <Stack>
        <Notice title="Where your text goes">The demo keeps workspace changes in this browser. Text goes to our server, and from there to the model provider, only when you choose the LLM engine. That choice is off at the start and appears only if the server has a key.</Notice>
        <DataTools />
        <Panel title="Lineage"><p className="mb-3">Each pack entry can be traced back to a clause and a record.</p><ol className="flex flex-wrap items-center gap-2">{LINEAGE.map((l, i) => <li key={l} className="flex items-center gap-2">{i > 0 && <span aria-hidden="true">→</span>}<span className="rounded-md border border-line bg-white px-3 py-1.5 font-semibold">{l}</span></li>)}</ol></Panel>
        <Panel title="Key fields"><Table label="Schema" head={["Record", "Key fields"]} rows={SCHEMA.map(([a, b]) => [<strong key="a">{a}</strong>, b])} /></Panel>
        <Panel title="Sources"><p>All data is synthetic: 3 opportunities, 5 documents, 12 evidence records, 4 users, 1 addendum and 10 sample audit events. Dates are set relative to today. Times are stored in UTC and shown in the buyer’s time zone.</p></Panel>
        <Panel title="Retention and location"><Table label="Retention and location" head={["Topic", "This demo", "Production policy (Planned)"]} rows={[
          ["Location", "This browser", "The customer chooses a region"], ["Retention", "Until you delete it or clear the browser", "24 months by default"], ["Deletion", "At once, with Delete my data", "Within 30 days of a request"],
          ["AI processing", "Off until you choose the LLM", "Consent before any AI processing"], ["Model training", "TenderPilot trains no models", "No customer data used for model training"],
        ]} /><p className="mt-3"><Badge tone="warn">Planned</Badge> items are not built.</p></Panel>
      </Stack>
    </>
  );
}
