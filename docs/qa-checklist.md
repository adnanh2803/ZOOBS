# QA checklist — Saobraćajni priručnik BiH

How we keep bugs and legal mistakes out of the handbook. The law text is checked
against the source, never against a screenshot (see `AGENTS.md`).

## 1. Automated gates (run on every change, and in CI)

```sh
node scripts/split-law.mjs                        # docs/zobs-2024.md -> src/lib/data/zakon.json
node scripts/coverage.mjs                         # every tačka of čl. 232–239 is mapped
node scripts/validate-data.mjs                    # verbatim quotes, ids, nacrt flags, numeric fines
node scripts/validate-kantoni.mjs                 # cantonal quotes verbatim, links exist, drafts flagged
node scripts/audit-data.mjs                       # cross-references, overlay, aliases, QA fixture
npm run check && npm run build
node scripts/serve-build.mjs 4173 &               # serve the built site
BASE_URL=http://localhost:4173 node scripts/tester-queries.mjs   # golden query corpus
BASE_URL=http://localhost:4173 node scripts/qa-smoke.mjs          # app smoke tests
```

What each gate protects:

| Gate | Catches |
| --- | --- |
| `split-law.mjs` | drift between the frozen law markdown and the law browser data |
| `coverage.mjs` | a tačka missing from the offence map, or a parser that silently finds fewer items |
| `validate-data.mjs` | paraphrased quotes, duplicate ids, inconsistent `nacrt`/`needs_human`, non-numeric fines |
| `validate-kantoni.mjs` | cantonal quotes not found verbatim in `docs/kantoni/<kanton>/*.md`, unknown cantons/sources, broken ZOBS links, non-https source URLs, inconsistent `nacrt`/`needs_human` |
| `audit-data.mjs` | citations to non-existent articles or paragraphs, malformed `povezano`, broken aliases, unknown categories/liable parties, broken overlay entries, fixture ids that no longer exist |
| `tester-queries.mjs` | search regressions (dialect-free terms, diacritic-free and synonym queries, numeric brackets, article and tačka queries) against the built site |
| `qa-smoke.mjs` | broken routes, search clear/filters/empty state/deep-link editing, law links and law `?q=`, bookmarks, recent searches, theme persistence, header/bottom navigation modes, 404 page, scroll-hide top bar, offline PWA shell, AI sheet (answer with source cards, no-data fallback, 503 message, Escape, 390 px fit — `/api/pitaj` mocked), Kanton selector (selection persisted and cleared, cantonal cards on offence and law article pages, cantonal search section, handbook pages, empty canton state) |

CI runs all of the above on every push (`.github/workflows/data-check.yml`).

## 2. Law QA (needs a person, ideally a lawyer)

- [ ] **Nacrt review**: go through `docs/qa-nacrt-review.md` (25 draft records) and
      record a decision for each. Until a record is confirmed in the data, it stays
      marked `Nacrt` in the app.
- [ ] **Amendment check**: compare every 35/2026 article/paragraph in
      `docs/zobs-2026-35-26-overlay.json` with the official PDF
      `docs/source/zobs-2026-35-26.pdf` (the amendment was published in Croatian;
      Bosnian terminology follows the consolidated text).
- [ ] **Blind spot audit**: someone who did not build the records picks a random
      sample (at least 20) plus every record with a fine of 1.000 KM or more or
      4+ points, and verifies the norm quote in `docs/zobs-2024-01-pravila.md` and
      the sanction quote in `docs/zobs-2024-02-kaznene.md` — without looking at
      the JSON first. Log disagreements in `docs/qa-findings.md`.
- [ ] **Known gaps**: the overlaps in `docs/zobs-2024-03-primjena.md` §E are
      either decided (record updated, nacrt removed) or explicitly accepted as
      drafts.

## 3. App QA on real devices (before a release)

Phone, Safari (browser tab):

- [ ] Home loads styled (no unstyled flash after a deploy); tabs sit fixed under
      the header and hide when scrolling down, return on scroll up or at the top.
- [ ] Search: input and clear button, info toggle for the explanation and
      35/2026 link, collapsed "Filteri" panel (category chips, article select,
      "Očisti filtere") with the active filter shown beside the result count,
      diacritic-free and everyday-word queries (`saobracaj`, `kamion`,
      `pola promila`), "Prikaži još", recent searches, empty-state suggestions
      and law-search link, deep links (`/?q=…`, `/?kat=…`, `/?clan=…`) and editing
      a deep-linked query.
- [ ] Offence page: fine visible without zooming, copy buttons, norm links open
      `/zakon/N#p-…`, bookmark toggle saved and removed.
- [ ] Kanton selector (header button showing `BiH` or the canton code): opens the
      10-canton sheet, selection is remembered after reload, `BiH`/short code and
      `/kantoni` reflect it; a selected canton adds a separate "Kantonalno" card on
      a linked offence page and law article page, with its own quote, official
      source link and fine; ZOBS fine and "Pravna osnova" are unchanged; clearing
      the canton removes the cards. `/kantoni` lists 10 cantons; `/kantoni/ks`
      shows sources and entries; cantons without data say "Nema unesenih propisa".
- [ ] Pitaj AI (only on the published Cloudflare app, `zoobs…workers.dev`):
      button under the search field opens the sheet prefilled with the search
      text; an in-scope question returns a short answer whose source cards open
      the offence pages; a `nacrt` record is flagged as a draft in the answer; an
      out-of-scope question says "Nema podatka u priručniku." and offers
      "Pretraži"; "Pretraži" closes the sheet and fills the search. Offline or
      with no quota the sheet says "AI pomoćnik trenutno nije dostupan" and
      search still works. On the FreeMilk preview / GitHub Pages the same
      message is expected.
- [ ] Law tab: section list, article text, search hit opens the paragraph and
      highlights it, previous/next article, 35/2026 badges and deleted paragraphs.
- [ ] Theme toggle switches instantly (no staggered colours), survives reload,
      Safari's top/bottom bars follow the theme.
- [ ] Unknown URL shows the 404 page with a link back to search.

Phone, installed PWA (Add to Home Screen):

- [ ] Bottom tab bar fixed at the bottom, safe-area padding respected, header
      hides on scroll down.
- [ ] Offline: previously opened offence and law pages still open, law page shows
      the Offline notice; service worker update banner appears after a deploy and
      "Osvježi" reloads into the new version.
- [ ] No horizontal scrolling at 320–430 px; touch targets at least 44×44 px.

Other devices and accessibility:

- [ ] Android Chrome and desktop browser at 1280 px: header navigation, no phone
      bottom bar; width 768 px: tablet layout has no overflow.
- [ ] Text zoomed to 200%: content still wraps and remains readable.
- [ ] VoiceOver: icon-only buttons have Bosnian labels (theme, bookmark remove,
      copy, navigation).
- [ ] Bright daylight: fine amount and badges readable at normal brightness.

## 4. Reporting findings

Add every finding to `docs/qa-findings.md` with:

```
- [ ] <area>: <what happens> — expected: <what should happen> — steps/URL — severity
```

Severity: **law** (wrong or missing legal content), **broken** (feature does not
work), **usability** (works but hard to use / wrong text), **cosmetic**.
Wrong law is never fixed by guessing: if the source is ambiguous, mark the record
`nacrt` and write the open question in `napomena_zakonodavca`.

## 5. Release criteria

- All automated gates green in CI.
- No open `law` findings; all `nacrt` records listed in the review sheet.
- The device checklist above passed on iPhone Safari + installed app and on one
  other browser.
