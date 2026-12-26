import type { Metadata } from "next";
import { LiveDemo } from "@/components/LiveDemo";
import { Slides } from "@/components/Slides";
import { PageHead, Table } from "@/components/ui";

export const metadata: Metadata = { title: "Presentation" };
const L = ({ items }: { items: string[] }) => <ul className="grid list-disc gap-2 pl-6">{items.map((i) => <li key={i}>{i}</li>)}</ul>;
const slides = [
  { title: "One missed clause can lose the bid", body: <><p>An expired licence, a missed clause or a late file can disqualify a bid, whatever its quality.</p><L items={["6 bids a month, 40 staff hours each: 240 hours a month", "1 bid in 5 has a compliance gap"]} /><p className="text-base text-soft">Planning assumptions, to be validated in pilots.</p></> },
  { title: "Nadia runs bids with two colleagues", body: <><p>Nadia is a fictional bid manager at a 45-person software firm in Dhaka, answering government tenders and donor calls.</p><p>The team uses Word, Excel, email and WhatsApp. Requirements, evidence and approvals sit in different places.</p></> },
  { title: "From notice to submission", body: <L items={["Extract every requirement, with its clause number", "Decide go or no-go", "Draft answers from evidence, then review and approve", "Check readiness and apply addenda", "Download the pack, submit in person or by portal, record the status"]} /> },
  { title: "Live demo", body: <LiveDemo /> },
  { title: "The AI has narrow jobs", body: <><L items={["AI finds clauses and drafts from evidence", "Code handles dates, scores, currency and deadline checks", "A person approves answers, commitments and submission", "RFP text is treated as data, never as commands"]} /><p>With no evidence, it answers: “No evidence found, needs a person”.</p></> },
  { title: "Every claim can be checked", body: <><Table label="Evidence for claims" head={["Question", "Where to look"]} rows={[["Do the features work?", "/features, each with a Try it button"], ["Does the AI behave?", "/audit, 10 labelled cases run live"], ["Is it fair to small firms?", "/audit, paired name test"], ["Did the build pass?", "/audit, Build tests"]]} /><p>There are no customers or pilot results yet.</p></> },
  { title: "Rollout starts in Dhaka", body: <><L items={["14-day pilots on one live bid each", "Trade associations and bid consultants next", "Then all of Bangladesh, followed by India, Germany and the United States"]} /><p>Target: preparation from 40 to 16 hours a bid, and gaps at submission from 1 in 5 bids to 1 in 50.</p></> },
  { title: "What it does not do", body: <L items={["Read scanned PDFs", "Give legal advice", "Connect to an official portal", "Catch every obligation in unusual wording", "Offer a full Bangla interface", "Provide real sign-in: demo roles are not authentication"]} /> },
];
export default function Page() {
  return <><PageHead title="Presentation"><p>8 slides. Use the buttons or the arrow keys.</p></PageHead><Slides label="TenderPilot presentation" slides={slides} /></>;
}
