import type { Metadata } from "next";
import { Notice, PageHead, Panel, Stack, Table } from "@/components/ui";
import { PERMISSIONS } from "@/lib/actions";
import { Role } from "@/lib/types";

export const metadata: Metadata = { title: "Security" };
const PERMS = [["read", "Read bids and audit"], ["draft", "Extract, draft and edit"], ["comment", "Comment"], ["assign", "Assign owners"], ["approve", "Approve and record submission"], ["admin", "Manage users and settings"]] as const;
export default function Page() {
  return (
    <>
      <PageHead title="Security"><p>What protects this demo, and what it does not protect against.</p></PageHead>
      <Stack>
        <Notice tone="warn" title="Honest limits"><ul className="list-disc pl-5"><li>Demo roles are not real authentication. Anyone can switch role.</li><li>Browser data can be changed by the person using that browser.</li><li>The request limit is held per server instance, so it is not a full defence against abuse.</li><li>Production needs SSO, MFA, server-side tenant isolation and independent security testing. None of these exist yet.</li></ul></Notice>
        <Panel title="Permissions"><Table label="Permissions" head={["Permission", ...Role.options]} rows={PERMS.map(([p, l]) => [l, ...Role.options.map((r) => (PERMISSIONS[r].includes(p) ? "✓ Yes" : "No"))])} /><p className="mt-3">The demo bid manager holds Writer and Reviewer. Permissions are checked in the shared action functions as well as in the interface.</p></Panel>
        <Panel title="Controls"><ul className="grid list-disc gap-1 pl-5"><li>Zod validates actions, stored data, API requests and AI output.</li><li>Displayed text is escaped, and so is every value in the downloaded pack.</li><li>Uploads accept only .txt files up to 200 KB.</li><li>The AI route allows 10 requests a minute per IP address and 20,000 input characters.</li><li>Security headers include a content security policy, no framing and no content sniffing.</li><li>Secrets stay in server environment variables.</li><li>The full RFP text is never written to a log.</li></ul></Panel>
        <Panel title="Threats"><Table label="Threats" head={["Threat", "Response in this demo", "Still needed for production"]} rows={[
          ["An RFP contains instructions for the AI", "RFP text is handled as data. Clauses that address the software are flagged for a person", "Adversarial testing with real tenders"],
          ["The AI invents a claim", "Unknown evidence IDs, uncited sentences and unsupported numbers are rejected", "Larger evaluation set"],
          ["Someone approves without permission", "The action is blocked and logged", "Real sign-in and server-side checks"],
          ["One customer sees another’s evidence", "One organisation per browser", "Server-side tenant isolation"],
          ["A late bid is backdated", "The time comes from the clock and there is no date field", "Trusted server time"],
          ["A harmful script in RFP text", "Text is escaped and limited by the content policy", "Nonce-based script policy"],
        ]} /></Panel>
      </Stack>
    </>
  );
}
