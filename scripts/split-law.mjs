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
 *    paragraphs; page markers "<!-- p. N -->" are dropped
 * Headings in this markdown sometimes follow a paragraph without a blank line,
 * so the text is parsed line by line rather than by blank-line blocks.
 * The text after the first "***" is the entry-into-force articles of the
 * amending laws (75/06 … 88/23), not articles of ZOBS, so it is not read.
 *
 * Output: src/lib/data/zakon.json
 *   { naslov, verzija, izvor, preuzimanje, source_md, odsjeci[], clanovi[] }
 *
 * Run before dev, check and build (predev/precheck/prebuild in package.json).
 */
import { readFileSync, writeFileSync } from 'node:fs';

const SOURCE = 'docs/zobs-2024.md';
const OUT = 'src/lib/data/zakon.json';

const JE_ODSJEK = /^[IVX]+\.\s+[^a-zčćšđž]+$/;
const JE_CLAN = /^Član\s+(\d+[a-z]?)\.$/;
const JE_PODNASLOV = /^\d+[a-z]?\.\s+[A-ZČĆŠĐŽ]/;
const JE_STRANA = /^<!--\s*p\.\s*\d+\s*-->$/;
const JE_FUSNOTA = /^(\d+[A-Za-zČĆŠĐŽčćšđž]|Ovaj neslužbeni prečišćeni tekst)/;

const lines = readFileSync(SOURCE, 'utf8').split(/\r?\n/);
const kraj = lines.findIndex((l) => /^\*+\s*$/.test(l));
const telo = (kraj === -1 ? lines : lines.slice(0, kraj)).map((l) => l.trim());

/** Next non-empty line below i (page markers skipped). */
function sljedeciTekst(i) {
	for (let j = i + 1; j < telo.length; j++) {
		if (telo[j] === '' || JE_STRANA.test(telo[j])) continue;
		return telo[j];
	}
	return null;
}

const odsjeci = [];
const clanovi = [];
let odsjek = null;
let clan = null;
let podnaslov = null;
let paragraf = [];
let preskoci = false; // inside a footnote of the consolidated text

function zavrsiParagraf() {
	const tekst = paragraf.join(' ').replace(/\s+/g, ' ').trim();
	paragraf = [];
	if (tekst && clan) clan.paragrafi.push(tekst);
}

for (let i = 0; i < telo.length; i++) {
	const l = telo[i];

	if (JE_STRANA.test(l)) continue;

	if (l === '') {
		zavrsiParagraf();
		preskoci = false;
		continue;
	}

	if (preskoci) continue;

	if (JE_ODSJEK.test(l) && l.length <= 90) {
		zavrsiParagraf();
		odsjek = { id: l.split('.')[0].trim().toLowerCase(), naslov: l, clanovi: [] };
		odsjeci.push(odsjek);
		clan = null;
		podnaslov = null;
		continue;
	}

	const m = l.match(JE_CLAN);
	if (m) {
		zavrsiParagraf();
		clan = { broj: m[1], odsjek: odsjek ? odsjek.id : null, podnaslov, paragrafi: [] };
		clanovi.push(clan);
		if (odsjek) odsjek.clanovi.push(clan.broj);
		podnaslov = null;
		continue;
	}

	// A subsection heading stands alone right before "Član N.".
	if (
		paragraf.length === 0 &&
		JE_PODNASLOV.test(l) &&
		!/[;:,.…]$/.test(l) &&
		JE_CLAN.test(sljedeciTekst(i) ?? '')
	) {
		podnaslov = l;
		continue;
	}

	// Footnote paragraph of the consolidated text (starts a block).
	if (paragraf.length === 0 && JE_FUSNOTA.test(l)) {
		preskoci = true;
		continue;
	}

	if (!clan) continue; // title and front matter

	// A numbered item ("1) …", "32) …", "76a) …") that starts a line begins its
	// own paragraph: lists such as the definitions of član 9 are not always
	// separated by blank lines in the source. 35/2026 patches them by item, so
	// each item must be its own paragraph.
	if (paragraf.length > 0 && /^\d+[a-z]?\)\s/.test(l)) zavrsiParagraf();

	paragraf.push(l);
}
zavrsiParagraf();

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

// Every heading in the law text must have become an article.
const uIzvoru = telo.filter((l) => JE_CLAN.test(l)).length;
const brojevi = new Set(clanovi.map((c) => c.broj));
const praznine = [];
for (let n = 1; n <= 256; n++) if (!brojevi.has(String(n))) praznine.push(n);

console.log(
	`Zakon: ${clanovi.length} članova (u izvoru ${uIzvoru}), ${odsjeci.length} odsjeka → ${OUT}` +
		(sadrzaj === staro ? ' (nepromijenjeno)' : '')
);
console.log(`Članovi bez rednog broja u zakonu (praznine): ${praznine.join(', ') || '—'}`);

const greske = [];
if (clanovi.length !== uIzvoru) greske.push(`pročitano ${clanovi.length}, u izvoru ${uIzvoru}`);
const prazni = clanovi.filter((c) => c.paragrafi.length === 0);
if (prazni.length) greske.push(`članovi bez teksta: ${prazni.map((c) => c.broj).join(', ')}`);
const bezOdsjeka = clanovi.filter((c) => !c.odsjek);
if (bezOdsjeka.length) greske.push(`članovi bez odsjeka: ${bezOdsjeka.map((c) => c.broj).join(', ')}`);
if (odsjeci.length < 14) greske.push(`nađeno ${odsjeci.length} odsjeka, očekivano 14`);

if (greske.length) {
	for (const g of greske) console.error(`GREŠKA: ${g}`);
	process.exit(1);
}
