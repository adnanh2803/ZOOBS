# AGENTS.md — Traffic Law BiH app

## Screenshot iteration loop (mandatory for UI changes)
After every UI change:
1. Run `npm run dev -- --port 5173 --host` in background.
2. Open browser at `http://localhost:5173`, screenshot at 390px mobile + 1280px desktop.
3. Read screenshots for: touch target size, sunlight contrast, search readability, fine amount visibility.
4. Fix issues before finishing. Legal accuracy is checked separately against `docs/zobs-2024.md`, never by screenshot.

## Data rules
- Single source: `docs/zobs-2024.md` (from parlament.ba lawId=1218, Nov 2024). Frozen.
- Index extractions: `docs/zobs-2024-01-pravila.md` (norms), `docs/zobs-2024-02-kaznene.md` (sanctions).
- Amendments: `docs/zobs-2026-35-26-izmjene.md` (prose) and `docs/zobs-2026-35-26-overlay.json` (machine-readable). Never re-state an amendment inside a record or a law article by hand — the overlay is applied by `src/lib/zakon.ts` (law text and badges) and by `scripts/coverage.mjs`.
- App data: one file per sanction article under `src/lib/data/prekrsaji/<član>.json`, expanded by `src/lib/data/index.ts`. Record fields: id, naziv, kategorija, keywords, clan_norme, citat_norme, clan_sankcije, citat_sankcije, uvod_sankcije, kazna_min/max, bodovi, zabrana, zatvor, opis, source_md, status, clan_broj, ucinilac, kazne, posljedica_nesrece, trajno_oduzimanje, maksimalna_kazna, postupanje, povezano, izmjena, needs_human, napomena_zakonodavca.
- Points and bans come from the per-article tables (`bodovi`, `zabrana`), not from per-record fields, so a tačka list never has to be retyped.
- Never guess links between rule and sanction. If unclear, set `status: "nacrt"` and `needs_human: true`, and say in `napomena_zakonodavca` exactly what a human must decide.
- A `nacrt` whose citation is merely descriptive (not verbatim from the source) must say so in `napomena_zakonodavca`.
- Communication in English. App UI content in Bosnian only.
- Every violation must show disclaimer link to official source.

## AI assistant ("Pitaj")
- The assistant may answer only from offence records retrieved by code
  (`rangUpita()` in `src/lib/search.ts`), never from the model's own knowledge.
  The prompt in `src/worker.ts` is part of the data rules: it forbids inventing
  fines, points or article numbers, requires `nacrt` records to be flagged and
  requires "Nema podatka u priručniku." when the records do not cover a question.
- Every answer shows the records it used as tappable links plus the disclaimer
  to the official source. Never remove the source cards or the disclaimer.
- No prompt text, model output or question may become a source of law: legal
  accuracy is still checked against `docs/zobs-2024.md` only.
- The free Workers AI quota (10,000 Neurons/day) is the only budget: no key, no
  paid fallback, and a 503 is answered with "unavailable", not with a guess.
- With a canton selected, cantonal entries retrieved by code (`stavkeZaPrekrsaj`)
  may be added to the prompt as a separate `KANTONALNO` block; the answer must
  label them as cantonal, never merge them with the ZOBS fine, and the sheet
  shows them with their own source links.

## Kantonalni priručnici

- The 10 cantons of FBiH are listed in `src/lib/kantoni.ts`; only cantons with
  official sources have entries (`src/lib/data/kantoni/<kanton>.json`).
- Official cantonal acts are kept under `docs/source/kantoni/<kanton>/`, and the
  quoted articles are frozen in `docs/kantoni/<kanton>/*.md`. Every `citat` and
  `kazna.citat` must appear verbatim in that file (`scripts/validate-kantoni.mjs`).
- Cantonal entries are additive: they show in a separate "Kantonalno" block with
  their own source and badge. Never rewrite ZOBS text, fines or the 35/2026
  overlay with cantonal rules, and never replace a ZOBS fine with a cantonal one.
- Links to ZOBS offences (`prekrsaji`) and articles (`clanovi`) only when the
  cantonal wording clearly addresses the same behaviour; if uncertain, leave the
  link out or mark the entry `status: "nacrt"`, `needs_human: true` with
  `napomena_zakonodavca`. See `docs/kantoni/README.md` before adding a canton.

## Builder vs tester
- Builder drafts JSON from MD with exact quotes.
- Tester independently verifies quote exists in MD and runs police queries (e.g. "0.9 promila", "brzina 25 preko") expecting single correct hit.
- Machine gates, run after every batch:
  - `node scripts/validate-data.mjs` — ids unique, quotes present, nacrt/needs_human consistent, fines numeric.
  - `node scripts/validate-kantoni.mjs` — cantonal quotes verbatim in their frozen document, links exist, drafts flagged.
  - `node scripts/coverage.mjs` — every tačka of čl. 232–239 present; exits non-zero while anything is unmapped.
  - `node scripts/tester-queries.mjs` — police queries and article queries hit the right record.
- The coverage page (`/pokrivenost`) states the same numbers in the app; if it disagrees with the script, the script wins.

## Known gaps (do not "fix" by guessing)
Listed in `docs/zobs-2024-03-primjena.md` §E and carried as `nacrt` records: the speed-bracket overlaps (10–20 and 20–30 km/h across čl. 237/238/239), refusal-to-test in čl. 235 vs 234a, alcohol 0.3–0.8 in čl. 235 vs 236, phone/belt in čl. 238/239 vs 235a after 35/2026, and čl. 227 coverage. These need a lawyer's decision, not a new guess.

## When there is no shell
A chat without a shell cannot run the Node scripts or Playwright directly. Then: publish a preview and check the UI with `browse` at 390px and 1280px, and run the data gates through GitHub Actions (`.github/workflows/data-check.yml`) or ask the user to run the three commands above. Never claim a gate passed without its output.