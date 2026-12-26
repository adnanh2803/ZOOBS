# ZOOBS — Saobraćajni priručnik BiH

Police field handbook for the Law on Road Traffic Safety in BiH (ZOOBS), built with SvelteKit + Tailwind.

- Full map of the penalty articles: every numbered tačka of čl. 232–239, including čl. 234b and 235a added by 35/2026
- Each record links a behaviour norm to a penalty tačka with exact quotes from the official text
- Liable party per record; fines per party where one tačka fines several (čl. 232, 233, 234); points, driving ban, accident escalation and permanent-seizure measures
- Data pipeline: `docs/source/zobs-2024.pdf` → `docs/zobs-2024.md` → `docs/zobs-2024-02-kaznene.md` → `src/lib/data/prekrsaji/*.json`
- Coverage is auditable: `scripts/coverage.mjs` recomputes the tačka inventory from the law text and fails while anything is unmapped
- Law browser (`/zakon`): the whole statute text, every član 1–256 in its section, split from `docs/zobs-2024.md` by `scripts/split-law.mjs` (runs before dev, check and build)
- Screenshot iteration: `scripts/screenshot.mjs` (390px + 1280px) after every UI change

## Develop

```sh
npm install
npm run dev -- --host
```

## Check the data

```sh
node scripts/validate-data.mjs   # quotes are verbatim, ids unique, nacrt flagged
node scripts/validate-kantoni.mjs # cantonal quotes verbatim in docs/kantoni, links exist
node scripts/coverage.mjs        # mapped vs. every tačka in the law (exit 1 if incomplete)
node scripts/audit-data.mjs      # citations, overlay, aliases, QA fixture
```

## Kantonalni priručnici

The header has a **Kanton** selector with the 10 cantons of the Federation of
BiH. Choosing one layers that canton's regulations on top of the ZOBS handbook
without changing the state law:

- `/kantoni` lists all cantons and their handbook pages; `/kantoni/<kanton>`
  shows that canton's entries, official sources and gazette reference.
- On `/prekrsaj/<id>` and `/zakon/<član>` the selected canton's entries appear
  in a separate **"Kantonalno"** card with their own quote, official source link
  and `Nacrt` badge when a draft. ZOBS text and fines stay untouched.
- The search page shows matching cantonal entries in a separate section and marks
  ZOBS results that have a cantonal entry.
- "Pitaj" includes the selected canton's entries for the retrieved offences as a
  separate `KANTONALNO` block and returns them as cantonal source links.

Kanton Sarajevo is the first canton entered: *Zakon o uređenju saobraćaja na
području Kantona Sarajevo* (Sl. novine KS 30/17, 46/17, 1/22), official PDFs in
`docs/source/kantoni/ks/`, quoted articles in `docs/kantoni/ks/zousks.md`, data in
`src/lib/data/kantoni/ks.json`. The other nine cantons appear in the selector as
"nema unosa" until sources are added. See `docs/kantoni/README.md` for the rules
and the steps to add a canton.

## AI answers ("Pitaj")

The published Cloudflare app has a **Pitaj AI** button under the search field. It
opens a sheet that sends the question to `POST /api/pitaj` on the same Worker
(`src/worker.ts`, configured in `wrangler.jsonc`). Retrieval is done in code by
`rangUpita()` in `src/lib/search.ts`; only the top matching records are sent to
Cloudflare Workers AI, and the Worker instructs the model to answer from those
records alone, flag `nacrt` drafts and say "Nema podatka u priručniku." when they
do not cover the question. The reply carries the ids of the records used, which
the sheet shows as tappable source cards. No records matched means no model call.

- Free: Workers AI on the Workers Free plan gives 10,000 Neurons per day (resets
  00:00 UTC, roughly a few hundred short answers). When the quota is spent or the
  call fails the endpoint returns 503 and the sheet says the assistant is
  unavailable; search and the law text keep working.
- No API key anywhere: the Worker holds the `AI` binding (`wrangler.jsonc`), and
  the browser only calls `/api/pitaj`.
- Model: `@cf/meta/llama-3.1-8b-instruct-fp8-fast`, set in one constant at the top
  of `src/worker.ts`.
- The FreeMilk preview and GitHub Pages are static, so `/api/pitaj` does not exist
  there and the sheet shows the "trenutno nije dostupan" message. Questions are
  not stored and there is no rate limiting beyond the 300-character cap and the
  daily free allocation.
- Deploy: Workers Builds runs `npm run build` and `npx wrangler deploy`; the
  `wrangler.jsonc` serves `build/` as static assets with the Worker in front of
  `/api/*`. Workers AI must be enabled once on the Cloudflare account (Workers &
  Pages → AI). `npx --yes wrangler@4 deploy --dry-run --outdir /tmp/wrangler-out`
  checks the bundle and configuration without deploying, and
  `WORKER_DIR=/tmp/wrangler-out node scripts/worker-check.mjs` exercises the
  Worker with a fake AI binding (retrieval, prompt rules, no-data path, 503s,
  input checks); CI runs both after the build, so Wrangler stays out of
  `package.json` and `npm ci`.

## QA

The full plan (automated gates, law review and device checklist) is in
`docs/qa-checklist.md`; known findings are in `docs/qa-findings.md` and the
draft records waiting for a lawyer's decision in `docs/qa-nacrt-review.md`.

```sh
npm run build
node scripts/serve-build.mjs 4173 &
BASE_URL=http://localhost:4173 node scripts/tester-queries.mjs  # golden police queries
BASE_URL=http://localhost:4173 node scripts/qa-smoke.mjs        # browser smoke tests
```

Both browser scripts use Playwright (`npx playwright install chromium` once); CI
runs them after build (`npx playwright install --with-deps chromium`).

## Build

```sh
npm run check
npm run build                          # FreeMilk preview/published site (base '/')
npx vite build --mode github            # GitHub Pages site (base '/ZOOBS')
```

The build writes the site to `build/`. The top-level `index.html` is the entry
FreeMilk looks for to recognise the project; the built site is what gets served.
Base is `''` in a normal build, so the preview and published site resolve their
links at the domain root; the GitHub Pages build (`--mode github`) keeps `/ZOOBS`.

## Data layout

`src/lib/data/prekrsaji/<član>.json` holds one sanction article: the fine bracket,
the paragraph intro, points and ban tables, the accident-escalation paragraph, and
one entry per numbered tačka. `src/lib/data/index.ts` expands those into the flat
records the app renders, so points and bans are never retyped per record.

`docs/zobs-2026-35-26-overlay.json` lists what 35/2026 changed. Both the data
builder and `scripts/coverage.mjs` read it, so a deleted tačka is applied once, in
data, rather than remembered per batch.