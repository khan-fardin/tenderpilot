"use client";
import Link from "next/link";
import { useState } from "react";
import { withState } from "../Store";
import { Badge, Button, Field, Notice, Panel, Stack, Table } from "../ui";
import { Message, toMsg, type Msg } from "./shared";
import { can, type Action } from "@/lib/actions";
import { Role, type Weights } from "@/lib/types";

const NAMES: Record<keyof Weights, string> = { eligibility: "Eligibility", capability: "Capability match", capacity: "Team capacity", margin: "Margin", time: "Time left" };

export const Admin = withState(function Admin({ s, run, user, setUser, reset, t }) {
  const [msg, setMsg] = useState<Msg>(null), [w, setW] = useState<Weights>(s.settings.weights);
  if (!can(user, "admin")) return <Notice tone="warn" title="This page needs the Admin role"><p>You are using the demo as {user.name}.</p><div className="mt-3"><Button onClick={() => { const a = s.users.find((u) => u.roles.includes("Admin")); if (a) setUser(a.id); }}>Switch to the demo admin</Button></div></Notice>;
  const go = (a: Action) => setMsg(toMsg(run(a)));
  const sum = Object.values(w).reduce((a, b) => a + (b || 0), 0), blocked = s.audit.filter((e) => e.result === "blocked");
  return (
    <Stack>
      <Message msg={msg} />
      <Panel title="Users and roles">
        <Table label="Users and roles" head={["User", ...Role.options]} rows={s.users.map((u) => [<span key="n"><strong>{u.name}</strong><br />{u.title}</span>, ...Role.options.map((r) => <input key={r} type="checkbox" className="size-5" aria-label={`${u.name}: ${r}`} checked={u.roles.includes(r)} onChange={(e) => go({ type: "setRole", userId: u.id, roles: e.target.checked ? [...u.roles, r] : u.roles.filter((x) => x !== r) })} />)])} />
      </Panel>
      <Panel title="Go/no-go weights">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">{(Object.keys(NAMES) as (keyof Weights)[]).map((k) => <Field key={k} label={NAMES[k]}><input type="number" min={0} max={100} className="field" value={Number.isNaN(w[k]) ? "" : w[k]} onChange={(e) => setW({ ...w, [k]: e.target.value === "" ? NaN : +e.target.value })} /></Field>)}</div>
        <div className="mt-4 flex flex-wrap items-center gap-3"><Button onClick={() => go({ type: "setWeights", weights: w })}>Save weights</Button><span className={sum === 100 ? "" : "font-semibold text-stop"}>Total {sum}{sum === 100 ? "" : ". It must be 100"}</span></div>
      </Panel>
      <Panel title="AI engine" aside={<Badge tone={s.settings.aiEnabled ? "good" : "stop"}>{s.settings.aiEnabled ? "On" : "Off"}</Badge>}>
        <p>Off stops extraction and drafting for everyone in this demo. Scores and checks keep working.</p>
        <div className="mt-3"><Button kind="plain" onClick={() => go({ type: "setAi", enabled: !s.settings.aiEnabled })}>{s.settings.aiEnabled ? "Switch AI engine off" : "Switch AI engine on"}</Button></div>
      </Panel>
      <Panel title="Evidence library">
        <Table label="Evidence library" head={["ID", "Title", "Expires", "State", ""]} rows={s.evidence.map((e) => [e.id, e.title, e.expiresOn ?? "No expiry", e.archived ? <Badge key="b" tone="warn">Archived</Badge> : <Badge key="b">In use</Badge>, <Button key="x" kind="plain" aria-label={`${e.archived ? "Restore" : "Archive"} ${e.id}`} onClick={() => go({ type: "archiveEvidence", evidenceId: e.id, archived: !e.archived })}>{e.archived ? "Restore" : "Archive"}</Button>])} />
      </Panel>
      <Panel title="Failed checks">
        {blocked.length ? <Table label="Failed checks" head={["Time", "Who", "Action", "Result", "Rules"]} rows={blocked.slice(0, 20).map((e) => [new Date(e.time).toLocaleString("en-GB"), e.actor, `${e.action}, ${e.input}`, <span key="o">{e.output}{e.sample && " (Sample)"}</span>, e.ruleIds.join(", ") || "None"])} /> : <Notice tone="good">No failed checks.</Notice>}
      </Panel>
      <Panel title="Reset"><p>Puts the sample data, roles and weights back. <Link href="/audit">See changes in the audit log</Link></p><div className="mt-3"><Button kind="plain" onClick={() => { reset(); setW({ eligibility: 30, capability: 25, capacity: 15, margin: 15, time: 15 }); setMsg({ tone: "good", text: "The demo is back to its starting data." }); }}>{t("bReset")}</Button></div></Panel>
    </Stack>
  );
});
