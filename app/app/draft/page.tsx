import type { Metadata } from "next";
import { PageHead } from "@/components/ui";
import { DraftView } from "@/components/work/Draft";

export const metadata: Metadata = { title: "Draft answers" };
export default function Page() {
  return <><PageHead title="Draft answers"><p>Answers are built from your evidence library, with a citation on every sentence.</p></PageHead><DraftView /></>;
}
