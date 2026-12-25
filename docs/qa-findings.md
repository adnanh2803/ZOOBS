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
- [x] **Search (offence)**: diacritics were not folded, unlike the law search.
      `saobracaj`, `pjesak`, `zeljeznicki prijelaz`, `vuca tereta`, `vozac bez
      dozvole` returned 0 hits. Fixed in `9e3ff96`: `src/lib/tekst.ts` holds the
      shared folding, offence search normalises both the query and every record
      once, and golden queries cover the unaccented forms.
- [x] **Search keywords**: everyday words that returned nothing now resolve
      (`9e3ff96`): `stop` (stopping offences), `neregistrovano` →
      neregistriran, `kamion` → teretno, `pola promila` / `dva promila` parsed
      as numbers, `odbijanje alkotesta` and `vožnja pod uticajem alkohola`
      rewritten to the law's wording, `željeznica` → željeznički, `mobitel` →
      telefon. Golden queries pin the new counts.

## Open — usability / search quality

- [ ] **Law reference**: records `235-1-24` and `235-1-29` mention "čl. 229" in
      their `opis`/`postupanje` (exclusion of a vehicle from traffic), but the
      consolidated law text has no article 229 (numbering gap: 181, 201, 229).
      The broken `povezano` links were removed by the data audit; a lawyer/reviewer
      should check the official text for the intended article and correct the
      prose. Severity: law/usability.
- [ ] **Search ambiguity**: `0.5 promila` and `0.8 promila` return two records
      (`235-1-27` and `236-1-27`) because the law itself overlaps; both are
      `nacrt` and documented in `docs/qa-nacrt-review.md`. Not a bug to fix by
      guessing — wait for the lawyer's decision.
