"use client";
import { useState } from "react";
import { withState } from "../Store";
import { Button, Panel } from "../ui";
import { Message, type Msg } from "./shared";

export const DataTools = withState(function DataTools({ s, reset, wipe, t }) {
  const [msg, setMsg] = useState<Msg>(null);
  function save() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(s, null, 2)], { type: "application/json" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: "tenderpilot-data.json" });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000);
    setMsg({ tone: "good", text: "Exported tenderpilot-data.json." });
  }
  return (
    <Panel title="Your data in this browser">
      <p>{s.opportunities.length} bids, {s.answers.length} answers, {s.comments.length} comments and {s.audit.length} audit events.</p>
      <div className="my-4 flex flex-wrap gap-3">
        <Button onClick={save}>Export my data</Button>
        <Button kind="plain" onClick={() => { wipe(); setMsg({ tone: "good", text: "Deleted. This browser holds no TenderPilot data. The page shows fresh sample data." }); }}>Delete my data</Button>
        <Button kind="plain" onClick={() => { reset(); setMsg({ tone: "good", text: "The demo is back to its starting data." }); }}>{t("bReset")}</Button>
      </div>
      <Message msg={msg} />
    </Panel>
  );
});
