#!/usr/bin/env node
/**
 * Splits the frozen statute text (docs/zobs-2024.md) into per-article data for
 * the law browser (/zakon). The law text is never retyped: every paragraph in
 * src/lib/data/zakon.json is copied from the frozen markdown.
 *
 * What is read:
 *  - section headings "I. OSNOVNE ODREDBE" … "XIV. PRIJELAZNE I ZAVRŠNE ODREDBE"
 *  - subsection headings ("1. Opće odredbe") that stand right before a "Član N."
 *  - articles "Član N." (including lettered ones such as "Član 33a.") with their
 *    paragraphs, blank-line separated, page markers "<!-- p. N -->" dropped
 * The text after the first "***" is the entry-into-force articles of the
 * amending laws (75/06 … 88/23) and is not part of ZOBS, so it is not read.
 *
 * Output: src/lib/data/zakon.json
 *   { naslov, verzija, izvor, preuzimanje, source_md, odsjeci[], clanovi[] }
 *
 * Run before dev, check and build (predev/precheck/prebuild in package.json).
 */
import { readFileSync, writeFileSync } from 'node:fs';

const SOURCE = 'docs/zobs-2024.md';
const OUT = 'src/lib/data/zakon.json';

const lines = readFileSync(SOURCE, 'utf8').split(/\r?\n/);

const kraj = lines.findIndex((l) => /^\*+\s*$/.test(l));
const telo = kraj === -1 ? lines : lines.slice(0, kraj);

/** Blocks separated by blank lines, page markers dropped. */
const blokovi = [];
let tekuci = [];
for (const raw of telo) {
	const l = raw.trim();
	if (/^<!--\s*p\.\s*\d+\s*-->$/.test(l)) continue;
	if (l === '') {
		if (tekuci.length) {
			blokovi.push(tekuci);
			tekuci = [];
		}
		continue;
	}
	tekuci.push(l);
}
if (tekuci.length) blokovi.push(tekuci);

const JE_ODSJEK = /^[IVX]+\.\s+[^a-zčćšđž]+$/;
const JE_CLAN = /^Član\s+(\d+[a-z]?)\.$/;
const JE_PODNASLOV = /^\d+[a-z]?\.\s+[A-ZČĆŠĐŽ]/;
const JE_FUSNOTA = /^\d+[A-Za-zČĆŠĐŽčćšđž]/;

const odsjeci = [];
const clanovi = [];
let odsjek = null;
let clan = null;
let podnaslov = null;

for (let i = 0; i < blokovi.length; i++) {
	const b = blokovi[i];
	const jedna = b.length === 1 ? b[0] : null;

	if (jedna && JE_ODSJEK.test(jedna)) {
		const oznaka = jedna.split('.')[0].trim();
		odsjek = { id: oznaka.toLowerCase(), naslov: jedna, clanovi: [] };
		odsjeci.push(odsjek);
		clan = null;
		podnaslov = null;
		continue;
	}

	const m = jedna ? jedna.match(JE_CLAN) : null;
	if (m) {
		clan = { broj: m[1], odsjek: odsjek ? odsjek.id : null, podnaslov, paragrafi: [] };
		clanovi.push(clan);
		if (odsjek) odsjek.clanovi.push(clan.broj);
		podnaslov = null;
		continue;
	}

	// A staged subsection heading right before "Član N." belongs to that article.
	const sljedeci = blokovi[i + 1];
	if (
		jedna &&
		JE_PODNASLOV.test(jedna) &&
		!/[;:,.…]$/.test(jedna) &&
		sljedeci &&
		sljedeci.length === 1 &&
		JE_CLAN.test(sljedeci[0])
	) {
		podnaslov = jedna;
		continue;
	}

	if (jedna && JE_FUSNOTA.test(jedna)) continue; // footnote of the consolidated text
	if (!clan) continue; // title and front matter

	clan.paragrafi.push(b.join(' ').replace(/\s+/g, ' ').trim());
}

const izlaz = {
	naslov: 'Zakon o osnovama sigurnosti saobraćaja na putevima u Bosni i Hercegovini',
	verzija: 'Neslužbeni prečišćeni tekst, novembar 2024',
	izvor: 'https://www.parlament.ba/law/LawDetails?lawId=1218',
	preuzimanje:
		'https://www.parlament.ba/law/DownloadDocument?lawDocumentId=1ec38890-c533-446f-868b-d629bbde3d22&langTag=bs',
	source_md: SOURCE,
	odsjeci,
	clanovi
};

const sadrzaj = JSON.stringify(izlaz, null, '\t') + '\n';
let staro = '';
try {
	staro = readFileSync(OUT, 'utf8');
} catch {
	// first run
}
if (sadrzaj !== staro) writeFileSync(OUT, sadrzaj);

const brojevi = new Set(clanovi.map((c) => c.broj));
const praznine = [];
for (let n = 1; n <= 256; n++) if (!brojevi.has(String(n))) praznine.push(n);

console.log(
	`Zakon: ${clanovi.length} članova, ${odsjeci.length} odsjeka → ${OUT}` +
		(sadrzaj === staro ? ' (nepromijenjeno)' : '')
);
console.log(`Članovi bez rednog broja u zakonu (praznine): ${praznine.join(', ') || '—'}`);

const prazni = clanovi.filter((c) => c.paragrafi.length === 0);
if (prazni.length) {
	console.error(`GREŠKA: članovi bez teksta: ${prazni.map((c) => c.broj).join(', ')}`);
	process.exit(1);
}
const bezOdsjeka = clanovi.filter((c) => !c.odsjek);
if (bezOdsjeka.length) {
	console.error(`GREŠKA: članovi bez odsjeka: ${bezOdsjeka.map((c) => c.broj).join(', ')}`);
	process.exit(1);
}
