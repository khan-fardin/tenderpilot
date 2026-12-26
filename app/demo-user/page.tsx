import type { Metadata } from "next";
import { Enter } from "@/components/Enter";
import { PageHead } from "@/components/ui";

export const metadata: Metadata = { title: "Bid manager demo" };
export default function Page() {
  return (
    <>
      <PageHead title="Bid manager demo"><p>Work as Nadia, a fictional bid manager at a 45-person software firm in Dhaka. Nadia can draft, review and approve. There is no account or password.</p></PageHead>
      <Enter userId="u-nadia" to="/app" label="Enter as bid manager" />
      <h2 className="mb-2 mt-8">What to try</h2>
      <ol className="grid list-decimal gap-1 pl-5"><li>Extract the 14 requirements of the clinic tender.</li><li>Calculate the go/no-go score.</li><li>Draft clause 2.4, then clause 2.3, which has no evidence.</li><li>Approve an answer in Review.</li><li>Replace the expired licence in Readiness.</li><li>Record the grant bid as submitted in the tracker.</li></ol>
    </>
  );
}
