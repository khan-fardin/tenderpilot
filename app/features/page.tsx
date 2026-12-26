import type { Metadata } from "next";
import Link from "next/link";
import { LinkButton, PageHead, Status } from "@/components/ui";
import { FEATURES } from "@/content/features";
import results from "@/data/test-results.json";

export const metadata: Metadata = { title: "Features" };
const claims = results.claims as { id: string; result: string; detail: string }[];
export default function Page() {
  return (
    <>
      <PageHead title="Features"><p>Eight claims you can check yourself. Each works alone in a new private window. If you already changed the demo, use Reset demo at <Link href="/data">Data</Link> to see the exact numbers.</p></PageHead>
      <ol className="grid gap-4">
        {FEATURES.map((f) => {
          const c = claims.find((x) => x.id === f.id), status = c?.result === "pass" ? "Works" : c?.result === "fail" ? "Not built" : "Not run";
          return (
            <li key={f.id} id={f.id} className="max-w-none rounded-lg border border-line bg-card p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3"><h2>{f.id}. {f.name}</h2><Status>{status}</Status></div>
              <dl className="mt-3 grid gap-x-4 gap-y-1 sm:grid-cols-[5rem_1fr]">
                <dt className="font-semibold">Where</dt><dd><Link href={f.where} className="text-leaf underline underline-offset-4">{f.where}</Link></dd>
                <dt className="font-semibold">Do</dt><dd>{f.act}</dd>
                <dt className="font-semibold">See</dt><dd>{f.see}</dd>
              </dl>
              {status !== "Not built" && <div className="mt-4"><LinkButton href={f.where}>Try it<span className="sr-only">: {f.name}</span></LinkButton></div>}
            </li>
          );
        })}
      </ol>
      <p className="mt-5 text-soft">Status comes from the recorded browser test. <Link href="/audit#build-tests">See the build tests</Link></p>
    </>
  );
}
