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
node scripts/coverage.mjs        # mapped vs. every tačka in the law (exit 1 if incomplete)
node scripts/tester-queries.mjs  # police queries hit the right record (needs dev server)
```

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