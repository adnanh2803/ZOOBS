# Kantonalni priručnici

Cantonal regulations for the 10 cantons of the Federation of Bosnia and
Herzegovina, shown next to the state ZOBS handbook.

## Rules

- **Official sources only.** A canton's entries come from official cantonal
  regulations (Službene novine kantona, MUP / ministry pages). Keep the official
  PDF or page under `docs/source/kantoni/<kanton>/` and record its URL in the
  canton JSON (`izvori[].url`).
- **Frozen excerpts.** `docs/kantoni/<kanton>/<dokument>.md` holds the articles
  quoted by the entries, transcribed verbatim from the official text, with the
  article heading and the gazette/amendment reference. `scripts/validate-kantoni.mjs`
  checks that every `citat` (and `kazna.citat`) appears verbatim in that file.
- **Never alter ZOBS.** Cantonal entries are additive. They are displayed in a
  separate "Kantonalno" block with their own source and badge; the state law
  text, fines and the 35/2026 overlay are never rewritten or replaced.
- **Links only when clear.** `prekrsaji` (ZOBS offence ids) and `clanovi` (ZOBS
  article numbers) may be set only when the cantonal wording clearly addresses
  the same behaviour. When a link is not certain, leave it out or mark the entry
  `status: "nacrt"`, `needs_human: true` and say in `napomena_zakonodavca` what
  a human must decide.
- **Quotes must be verbatim.** A `potvrđeno` entry must quote the cantonal text
  exactly (whitespace normalised; `(...)` may elide text). A paraphrased citation
  belongs only in a `nacrt` and must say so in `napomena_zakonodavca`.
- Every cantonal entry shows its source link and the app keeps the disclaimer to
  the official gazette.

## Adding a canton

1. Download the official act(s) into `docs/source/kantoni/<kanton>/`.
2. Add the quoted articles to `docs/kantoni/<kanton>/<dokument>.md`.
3. Create `src/lib/data/kantoni/<kanton>.json` (see `ks.json` for the shape):
   `kanton`, `izvori[]` (`id`, `naslov`, `vrsta`, `glasnik`, `url`, `dokument`)
   and `stavke[]` (`id`, `izvor`, `odredba`, `naslov`, `opis`, `citat`, `vrsta`,
   optional `kazna { min, max, odredba, citat }`, `prekrsaji[]`, `clanovi[]`,
   `status`, `needs_human`, `napomena_zakonodavca`).
4. Import the file in `src/lib/kantoni.ts` and run
   `node scripts/validate-kantoni.mjs`.

## Cantons entered so far

| Kanton | Id | Status |
| --- | --- | --- |
| Kanton Sarajevo | `ks` | Zakon o uređenju saobraćaja na području Kantona Sarajevo (Sl. novine KS 30/17, 46/17, 1/22) |
| USK, PK, TK, ZDK, BPK, SBK, HNK, ZHK, K10 | `usk`, `pk`, `tk`, `zdk`, `bpk`, `sbk`, `hnk`, `zhk`, `k10` | listed in the selector; no entries yet |
