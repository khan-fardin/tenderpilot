import type { Metadata } from "next";
import { PageHead } from "@/components/ui";
import { Admin } from "@/components/work/Admin";

export const metadata: Metadata = { title: "Admin" };
export default function Page() {
  return <><PageHead title="Admin"><p>Roles, score weights, the AI switch and the evidence library.</p></PageHead><Admin /></>;
}
