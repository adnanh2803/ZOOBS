# Nacrti za pravnu provjeru

The app has 25 offence records with `status: "nacrt"`. Each one is a draft
because the frozen law text does not settle the rule-to-sanction link, or the
norm quote is descriptive rather than verbatim. The app shows a **Nacrt** badge
and the note below on each of these records.

Underlying analysis: `docs/zobs-2024-03-primjena.md` §E.

How to use this sheet:

1. For each record, read the note and the cited articles, then write the decision
   (`Mjerodavno: …` / `Nije mjerodavno` / other) and date on the decision line.
2. Whoever updates the data changes the record in
   `src/lib/data/prekrsaji/<član>.json` in the same change (status, citation or
   fine if decided, `needs_human`, `napomena_zakonodavca`), then runs the data
   gates (`node scripts/validate-data.mjs`, `scripts/coverage.mjs`,
   `scripts/audit-data.mjs`).
3. Never guess: if the source stays ambiguous, the record stays a `nacrt`.

---

## 1. `232-1-8` — Pojedinačna proizvodnja ili veća popravka vozila protivno propisima

Citat norme za ovu tačku je opisan, a ne doslovno preuzet iz čl. 206. Prije službene upotrebe unijeti verbatim tekst čl. 206 iz docs/zobs-2024-01-pravila.md.

**Odluka:** ____________________  **Datum:** ________

## 2. `233-1-18` — Vozač autobusa ili teretnog vozila upravlja preko dopuštenog vremena

Tačka 18 čl. 233 st. 1 pogađa vozača, a nalazi se u članku koji inače kažnjava pravna lica, i to iznosom 1.000–8.000 KM, dok čl. 237 st. 1 tač. 28 isti prekršaj kažnjava s 50 KM. Prečišćeni tekst ne daje pravilo razgraničenja; potrebna odluka pravnika.

**Odluka:** ____________________  **Datum:** ________

## 3. `235-1-27` — Upravljanje vozilom sa 0,3–0,8 g/kg alkohola

Isti raspon (više od 0,3 do 0,8 g/kg) uređuje i čl. 236 st. 1 tač. 27 s kaznom 50–250 KM i bez obavezne zabrane. Prečišćeni tekst ne daje pravilo razgraničenja; potrebna odluka pravnika.

**Odluka:** ____________________  **Datum:** ________

## 4. `235-1-33` — Odbijanje alkotestiranja ili stručnog pregleda (blaži oblik)

Čl. 235 st. 1 tač. 33 i čl. 234a st. 1 tač. 10 imaju gotovo istovjetan opis djela (odbijanje ispitivanja/stručnog pregleda), ali različite kazne (100–300 KM prema 400–1.000 KM uz obaveznu maksimalnu kaznu iz čl. 234a st. 5). Prečišćeni tekst ne daje pravilo koje se primjenjuje. Prije izricanja potrebna je odluka pravnika ili provjera prakse suda.

**Odluka:** ____________________  **Datum:** ________

## 5. `235-1-34a` — Vožnja vozilom koje nije podvrgnuto tehničkom pregledu

Čl. 235 st. 1 tač. 34a i čl. 236 st. 1 tač. 31 propisuju isti prekršaj (vožnja vozila upućenog na tehnički pregled koje mu nije podvrgnuto) s različitim kaznama (100–300 KM prema 50–250 KM). Prečišćeni tekst ne daje pravilo razgraničenja; potrebna odluka pravnika.

**Odluka:** ____________________  **Datum:** ________

## 6. `236-1-7a` — Naglo pokretanje vozila s prekomjernom bukom i škripom

Čl. 236 st. 1 tač. 7a i čl. 238 st. 1 tač. 7 propisuju isti prekršaj (naglo pokretanje s prekomjernom bukom i škripom) s različitim kaznama (50–250 KM prema 40 KM). Prečišćeni tekst ne daje pravilo razgraničenja; potrebna odluka pravnika.

**Odluka:** ____________________  **Datum:** ________

## 7. `236-1-22` — Postupanje protivno dužnostima učesnika u nezgodi (blaži oblik)

Čl. 236 st. 1 tač. 22 i čl. 234a st. 1 tač. 6 propisuju isti prekršaj (postupanje protivno dužnostima učesnika u nezgodi iz čl. 154 st. 1) s različitim kaznama (50–250 KM prema 400–1.000 KM). Prečišćeni tekst ne daje pravilo razgraničenja; potrebna odluka pravnika.

**Odluka:** ____________________  **Datum:** ________

## 8. `236-1-24` — Nepostupanje prema obavezama pri prijavi nezgode

Citat norme za ovu tačku nije doslovno preuzet iz čl. 158 st. (2) i (3), nego skraćen. Prije službene upotrebe treba unijeti verbatim tekst tih stavova iz docs/zobs-2024-01-pravila.md.

**Odluka:** ____________________  **Datum:** ________

## 9. `236-1-27` — Upravljanje vozilom sa 0,3–0,8 g/kg alkohola (blaži oblik)

Čl. 236 st. 1 tač. 27 i čl. 235 st. 1 tač. 27 propisuju isti alkoholni raspon (preko 0,3 do 0,8 g/kg) s različitim kaznama (50–250 KM prema 100–300 KM) i različitim režimom bodova i zabrane. Prečišćeni tekst ne daje pravilo; potrebna odluka pravnika. Do tada aplikacija prikazuje oba zapisa s oznakom nacrta.

**Odluka:** ____________________  **Datum:** ________

## 10. `236-1-27a` — Kandidat ili instruktor postupa protivno pravilima osposobljavanja

Citat norme za ovu tačku nije doslovno preuzet iz čl. 180, nego opisan. Uz to, čl. 236 st. 1 tač. 27a (50–250 KM) i čl. 235 st. 1 tač. 27a (100–300 KM) propisuju isti prekršaj s različitim kaznama. Prije službene upotrebe treba unijeti verbatim tekst čl. 180 i odluku o mjerodavnom iznosu.

**Odluka:** ____________________  **Datum:** ________

## 11. `236-1-31` — Vožnja vozilom koje nije podvrgnuto tehničkom pregledu

Čl. 236 st. 1 tač. 31 i čl. 235 st. 1 tač. 34a propisuju isti prekršaj s različitim kaznama (50–250 KM prema 100–300 KM). Prečišćeni tekst ne daje pravilo razgraničenja; potrebna odluka pravnika.

**Odluka:** ____________________  **Datum:** ________

## 12. `237-1-1` — Nezaustavljanje iza autobusa na stajalištu

Čl. 237 st. 1 tač. 1 i čl. 235 st. 1 tač. 1 imaju istovjetan opis djela s različitim kaznama (50 KM prema 100–300 KM). Prečišćeni tekst ne daje pravilo razgraničenja; potrebna odluka pravnika.

**Odluka:** ____________________  **Datum:** ________

## 13. `237-1-3` — Prekoračenje brzine 10–20 km/h

Za prekoračenje 10–20 km/h postoje tri tačke s različitim kaznama: čl. 237 st. 1 tač. 3 (50 KM, bez razlike naselje/van naselja), čl. 238 st. 1 tač. 7a (40 KM, naselje) i čl. 239 st. 1 tač. 7 (30 KM, van naselja). Prečišćeni tekst ne daje pravilo razgraničenja; potrebna odluka pravnika (zapisano i u docs/zobs-2024-03-primjena.md, odjeljak E).

**Odluka:** ____________________  **Datum:** ________

## 14. `237-1-15b` — Prevoz lica koje nije sposobno upravljati sobom na biciklu ili motociklu

Čl. 237 st. 1 tač. 15b i čl. 239 st. 1 tač. 21a imaju istovjetan opis djela s različitim kaznama (50 KM prema 30 KM). Prečišćeni tekst ne daje pravilo razgraničenja; potrebna odluka pravnika.

**Odluka:** ____________________  **Datum:** ________

## 15. `238-1-4` — Korištenje mobilnog telefona protivno članu 33

Čl. 238 st. 1 tač. 4 nije brisan izmjenama 35/2026, a novi čl. 235a st. 1 tač. 1 propisuje isti prekršaj s kaznom 200–400 KM. Prečišćeni tekst ne daje pravilo koji se iznos primjenjuje; potrebna odluka pravnika. Do tada aplikacija prikazuje oba zapisa.

**Odluka:** ____________________  **Datum:** ________

## 16. `238-1-7` — Naglo pokretanje vozila s prekomjernom bukom i škripom

Čl. 238 st. 1 tač. 7 i čl. 236 st. 1 tač. 7a propisuju isti prekršaj s različitim kaznama (40 KM prema 50–250 KM). Prečišćeni tekst ne daje pravilo razgraničenja; potrebna odluka pravnika.

**Odluka:** ____________________  **Datum:** ________

## 17. `238-1-7a` — Prekoračenje brzine 10–20 km/h u naselju ili 20–30 van naselja

Za raspon 10–20 km/h postoje tri tačke: čl. 237 st. 1 tač. 3 (50 KM, bez razlike naselje/van naselja), čl. 238 st. 1 tač. 7a (40 KM u naselju) i čl. 239 st. 1 tač. 7 (30 KM van naselja). Za raspon 20–30 km/h postoje dvije: čl. 235 st. 1 tač. 3 (100–300 KM) i čl. 238 st. 1 tač. 7a (40 KM van naselja). Ovo je preklapanje zabilježeno u docs/zobs-2024-03-primjena.md, odjeljak E; potrebna odluka pravnika prije izricanja.

**Odluka:** ____________________  **Datum:** ________

## 18. `238-1-10a` — Preticanje i obilaženje protivno pravilima o strani

Čl. 238 st. 1 tač. 10a kažnjava preticanje i obilaženje protivno čl. 58 u cjelini (40 KM), dok čl. 235 st. 1 tač. 6, 7 i 8 za pojedine radnje iz istog člana propisuju 100–300 KM. Prečišćeni tekst ne daje pravilo razgraničenja; potrebna odluka pravnika.

**Odluka:** ____________________  **Datum:** ________

## 19. `238-1-11` — Nepomjeranje vozila ka desnoj ivici kad je dato znak za preticanje

Čl. 238 st. 1 tač. 11 (40 KM) i čl. 237 st. 1 tač. 5 (50 KM) uređuju pomjeranje vozila ka desnoj ivici u gotovo istim situacijama iz čl. 60, ali se pozivaju na različite stavove. Prečišćeni tekst ne daje pravilo razgraničenja; potrebna odluka pravnika.

**Odluka:** ____________________  **Datum:** ________

## 20. `238-1-24` — Nenošenje kacige ili prsluka (bicikl, moped, motocikl)

Čl. 238 st. 1 tač. 24 i čl. 237 st. 1 tač. 15 (uz 15a za prsluk) kažnjavaju nenošenje kacige odnosno prsluka s različitim iznosima (40 KM prema 50 KM). Prečišćeni tekst ne daje pravilo razgraničenja; potrebna odluka pravnika.

**Odluka:** ____________________  **Datum:** ________

## 21. `239-1-2` — Nevezivanje sigurnosnog pojasa (blaži oblik)

Čl. 239 st. 1 tač. 2 nije brisan izmjenama 35/2026, a novi čl. 235a st. 1 tač. 3 propisuje isti prekršaj s kaznom 200–400 KM. Prečišćeni tekst ne daje pravilo koji se iznos primjenjuje; potrebna odluka pravnika.

**Odluka:** ____________________  **Datum:** ________

## 22. `239-1-7` — Prekoračenje brzine 10–20 km/h van naselja

Za prekoračenje 10–20 km/h van naselja postoje tri tačke s različitim kaznama: čl. 239 st. 1 tač. 7 (30 KM), čl. 237 st. 1 tač. 3 (50 KM) i čl. 238 st. 1 tač. 7a (40 KM). Prečišćeni tekst ne daje pravilo razgraničenja; potrebna odluka pravnika.

**Odluka:** ____________________  **Datum:** ________

## 23. `239-1-8` — Nedostatak oznake najveće dozvoljene brzine na vozilu

Tačka upućuje na čl. 46 st. (3), ali je sadržaj oznake najveće dozvoljene brzine propisan u čl. 46 st. (4). Provjeri izvorni PDF prije službene upotrebe.

**Odluka:** ____________________  **Datum:** ________

## 24. `239-1-17` — Vuča vozila protivno pravilima o pridodavanju priključnog vozila

Čl. 239 st. 1 tač. 17 (30 KM) i čl. 236 st. 1 tač. 12 (50–250 KM) obje se odnose na vuču protivno čl. 81, s različitim kaznama. Prečišćeni tekst ne daje pravilo razgraničenja; potrebna odluka pravnika.

**Odluka:** ____________________  **Datum:** ________

## 25. `239-1-21a` — Prevoz lica koje nije sposobno upravljati sobom na biciklu ili mopedu

Čl. 239 st. 1 tač. 21a i čl. 237 st. 1 tač. 15b imaju istovjetan opis djela s različitim kaznama (30 KM prema 50 KM). Prečišćeni tekst ne daje pravilo razgraničenja; potrebna odluka pravnika.

**Odluka:** ____________________  **Datum:** ________
