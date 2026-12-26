import type { Metadata } from "next";
import { DashTitle } from "@/components/DashTitle";
import { Dashboard } from "@/components/work/Dashboard";

export const metadata: Metadata = { title: "Dashboard" };
export default function Page() {
  return <><DashTitle /><Dashboard /></>;
}
