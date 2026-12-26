import type { Metadata, Viewport } from "next";
import { Anek_Bangla, Hind_Siliguri } from "next/font/google";
import type { ReactNode } from "react";
import { Shell } from "@/components/Shell";
import "./globals.css";

// Both families are drawn for Bangla and Latin, so the two languages match.
const hind = Hind_Siliguri({ subsets: ["latin", "bengali"], weight: ["400", "600", "700"], variable: "--font-hind", display: "swap" });
const anek = Anek_Bangla({ subsets: ["latin", "bengali"], variable: "--font-anek", display: "swap" });

export const metadata: Metadata = {
  title: { default: "TenderPilot: find every requirement, prove every answer", template: "%s | TenderPilot" },
  description: "Proposal workspace for RFPs, grants and tenders: requirement extraction, cited drafts, readiness checks and submission tracking.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#f6f7f2" };

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en" className={`${hind.variable} ${anek.variable}`}><body><Shell>{children}</Shell></body></html>;
}
