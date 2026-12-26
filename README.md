# TenderPilot

A proposal workspace for RFPs, grants and tenders. It extracts requirements, drafts answers from cited evidence, scores readiness and tracks submission. All data in the demo is synthetic.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000. No key, account or database is needed.

To enable the optional LLM engine, set `ANTHROPIC_API_KEY` as a server environment variable. The user must still choose it in the app before any text leaves the browser.

## Check it

```bash
npm run typecheck
npm test
npm run build
npm run check:routes -- https://your-url
npm run check:browser -- https://your-url
npm run record
```

`check:browser` needs Playwright with Chromium, which is not a project dependency. `record` runs every check and writes the results to `data/test-results.json`, shown at `/audit`. Rebuild afterwards.

## Deploy it

```bash
npx vercel login
npx vercel deploy --prod
```

Netlify works too: `npx netlify login`, then `npx netlify deploy --build --prod`.

## Layout

| Folder | Holds |
| --- | --- |
| `app` | Routes and the `/api/ai` route |
| `components` | Interface, browser store |
| `lib` | Rules, extraction, retrieval, scoring, permission-checked actions |
| `data` | Synthetic seed data and recorded test results |
| `content` | Page content |
| `tests`, `scripts` | Unit tests, route and browser checks |

## Limits

Demo roles are not real authentication, and browser data can be changed by its user. There is no scanned PDF support, legal advice or portal connection. Unusual wording can hide a requirement: evaluation case C5 shows one that the local engine misses.
