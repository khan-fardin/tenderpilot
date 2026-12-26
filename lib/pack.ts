import { fmtDateTime } from "./dates";
import { currentRequirements, opportunityReadiness, requiredDocs } from "./scoring";
import type { State } from "./types";

export const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function buildPack(s: State, oppId: string, now = new Date()): string {
  const o = s.opportunities.find((x) => x.id === oppId)!;
  const h = escapeHtml;
  const reqs = currentRequirements(s, oppId);
  const rows = reqs.map((r) => ({ r, a: s.answers.find((x) => x.requirementId === r.id) }));
  const used = new Set(rows.flatMap((x) => x.a?.evidenceIds ?? []));
  const rd = opportunityReadiness(s, oppId, now);
  const table = (head: string[], body: string[][]) => `<table><thead><tr>${head.map((x) => `<th>${x}</th>`).join("")}</tr></thead><tbody>${body.map((b) => `<tr>${b.map((x) => `<td>${h(x)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${h(o.title)} - bid pack</title>
<style>body{font:16px/1.5 system-ui,sans-serif;color:#1c2321;max-width:60rem;margin:2rem auto;padding:0 1rem}table{border-collapse:collapse;width:100%;margin:1rem 0}th,td{border:1px solid #c9cdc4;padding:.5rem;text-align:left;vertical-align:top}th{background:#eef0e9}</style></head><body>
<h1>${h(o.title)}</h1>
<p>${h(o.buyer)}<br>Deadline: ${h(fmtDateTime(o.deadlineUtc, o.timeZone))}<br>Status: ${h(o.status)}${o.submittedAt ? `, recorded ${h(fmtDateTime(o.submittedAt, o.timeZone))}` : ". Not submitted, working copy"}<br>Readiness: ${rd.score}${rd.blocked ? " (Blocked)" : ""}</p>
<p><strong>Synthetic data.</strong> TenderPilot prepares this pack. A person submits it through the buyer’s own channel.</p>
<h2>Compliance matrix</h2>${table(["Clause", "Requirement", "Level", "Answer status", "Evidence"], rows.map(({ r, a }) => [r.clause, r.text, r.level, a?.status ?? "No answer", a?.evidenceIds.join(", ") || "None"]))}
<h2>Answers</h2>${rows.map(({ r, a }) => `<h3>${h(r.clause)}</h3><p>${h(a?.text ?? "No answer yet")}</p><p><small>${a ? `${h(a.status)}. Written by: ${h(a.engine)}. Reviewer: ${h(a.reviewer ?? "none")}` : ""}</small></p>`).join("")}
<h2>Evidence list</h2>${table(["ID", "Title", "Source", "Expires"], s.evidence.filter((e) => used.has(e.id)).map((e) => [e.id, e.title, e.source, e.expiresOn ?? "No expiry"]))}
<h2>Mandatory documents</h2>${table(["Document", "Status", "Expires"], requiredDocs(s, o).map((d) => [d.name, d.status, d.expiresOn ?? "No expiry"]))}
<p><small>Created ${h(now.toISOString())}</small></p></body></html>`;
}
