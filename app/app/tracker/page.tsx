import type { Metadata } from "next";
import { PageHead } from "@/components/ui";
import { Tracker } from "@/components/work/Tracker";

export const metadata: Metadata = { title: "Submission tracker" };
export default function Page() {
  return <><PageHead title="Submission tracker"><p>Record each bid’s status and download its pack.</p></PageHead><Tracker /></>;
}
