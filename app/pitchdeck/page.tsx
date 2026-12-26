import type { Metadata } from "next";
import { Slides } from "@/components/Slides";
import { Badge, PageHead, Table } from "@/components/ui";
import { costToServe, millions, paybackMonths, revenue, TIERS, total, YEARS } from "@/lib/finance";

export const metadata: Metadata = { title: "Pitch deck" };
const L = ({ items }: { items: string[] }) => <ul className="grid list-disc gap-2 pl-6">{items.map((i) => <li key={i}>{i}</li>)}</ul>;
const n = (x: number) => x.toLocaleString("en");
const y5 = total(revenue(YEARS[4])), c5 = total(costToServe(YEARS[4]));
const slides = [
  { title: "Good bids fail on paperwork", body: <><p>One expired licence, missed clause or late file can disqualify a bid.</p><p>At 6 bids a month and 40 staff hours a bid, a small team spends 240 hours a month.</p><p><Badge>Assumption</Badge> 6 bids, 40 hours, and 1 bid in 5 with a compliance gap. Pilots will test these.</p></> },
  { title: "Find every requirement. Prove every answer. Submit on time.", body: <><p>TenderPilot turns an RFP into a checklist, drafts from the firm’s own evidence and blocks a bid that is not ready.</p><p><Badge>Target</Badge> Preparation from 40 to 16 hours a bid. Mandatory gaps at submission from 1 in 5 bids to 1 in 50.</p></> },
  { title: "The product works today, on sample data", body: <L items={["Requirement extraction from pasted or uploaded text", "Go/no-go and readiness scores with reasons", "Drafts with evidence IDs, or a clear refusal", "Addendum impact, team review and approval", "Submission tracker, downloadable pack and audit log"]} /> },
  { title: "Why AI, and where it stops", body: <><p>Requirements are scattered through free text with inconsistent wording. AI finds and classifies them, then drafts from evidence.</p><p>Fixed code does the dates, arithmetic and pass or fail gates. People make commitments.</p></> },
  { title: "First customer: the small bidding firm", body: <><p>Software firms in Dhaka with a bid team of two to five people, answering government tenders and donor calls.</p><p>Next: mid-size firms with several bid teams, then enterprises that bid in more than one country.</p></> },
  { title: "Yearly subscriptions in three sizes", body: <>
    <Table label="Business model" head={["Per customer", ...TIERS.map((t) => t.name)]} rows={[
      ["Yearly price (Assumption)", ...TIERS.map((t) => `$${n(t.price)}`)], ["Yearly cost to serve (Assumption)", ...TIERS.map((t) => `$${n(t.cost)}`)], ["Acquisition cost (Assumption)", ...TIERS.map((t) => `$${n(t.cac)}`)], ["Gross margin payback (Projection)", ...TIERS.map((_, i) => `${paybackMonths(i)} months`)],
    ]} />
    <p className="text-base">Small-firm cost: AI $180, hosting $60, support $300. Dhaka price: BDT 30,000 a month, about US$250 at 120 BDT per USD. All are assumptions.</p></> },
  { title: "Five-year projection", body: <>
    <div className="text-base"><Table label="Five-year projection" head={["Year", "Small (Assumption)", "Mid-size (Assumption)", "Enterprise (Assumption)", "Revenue (Projection)"]} rows={YEARS.map((y, i) => [i + 1, ...y.map(n), <span key="r" className="whitespace-nowrap">{revenue(y).map(millions).join(" + ")} = <strong>{millions(total(revenue(y)))}</strong></span>])} /></div>
    <p className="text-base"><Badge>Projection</Badge> Year 5 cost to serve is {costToServe(YEARS[4]).map(millions).join(" + ")} = {millions(c5)}, a {((100 * (y5 - c5)) / y5).toFixed(1)}% gross margin.</p>
    <p className="text-base"><Badge>Projection</Badge> Sensitivity: half the Year 5 customers gives {millions(y5 / 2)}.</p></> },
  { title: "Dhaka first, then country by country", body: <>
    <div className="text-base"><Table label="Expansion" head={["Stage", "What changes", "Status"]} rows={[
      ["Local, Dhaka", "Software firms, BDT, English and Bangla labels, low-bandwidth pages, assisted setup", "Labels and BDT built. Setup service planned"], ["National", "Every division, more sectors, local payment methods, full Bangla, procurement and data rules reviewed by local counsel", "Planned"],
      ["United States", "English, USD, FAR profile, US region", "Planned"], ["Germany", "German, EUR, EU procurement and GDPR, EU region", "Planned"], ["India", "English and Hindi, INR, GFR and DPDP Act, India region", "Planned"],
    ]} /></div><p className="text-base"><Badge tone="warn">Planned</Badge> Shared base: country rule packs, currency and date settings, regional databases, and no cross-region movement by default.</p></> },
  { title: "Launch: 100 customers in 12 weeks", body: <><L items={["20 from direct outreach to Dhaka software firms", "30 from trade association workshops", "25 from bid consultant partners", "15 from free compliance checks", "10 from referrals"]} /><p><Badge>Target</Badge> After direct sales in Dhaka come associations and consultants, then enterprise sales and regional partners.</p></> },
  { title: "Risks and next step", body: <>
    <div className="text-base"><Table label="Risks" head={["Risk", "Response"]} rows={[["Slow sales", "Sell a 14-day pilot on one live bid, through associations and consultants"], ["Extraction errors", "Show unclassified lines, test on labelled cases, keep a person in charge"], ["Rule changes", "Versioned country rule packs, with the buyer’s document always first"], ["General AI tools", "Compete on evidence, checks and audit history, not on writing"]]} /></div>
    <p>Advantage to build: an approved evidence library, country rule packs, and win/loss learning that customers permit.</p><p><strong>Next step:</strong> run the first pilots in Dhaka and replace these assumptions with measured results.</p></> },
];
export default function Page() {
  return <><PageHead title="Pitch deck"><p>10 slides. There are no customers or revenue yet: figures are projections and inputs are assumptions.</p></PageHead><Slides label="TenderPilot pitch deck" slides={slides} /></>;
}
