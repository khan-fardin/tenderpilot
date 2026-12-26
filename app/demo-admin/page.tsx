import type { Metadata } from "next";
import { Enter } from "@/components/Enter";
import { PageHead } from "@/components/ui";

export const metadata: Metadata = { title: "Admin demo" };
export default function Page() {
  return (
    <>
      <PageHead title="Admin demo"><p>Work as Arif, the fictional administrator. Arif manages users and settings but cannot approve answers. There is no account or password.</p></PageHead>
      <Enter userId="u-arif" to="/admin" label="Enter as admin" />
      <h2 className="mb-2 mt-8">What to try</h2>
      <ol className="grid list-decimal gap-1 pl-5"><li>Change a go/no-go weight and keep the total at 100.</li><li>Give a user another role.</li><li>Switch the AI engine off, then on.</li><li>Open the audit log and find each change.</li></ol>
    </>
  );
}
