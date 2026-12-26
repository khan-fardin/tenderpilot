import type { Metadata } from "next";
import { PageHead } from "@/components/ui";
import { Readiness } from "@/components/work/Readiness";

export const metadata: Metadata = { title: "Readiness gate" };
export default function Page() {
  return <><PageHead title="Readiness gate"><p>How close a bid is to submission, and what blocks it.</p></PageHead><Readiness /></>;
}
