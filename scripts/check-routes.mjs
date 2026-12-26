// Usage: node scripts/check-routes.mjs [base URL]. Sends no cookies and follows no redirects.
import { BASE, ROUTES } from "./routes.mjs";
let bad = 0;
for (const [path, heading] of Object.entries(ROUTES)) {
  try {
    const res = await fetch(BASE + path, { redirect: "manual" }), html = await res.text();
    const h1 = /<h1[^>]*>(.*?)<\/h1>/s.exec(html)?.[1] ?? "";
    const ok = res.status === 200 && h1.includes(heading) && !/type="password"/.test(html);
    if (!ok) bad++;
    console.log(`${ok ? "PASS" : "FAIL"} ${res.status} ${path} "${h1}"`);
  } catch (e) { bad++; console.log(`FAIL --- ${path} ${e.message}`); }
}
console.log(`${Object.keys(ROUTES).length - bad} of ${Object.keys(ROUTES).length} routes passed`);
process.exit(bad ? 1 : 0);
