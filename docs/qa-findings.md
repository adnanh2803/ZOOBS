# QA findings — log

Findings from the first QA pass (golden query corpus, smoke suite, data audit).
Keep this list current: add new issues with area, expected behaviour, severity;
mark fixed with the commit when solved.

## Fixed

- [x] **Data**: `237.json` had a malformed related-article label `"Član. 199."`
      (should be `"Član 199."`). Fixed; `scripts/audit-data.mjs` now rejects
      malformed `povezano` labels.
- [x] **UI**: the legal disclaimer appeared twice on offence and law-article
      pages (page card + footer). The per-page duplicate was removed; the footer
      keeps the single site-wide note and source link.
- [x] **UI**: unknown routes had no branded page. Added `src/routes/+error.svelte`
      ("Stranica nije pronađena" + link back to search); covered by smoke test.

## Open — usability / search quality

- [ ] **Law reference**: records `235-1-24` and `235-1-29` mention "čl. 229" in
      their `opis`/`postupanje` (exclusion of a vehicle from traffic), but the
      consolidated law text has no article 229 (numbering gap: 181, 201, 229).
      The broken `povezano` links were removed by the data audit; a lawyer/reviewer
      should check the official text for the intended article and correct the
      prose. Severity: law/usability.
- [ ] **Search (offence)**: diacritics are not folded, unlike the law search.
      `saobracaj` returns 0 hits, `pjesak` 0, `zeljeznicki prijelaz` 0,
      `vuca tereta` 0, `vozac bez dozvole` 0. Expected: same folding as
      `normalizuj` in `src/lib/zakon.ts` so unaccented typing finds the record.
      Severity: usability.
- [ ] **Search keywords**: several everyday words return nothing: `stop` 0,
      `neregistrovano` 0 (title uses "neregistriranog"), `kaciga` works but
      `kacige`/`kočnice` not tested; `pola promila` / `dva promila` 0 (number
      words not parsed); `odbijanje alkotesta` 0 (record text uses
      "alkotestiranja"); `kamion` 0 (titles/keywords use "teretno vozilo").
      Expected: add those synonyms to `keywords` or query aliases in
      `src/lib/search.ts`. Severity: usability.
- [ ] **Search ambiguity**: `0.5 promila` and `0.8 promila` return two records
      (`235-1-27` and `236-1-27`) because the law itself overlaps; both are
      `nacrt` and documented in `docs/qa-nacrt-review.md`. Not a bug to fix by
      guessing — wait for the lawyer's decision.
