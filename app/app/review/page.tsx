import type { Metadata } from "next";
import { PageHead } from "@/components/ui";
import { Review } from "@/components/work/Review";

export const metadata: Metadata = { title: "Review and approve" };
export default function Page() {
  return <><PageHead title="Review and approve"><p>Give each answer an owner, discuss it, then approve it.</p></PageHead><Review /></>;
}
