import type { Metadata } from "next";
import { PageHead } from "@/components/ui";
import { AddendumView } from "@/components/work/AddendumView";

export const metadata: Metadata = { title: "Addendum impact" };
export default function Page() {
  return <><PageHead title="Addendum impact"><p>See what a buyer’s change does to your deadline, clauses and approvals.</p></PageHead><AddendumView /></>;
}
