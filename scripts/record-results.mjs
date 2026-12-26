// Runs every check and writes the real results to data/test-results.json.
// Usage: node scripts/record-results.mjs [live URL]. Without a URL it tests a local production build.
import { exec, spawn } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
const live = process.argv[2], base = live ?? "http://localhost:3100";
const strip = (s) => s.replace(/\x1b\[[0-9;]*m/g, "");
const run = (cmd) => new Promise((res) => exec(cmd, { maxBuffer: 1e8 }, (e, out, err) => res({ ok: !e, out: strip(out + err) })));
const row = (name, command, r, detail) => ({ name, command, result: r.ok ? "pass" : "fail", detail });
const jsonFile = path.join(mkdtempSync(path.join(tmpdir(), "tp-")), "claims.json");

const [types, unit, build] = await Promise.all([run("npx tsc --noEmit"), run("npx vitest run"), run("npx next build")]);
let server;
if (!live && build.ok) {
  server = spawn("node", ["node_modules/next/dist/bin/next", "start", "-p", "3100"], { stdio: "ignore" });
  for (let i = 0; i < 40; i++) { try { await fetch(base); break; } catch { await new Promise((r) => setTimeout(r, 250)); } }
}
const [routes, browser] = await Promise.all([run(`node scripts/check-routes.mjs ${base}`), run(`node scripts/check-browser.mjs ${base} --json ${jsonFile}`)]);
server?.kill();
let claims = [];
try { claims = JSON.parse(readFileSync(jsonFile, "utf8")); } catch { /* browser run did not finish */ }
const isF = (c) => /^F\d$/.test(c.id), others = claims.filter((c) => !isF(c));
const commands = [
  row("Type check", "npx tsc --noEmit", types, types.ok ? "No type errors" : types.out.slice(0, 200)),
  row("Unit tests", "npx vitest run", unit, /Tests\s+(.*)/.exec(unit.out)?.[1]?.trim() ?? "No summary found"),
  row("Production build", "npx next build", build, build.ok ? "Build finished" : build.out.slice(-200)),
  row("Route checks, no cookies", "node scripts/check-routes.mjs", routes, routes.out.trim().split("\n").pop()),
  row("Browser test, F1 to F8", "node scripts/check-browser.mjs", { ok: claims.filter(isF).length === 8 && claims.filter(isF).every((c) => c.result === "pass") }, claims.length ? `${claims.filter((c) => isF(c) && c.result === "pass").length} of 8 claims passed in Chromium` : "Browser test not run"),
  ...others.map((c) => ({ name: c.id, command: "node scripts/check-browser.mjs", result: c.result, detail: c.detail })),
  live ? row("Live link", `Routes and browser on ${live}`, { ok: routes.ok && browser.ok }, "Tested on the public link") : { name: "Live link", command: "Deployment", result: "not run", detail: "These results come from a local production build, not a public link" },
];
writeFileSync("data/test-results.json", JSON.stringify({ generatedAt: new Date().toISOString().slice(0, 16).replace("T", " ") + " UTC", target: live ?? "a local production build", commands, claims: claims.filter(isF) }, null, 2) + "\n");
for (const c of [...commands, ...claims.filter(isF).map((c) => ({ ...c, name: c.id }))]) console.log(`${c.result.toUpperCase()} ${c.name}: ${c.detail}`);
