import type { Metadata } from "next";
import { PageHead } from "@/components/ui";
import { Score } from "@/components/work/Score";

export const metadata: Metadata = { title: "Go/no-go score" };
export default function Page() {
  return <><PageHead title="Go/no-go score"><p>Five factors, 100 points. Fixed code does the arithmetic and a person decides.</p></PageHead><Score /></>;
}
