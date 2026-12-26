// Usage: node scripts/check-browser.mjs [base URL] [--json file]. Needs Playwright with Chromium installed.
import { createRequire } from "node:module";
import { execSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { BASE, ROUTES } from "./routes.mjs";
let pw;
try { pw = createRequire(import.meta.url)("playwright"); } catch { pw = createRequire(execSync("npm root -g").toString().trim() + "/")("playwright"); }
const browser = await pw.chromium.launch();
const consoleErrors = [], out = [], queue = [];

/** Each claim runs in its own fresh context: no storage, no cookies, no earlier step. */
const check = (id, fn, opts) => queue.push({ id, fn, opts });
async function runOne({ id, fn, opts = {} }, slot) {
  const ctx = await browser.newContext({ acceptDownloads: true, ...opts }), page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  page.on("console", (m) => m.type() === "error" && consoleErrors.push(`${id}: ${m.text()}`));
  page.on("pageerror", (e) => consoleErrors.push(`${id}: ${e.message}`));
  try { out[slot] = ({ id, result: "pass", detail: await fn(page) }); }
  catch (e) { out[slot] = ({ id, result: "fail", detail: e.message.split("\n")[0].slice(0, 300) }); }
  await ctx.close();
}
const go = (p, path) => p.goto(BASE + path, { waitUntil: "networkidle" });
const click = (p, name) => p.getByRole("button", { name, exact: true }).click();
/** A select found by the text its label starts with. */
const select = (p, label) => p.locator("label", { hasText: new RegExp("^" + label) }).locator("select");
const main = (p) => p.locator("#main").innerText();
const need = (ok, what) => { if (!ok) throw new Error("Expected " + what); };
const has = (text, ...xs) => { for (const x of xs) need(text.includes(x), `“${x}”`); };

check("F1", async (p) => {
  await go(p, "/app/extract"); await p.getByLabel("RFP to read").selectOption("A"); await click(p, "Extract");
  await p.getByRole("heading", { name: "14 requirements" }).waitFor();
  const rows = await p.getByRole("region", { name: "Requirements" }).locator("tbody tr").allInnerTexts();
  need(rows.length === 14 && rows.every((r) => /^\d\.\d/.test(r)), "14 rows with clause numbers");
  has(await main(p), "12 Mandatory", "2 Optional"); return "14 requirements, 12 Mandatory, 2 Optional, each with a clause number";
});
check("F2", async (p) => {
  await go(p, "/app/extract"); await click(p, "Use example text"); await click(p, "Extract");
  await p.getByRole("region", { name: "Requirements" }).waitFor();
  const n = await p.getByRole("region", { name: "Requirements" }).locator("tbody tr").count(); has(await main(p), "Conflicting submission dates", "Addresses the software");
  await p.locator("input[type=file]").setInputFiles({ name: "rfp.txt", mimeType: "text/plain", buffer: Buffer.from("7.1 The vendor must send weekly reports.\n7.2 The vendor may visit the site.") });
  await p.getByText("Loaded rfp.txt").waitFor(); await click(p, "Extract"); await p.getByRole("heading", { name: "2 requirements" }).waitFor();
  await p.locator("input[type=file]").setInputFiles({ name: "rfp.pdf", mimeType: "application/pdf", buffer: Buffer.from("x") }); await p.getByText("Only .txt files work here").waitFor();
  return `Example text gave ${n} requirements, an uploaded .txt gave 2, and a .pdf was refused`;
});
check("F3", async (p) => {
  await go(p, "/app/score"); await click(p, "Calculate"); await p.getByRole("heading", { name: "Result" }).waitFor();
  has(await main(p), "86", "Go", "30 of 30", "20 of 25", "9 of 15", "12 of 15", "15 of 15", "81.6", "148 days"); return "86, Go, with sub-scores 30, 20, 9, 12 and 15";
});
check("F4", async (p) => {
  await go(p, "/app/draft"); const clause = select(p, "Clause");
  const val = (c) => clause.locator("option", { hasText: new RegExp("^" + c.replace(".", "\\.")) }).getAttribute("value");
  await clause.selectOption(await val("2.4")); await click(p, "Draft"); await p.getByRole("heading", { name: "Answer to clause 2.4" }).waitFor();
  const text = await main(p); has(text, "[E-07]"); const w = +/(\d+) words/.exec(text)[1]; need(w < 120, "under 120 words");
  await clause.selectOption(await val("2.3")); await click(p, "Draft"); await p.getByText("No evidence found, needs a person").first().waitFor();
  return `Clause 2.4 gave ${w} words citing E-07. Clause 2.3 gave “No evidence found, needs a person”`;
});
check("F5", async (p) => {
  await go(p, "/app/readiness"); has(await main(p), "49", "Blocked", "76.3"); await click(p, "Replace expired licence"); await p.getByText("84.3", { exact: true }).waitFor();
  has(await main(p), "49 Blocked"); return "49 Blocked changed to 84.3";
});
check("F6", async (p) => {
  await go(p, "/app/addendum"); await click(p, "Apply Addendum 1"); await p.getByRole("heading", { name: "Affected clauses" }).waitFor();
  has(await main(p), "Old deadline", "New deadline", "512 kbps", "256 kbps", "Needs re-approval", "Approval reset"); return "Old and new deadline shown, clause 2.2 rewritten and its approval reset";
});
check("F7", async (p) => {
  await go(p, "/app/review"); await p.getByLabel("Owner").selectOption("Farhan"); await p.getByText("Owner set to Farhan").waitFor();
  await p.getByLabel("Add a comment").fill("Checked against the design note."); await click(p, "Add comment"); await p.getByText("Comment saved").waitFor();
  await click(p, "Approve"); await p.getByRole("status").filter({ hasText: "Approved" }).waitFor(); has(await main(p), "Checked against the design note.");
  await go(p, "/audit"); const t = await p.getByRole("region", { name: "Activity" }).innerText(); has(t, "Assign owner", "Add comment", "Approve answer"); need(await p.getByRole("region", { name: "Activity" }).locator("tbody tr").count() === 13, "3 new audit entries");
  return "Owner, comment and approval saved, with 3 new audit entries";
});
check("F8", async (p) => {
  await go(p, "/app/tracker"); await p.getByLabel("Move bid B to").selectOption("Submitted"); await p.getByText(/Submitted \d+ \w+ \d{4}/).waitFor();
  const panel = p.locator("section", { has: p.getByRole("heading", { name: /^B:/ }) });
  const [d] = await Promise.all([p.waitForEvent("download"), panel.getByRole("button", { name: "Download pack" }).click()]);
  const html = readFileSync(await d.path(), "utf8"); has(html, "Compliance matrix", "Answers", "Evidence list", "E-07"); return `Timestamp shown and ${d.suggestedFilename()} downloaded with matrix, answers and evidence list`;
});
check("User entry", async (p) => {
  await go(p, "/"); await p.getByRole("link", { name: "Try as bid manager" }).first().click(); await click(p, "Enter as bid manager"); await p.waitForURL("**/app"); await p.getByText("Good day, Nadia").waitFor();
  await click(p, "Skip tour"); need(await p.getByText("Tour, step").count() === 0, "tour closed"); await click(p, "বাংলা"); await p.getByRole("heading", { name: "ড্যাশবোর্ড" }).waitFor(); return "Landing to dashboard as Nadia; tour skipped; Bangla headings shown";
});
check("Admin entry", async (p) => {
  await go(p, "/"); await p.getByRole("link", { name: "Try as admin" }).first().click(); await click(p, "Enter as admin"); await p.waitForURL("**/admin");
  await p.getByLabel("Eligibility", { exact: true }).fill("35"); await click(p, "Save weights"); await p.getByText("The weights add up to 105").first().waitFor();
  await p.getByLabel("Margin", { exact: true }).fill("10"); await click(p, "Save weights"); await p.getByText("eligibility 35").first().waitFor();
  await p.getByLabel("Ishrat: Writer").check(); await click(p, "Switch AI engine off"); await p.getByText("Switched off").first().waitFor(); await go(p, "/audit"); const t = await p.getByRole("region", { name: "Activity" }).innerText(); has(t, "Change score weights", "Change role", "Switch AI engine");
  await go(p, "/app/extract"); await p.getByText("The AI engine is switched off", { exact: true }).waitFor(); return "Weights, role and AI switch changed and logged; a total of 105 was refused";
});
check("Viewer limits", async (p) => { await go(p, "/app/review"); await p.getByLabel("Demo role").selectOption("u-ishrat"); need(await p.getByRole("button", { name: "Approve", exact: true }).isDisabled(), "Approve disabled"); await click(p, "Add comment"); return "Viewer cannot approve"; });
check("AI evaluation", async (p) => { await go(p, "/audit"); await click(p, "Run AI evaluation"); await p.getByText("9 of 10 passed, 2 of 2 refusals").first().waitFor(); await click(p, "Run paired test"); await p.getByText("Every organisation got the same result").waitFor(); return "Local rules engine: 9 of 10, 2 of 2 refusals; paired test passed"; });
check("Data tools", async (p) => { await go(p, "/data"); const [d] = await Promise.all([p.waitForEvent("download"), click(p, "Export my data")]); JSON.parse(readFileSync(await d.path(), "utf8")); await click(p, "Delete my data"); need(await p.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("tenderpilot")).length) === 0, "empty storage"); return "Export gave valid JSON and delete emptied storage"; });
check("Slides", async (p) => { for (const [path, n] of [["/presentation", 8], ["/pitchdeck", 10]]) { await go(p, path); for (let i = 1; i < n; i++) await click(p, "Next"); await p.getByText(`Slide ${n} of ${n}`).waitFor(); await click(p, "Previous"); } return "8 and 10 slides, both buttons work"; });
check("Save own bid", async (p) => { await go(p, "/app/extract"); await click(p, "Use example text"); await click(p, "Extract"); await p.getByLabel("Title").fill("Library catalogue"); await p.getByLabel("Deadline date").fill(new Date(Date.now() + 25 * 864e5).toISOString().slice(0, 10)); await click(p, "Save bid"); await p.getByText("Saved as bid P1").waitFor(); await go(p, "/app/draft"); await select(p, "Bid").selectOption("P1"); await click(p, "Draft"); await p.getByRole("heading", { name: /Answer to clause/ }).waitFor(); return "A pasted RFP was saved as a bid and drafted"; });
check("375px layout", async (p) => { const wide = []; for (const r of Object.keys(ROUTES)) { await go(p, r); if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)) wide.push(r); } need(!wide.length, "no sideways scroll, found on " + wide.join(" ")); return `${Object.keys(ROUTES).length} pages, no sideways page scroll`; }, { viewport: { width: 375, height: 800 } });
let next = 0;
await Promise.all(Array.from({ length: 4 }, async () => { while (next < queue.length) { const i = next++; await runOne(queue[i], i); } }));
await browser.close();
out.push({ id: "Console errors", result: consoleErrors.length ? "fail" : "pass", detail: consoleErrors.length ? [...new Set(consoleErrors)].slice(0, 3).join(" | ").slice(0, 400) : "None in the pages checked" });
for (const r of out) console.log(`${r.result.toUpperCase()} ${r.id}: ${r.detail}`);
const j = process.argv.indexOf("--json"); if (j > 0) writeFileSync(process.argv[j + 1], JSON.stringify(out));
process.exit(out.some((r) => r.result === "fail") ? 1 : 0);
