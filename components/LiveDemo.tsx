"use client";
import { useState } from "react";
import { withState } from "./Store";
import { Button, LinkButton, Table } from "./ui";
import { RFP_A } from "@/data/rfps";
import { extractLocal } from "@/lib/extract";
import { opportunityReadiness } from "@/lib/scoring";

export const LiveDemo = withState(function LiveDemo({ s }) {
  const [on, setOn] = useState(false);
  const r = on ? extractLocal(RFP_A, "A", "BDT").requirements : [], rd = opportunityReadiness(s, "A", new Date());
  return (
    <>
      <p>Run the local rules engine on sample RFP A, here on the slide.</p>
      <div className="flex flex-wrap gap-3"><Button onClick={() => setOn(true)}>Run extraction</Button><LinkButton kind="plain" href="/app">Open the workspace</LinkButton></div>
      {on && <><p role="status"><strong>{r.length} requirements</strong>: {r.filter((x) => x.level === "Mandatory").length} Mandatory, {r.filter((x) => x.level === "Optional").length} Optional. Readiness now: <strong>{rd.score}{rd.blocked ? ", Blocked" : ""}</strong>.</p>
        <div className="text-base"><Table label="First five requirements" head={["Clause", "Requirement", "Level"]} rows={r.slice(0, 5).map((x) => [x.clause, x.text, x.level])} /></div></>}
    </>
  );
});
