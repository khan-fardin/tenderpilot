import Link from "next/link";
import { TryButtons } from "@/components/Enter";

const STEPS = [
  ["Read", "Paste an RFP. TenderPilot lists each clause and marks it Mandatory or Optional."],
  ["Decide", "Score the bid on eligibility, fit, capacity, margin and time, with a reason for each."],
  ["Draft", "Answers come from your evidence library. Clauses without evidence go to a person."],
  ["Approve", "Give each answer an owner, comment on it and approve it. Every step is logged."],
  ["Submit", "An expired document or a missed deadline stops the bid before it goes out."],
];
export default function Page() {
  return (
    <>
      <section className="mx-auto grid max-w-[76rem] items-center gap-10 px-4 py-12 lg:grid-cols-[1.05fr_1fr] lg:py-20">
        <div>
          <h1 className="!text-[clamp(2.25rem,1.4rem+3.6vw,4rem)] !leading-[1.05]">Find every requirement. Prove every answer. Submit on time.</h1>
          <p className="mt-5 text-lg text-soft">TenderPilot helps small bid teams answer RFPs, grants and tenders. It starts in Dhaka and is built for buyers anywhere.</p>
          <div className="mt-7"><TryButtons /></div>
          <p className="mt-4">No account needed. <Link href="/features">Check all eight features</Link></p>
        </div>
        <figure>
          <div className="rounded-lg border border-line bg-white p-4"><p className="text-sm font-semibold text-soft">Clause 2.4, Mandatory</p><p className="mt-1">The system <mark className="rounded bg-amber-pale px-1">must</mark> encrypt personal data in transit and at rest.</p></div>
          <div aria-hidden="true" className="ml-8 h-6 w-0.5 bg-leaf" />
          <div className="rounded-lg border border-line bg-white p-4"><p className="text-sm font-semibold text-soft">Evidence E-07, Security design note</p><p className="mt-1">Personal data is encrypted in transit and at rest.</p></div>
          <div aria-hidden="true" className="ml-8 h-6 w-0.5 bg-leaf" />
          <div className="rounded-lg bg-leaf-deep p-4 text-white"><p className="text-sm font-semibold">Draft answer, waiting for a reviewer</p><p className="mt-1 text-lg">Personal data is encrypted in transit and at rest <strong className="whitespace-nowrap rounded bg-white px-1.5 text-leaf-deep">E-07</strong></p></div>
          <figcaption className="mt-3 text-sm text-soft">One answer from the sample clinic tender, traced from clause to evidence to draft.</figcaption>
        </figure>
      </section>
      <section className="border-y border-line bg-card">
        <div className="mx-auto max-w-[76rem] px-4 py-12">
          <h2 className="!text-3xl">How a bid moves through TenderPilot</h2>
          <ol className="mt-6 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-5">{STEPS.map(([t, d], i) => <li key={t} className="border-t-2 border-leaf pt-3"><h3>{i + 1}. {t}</h3><p className="mt-1 text-soft">{d}</p></li>)}</ol>
        </div>
      </section>
      <section className="mx-auto grid max-w-[76rem] gap-10 px-4 py-12 lg:grid-cols-2">
        <div>
          <h2 className="!text-3xl">Why it matters</h2>
          <p className="mt-3">One expired licence, missed clause or late file can disqualify a bid, whatever its quality.</p>
          <p className="mt-3">We assume a team like Nadia’s prepares 6 bids a month at 40 staff hours each, or 240 hours a month, and that 1 bid in 5 has a compliance gap. Pilots will test these assumptions.</p>
        </div>
        <div>
          <h2 className="!text-3xl">Targets</h2>
          <p className="mt-3 text-soft">These are goals for pilots, not achieved results.</p>
          <dl className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="rounded-lg border border-line bg-card p-4"><dt>Target: staff hours a bid</dt><dd className="mt-1 font-head text-3xl font-bold">40 → 16</dd></div>
            <div className="rounded-lg border border-line bg-card p-4"><dt>Target: bids with a mandatory gap</dt><dd className="mt-1 font-head text-3xl font-bold">1 in 5 → 1 in 50</dd></div>
          </dl>
        </div>
      </section>
      <section className="border-t border-line bg-card">
        <div className="mx-auto max-w-[76rem] px-4 py-12"><h2 className="!text-3xl">People stay in charge</h2><p className="mt-3">AI finds clauses and drafts from evidence. Fixed code handles dates, scores and deadline checks. A person approves every answer and submits every bid. <Link href="/architecture">See how it is built</Link>, or read the <Link href="/security">security limits</Link>.</p><div className="mt-6"><TryButtons /></div></div>
      </section>
    </>
  );
}
