import type { Violation } from './types';
import { violations } from './data';
import { sklopi } from './tekst';

export { violations };

interface Zapis {
	v: Violation;
	naziv: string;
	head: string;
	body: string;
}

/** Searchable text of every record, folded once so a search only scans strings. */
const ZAPISI: Zapis[] = violations.map((v) => ({
	v,
	naziv: sklopi(v.naziv),
	head: sklopi([v.naziv, v.clan_norme, v.clan_sankcije, v.id, ...v.keywords].join(' ')),
	body: sklopi([v.opis, v.citat_norme, v.ucinilac, v.clan_sankcije].join(' '))
}));

/** Spoken numbers police type instead of digits ("pola promila", "dva promila"). */
const BROJEVI: Record<string, string> = {
	nula: '0',
	pol: '0.5',
	pola: '0.5',
	jedan: '1',
	jedna: '1',
	jedno: '1',
	dva: '2',
	dvije: '2',
	tri: '3',
	cetiri: '4',
	pet: '5',
	sest: '6',
	sedam: '7',
	osam: '8',
	devet: '9',
	deset: '10'
};

/** Phrases that mean one thing in a roadside question, rewritten before matching. */
const FRAZE: [RegExp, string][] = [
	[/\bvoznja pod (?:uticajem|utjecajem|dejstvom|djelovanjem) alkohola\b/g, 'alkohol'],
	[/\bvoznja pod (?:uticajem|utjecajem|dejstvom|djelovanjem) droge\b/g, 'droga'],
	[/\bpod (?:uticajem|utjecajem|dejstvom|djelovanjem) alkohola\b/g, 'alkohol'],
	[/\bpod (?:uticajem|utjecajem|dejstvom|djelovanjem) droge\b/g, 'droga']
];

/** Everyday words that do not appear in the law's own wording, mapped to it. */
const ALIAS_RIJECI: [RegExp, string[]][] = [
	[/^kamion/, ['teretno']],
	[/^neregistrovan/, ['neregistriran']],
	[/^alkotest[aeu]$/, ['alkotest']],
	[/^stop$/, ['zaustav', 'zastav']],
	[/^mobitel/, ['telefon']],
	[/^zeljeznic[aeiou]?$/, ['zeljeznick']]
];

/** Normalises the query and expands its words with the aliases they stand for. */
function pripremiUpit(query: string): string[][] {
	let tekst = query;
	for (const [uzorak, zamjena] of FRAZE) tekst = tekst.replace(uzorak, zamjena);
	return tekst
		.split(/\s+/)
		.filter(Boolean)
		.map((r) => {
			const oblici = [r];
			for (const [uzorak, zamjene] of ALIAS_RIJECI) {
				if (!uzorak.test(r)) continue;
				for (const zamjena of zamjene) if (!oblici.includes(zamjena)) oblici.push(zamjena);
			}
			return oblici;
		});
}

/**
 * Numeric police queries: "1.6 promila" -> alcohol bracket containing 1.6,
 * "brzina 25 preko" / "30 preko ograničenja" -> speed bracket for excess 25/30.
 * Boundaries follow the law text (e.g. "preko 0,8 do 1,5" => 0.8 < v <= 1.5).
 * Returns null when the query has no numeric context (falls back to text search).
 */
function parseRangeQuery(query: string): Violation[] | null {
	// Spoken numbers ("pola promila") become digits first; the rest of the query
	// keeps its words.
	const tekst = query.replace(/\b[a-z]+\b/g, (w) => BROJEVI[w] ?? w);
	const m = tekst.match(/(\d+(?:[.,]\d+)?)/);
	if (!m) return null;
	const value = parseFloat(m[1].replace(',', '.'));
	const promilCtx = /promil|g\/kg|‰|alkohol|pijan|alkotest/.test(tekst);
	const speedCtx = /preko|prekora|brzin|ogranic|km\/?h|\+/.test(tekst);
	// A query naming another offence ("0.9 promila pojas") must not swallow the
	// numeric search, so the context test also checks for conflicting keywords.
	if (promilCtx && !speedCtx) {
		return violations.filter(
			(v) =>
				v.opseg_jedinica === 'promil' &&
				value > (v.opseg_min ?? -Infinity) &&
				(v.opseg_max == null || value <= v.opseg_max)
		);
	}
	if (speedCtx && !promilCtx) {
		return violations.filter(
			(v) =>
				v.opseg_jedinica === 'kmh' &&
				value > (v.opseg_min ?? -Infinity) &&
				(v.opseg_max == null || value <= v.opseg_max)
		);
	}
	return null;
}

/**
 * Article queries: police ask by citation, e.g. "235 tačka 6", "čl. 235 st. 1
 * t. 6" or "član 234a". Resolves straight to the record(s) instead of relying on
 * text scoring, where a bare number matches too many descriptions.
 */
function parseClanQuery(query: string): Violation[] | null {
	const m = query.match(
		/^(?:cl(?:an)?\.?\s*)?(\d{2,3}[a-z]?)\s*(?:(?:stav|st)\.?\s*\(?(\d+)\)?\s*)?(?:(?:tacka|tac|tocka|t)\.?\s*(\d+[a-z]?)\)?)?$/
	);
	if (!m) return null;
	const [, clan, , tacka] = m;
	const clanLower = clan.toLowerCase();
	const clanMatch = violations.filter((v) => v.clan_broj.toLowerCase() === clanLower);
	if (clanMatch.length === 0) return null;
	if (!tacka) return clanMatch;
	const id = `${clanLower}-1-${tacka}`;
	const exact = clanMatch.filter((v) => v.id === id);
	return exact.length > 0 ? exact : clanMatch;
}

/**
 * Text search over the offence records. Case, diacritics and everyday synonyms
 * are folded, so "saobracaj" finds "saobraćaj" and "kamion" finds "teretno
 * vozilo". A record whose title or article matches ranks above one matched only
 * through its description.
 */
export function searchViolations(q: string, kategorija = ''): Violation[] {
	const query = sklopi(q.trim());
	const inKat = (v: Violation) => (kategorija ? v.kategorija === kategorija : true);
	if (!query) return violations.filter(inKat);

	const poClanu = parseClanQuery(query);
	if (poClanu) return poClanu.filter(inKat);

	const ranged = parseRangeQuery(query);
	if (ranged && ranged.length > 0) return ranged.filter(inKat);

	const grupe = pripremiUpit(query);
	const scored: { v: Violation; score: number }[] = [];
	for (const z of ZAPISI) {
		if (!inKat(z.v)) continue;
		if (!grupe.every((alt) => alt.some((w) => z.head.includes(w) || z.body.includes(w)))) continue;
		let score = 0;
		for (const alt of grupe) {
			if (alt.some((w) => z.naziv.includes(w))) score += 3;
			if (alt.some((w) => z.head.includes(w))) score += 2;
			else score += 1;
		}
		scored.push({ v: z.v, score });
	}
	return scored.sort((a, b) => b.score - a.score).map((s) => s.v);
}

/** Question words and filler that say nothing about which offence is meant. */
const STOP_RIJECI = new Set([
	'a',
	'ako',
	'ali',
	'bez',
	'bi',
	'bio',
	'bila',
	'bilo',
	'biti',
	'da',
	'do',
	'ga',
	'gdje',
	'gde',
	'i',
	'ili',
	'ima',
	'imam',
	'iz',
	'je',
	'jer',
	'jos',
	'kad',
	'kada',
	'kako',
	'kakva',
	'kakav',
	'kakvo',
	'ko',
	'koga',
	'koja',
	'koje',
	'koji',
	'kolika',
	'koliki',
	'koliko',
	'kroz',
	'li',
	'me',
	'mi',
	'moze',
	'mozes',
	'na',
	'nad',
	'nas',
	'ne',
	'nego',
	'nije',
	'o',
	'od',
	'oko',
	'on',
	'ona',
	'ono',
	'ova',
	'ovaj',
	'ovo',
	'po',
	'pod',
	'preko',
	'prema',
	'pri',
	'sa',
	'sam',
	'samo',
	'se',
	'si',
	'smije',
	'smijem',
	'smo',
	'sta',
	'ste',
	'su',
	'sve',
	'ta',
	'taj',
	'te',
	'ti',
	'to',
	'tom',
	'treba',
	'trebam',
	'tu',
	'u',
	'uz',
	'vec',
	'vi',
	'vise',
	'za',
	'zasto',
	'zato',
	'zbog',
	'sto',
	'kazna',
	'kazne',
	'kaznu',
	'kaznom',
	'kazni',
	'novcana',
	'novcane',
	'prekrsaj',
	'prekrsaja',
	'propis',
	'propisa',
	'zakon',
	'zakona',
	'policija',
	'policajac',
	'policajca',
	'sluzbenik',
	'raditi',
	'uraditi'
]);

/** Drops a trailing case vowel so "vožnju" matches "vožnja", "pojasa" "pojas". */
function koren(rijec: string): string {
	return rijec.length > 4 && /[aeiou]$/.test(rijec) ? rijec.slice(0, -1) : rijec;
}

/**
 * Records for a free-form question ("Kolika je kazna za vožnju bez pojasa?").
 * Unlike the strict every-word search, filler words are dropped and records
 * are ranked by how many meaningful words they match and where (title above
 * headings above text). Used by the "Pitaj" endpoint to choose the records the
 * model may answer from; returns nothing when no record matches at all.
 */
export function rangUpita(upit: string, najvise = 5): Violation[] {
	const query = sklopi(upit.trim());
	if (!query) return [];

	const poClanu = parseClanQuery(query);
	if (poClanu) return poClanu.slice(0, najvise);

	// A citation inside a sentence ("šta kaže član 235").
	const citat = query.match(/\b(?:clan|cl\.?)\s*(\d{2,3}[a-z]?)\b/);
	if (citat) {
		const nadjeni = violations.filter((v) => v.clan_broj.toLowerCase() === citat[1]);
		if (nadjeni.length > 0) return nadjeni.slice(0, najvise);
	}

	const ranged = parseRangeQuery(query);
	if (ranged && ranged.length > 0) return ranged.slice(0, najvise);

	const ociscen = query.replace(/[^a-z0-9\s]+/g, ' ').replace(/\s+/g, ' ');
	const grupe: string[][] = [];
	for (const alt of pripremiUpit(ociscen)) {
		const izvorna = alt[0];
		if (izvorna.length < 3 || STOP_RIJECI.has(izvorna) || /^\d+$/.test(izvorna)) continue;
		const koreni = [...new Set(alt.map(koren).filter((w) => w.length >= 3))];
		if (koreni.length > 0) grupe.push(koreni);
	}
	if (grupe.length === 0) return [];

	const ocjene: { v: Violation; broj: number; score: number }[] = [];
	for (const z of ZAPISI) {
		let broj = 0;
		let score = 0;
		for (const alt of grupe) {
			if (alt.some((w) => z.naziv.includes(w))) {
				broj++;
				score += 3;
			} else if (alt.some((w) => z.head.includes(w))) {
				broj++;
				score += 2;
			} else if (alt.some((w) => z.body.includes(w))) {
				broj++;
				score += 1;
			}
		}
		if (broj > 0) ocjene.push({ v: z.v, broj, score });
	}
	return ocjene
		.sort((a, b) => b.broj - a.broj || b.score - a.score)
		.slice(0, najvise)
		.map((o) => o.v);
}
