import type { Metadata } from "next";
import { PageHead } from "@/components/ui";
import { Extract } from "@/components/work/Extract";

export const metadata: Metadata = { title: "Extract requirements" };
export default function Page() {
  return <><PageHead title="Extract requirements"><p>Turn an RFP into a list of clauses, each marked Mandatory or Optional.</p></PageHead><Extract /></>;
}
