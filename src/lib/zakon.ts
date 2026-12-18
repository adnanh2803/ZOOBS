import podaci from './data/zakon.json';
import overlayJson from '../../docs/zobs-2026-35-26-overlay.json';
import { violations } from './data';
import type { Violation } from './types';

export interface ZakonIzmjenaStavka {
	/** Index in `paragrafi`. */
	indeks: number;
	vrsta: 'zamjena' | 'dodano' | 'obrisano';
	/** Wording before 35/2026, for a replaced or deleted paragraph. */
	stari?: string;
}

export interface ZakonIzmjena {
	/** The article of the 35/2026 amending law ("Član 2."). */
	clanIzmjene: string;
	/** True when the article itself was added by 35/2026. */
	nov: boolean;
	stavke: ZakonIzmjenaStavka[];
	/** Articles that carry the replacement for removed parts. */
	zamjena?: string[];
}

export interface ZakonClan {
	broj: string;
	odsjek: string | null;
	podnaslov: string | null;
	paragrafi: string[];
	/** Set when the 35/2026 amendment changed this article. */
	izmjena?: ZakonIzmjena;
}

export interface ZakonOdsjek {
	id: string;
	naslov: string;
	clanovi: string[];
}

export interface Zakon {
	naslov: string;
	verzija: string;
	izvor: string;
	preuzimanje: string;
	source_md: string;
	odsjeci: ZakonOdsjek[];
	clanovi: ZakonClan[];
}

/** Shape of docs/zobs-2026-35-26-overlay.json. */
interface OverlayStavka {
	tacka: string;
	zamjena?: string;
	iza_rijeci?: string;
	dodaju_se?: string;
	dodaje_iza?: string;
	paragraf?: string;
}

interface Overlay {
	izmjena: string;
	brise?: Record<
		string,
		{ stav: number; tacke: string[]; clan_izmjene: string; zamjena?: string[] }
	>;
	dodaje?: Record<string, { iza: string; clan_izmjene: string; paragrafi: string[] }>;
	dopunjuje?: Record<string, { stav: number[]; clan_izmjene: string; paragrafi: string[] }>;
	mijenja?: Record<
		string,
		{
			stav?: number[];
			clan_izmjene: string;
			paragrafi?: string[];
			stavke?: OverlayStavka[];
		}
	>;
}

const overlay = overlayJson as unknown as Overlay;

/** Index of the paragraph starting "oznaka) " (a numbered item of an article). */
function indeksPoOznaci(paragrafi: string[], oznaka: string): number {
	const prefiks = `${oznaka}) `;
	return paragrafi.findIndex((p) => p.startsWith(prefiks));
}

/** Index of the paragraph starting "(stav) " (a paragraph of an article). */
function indeksPoStavu(paragrafi: string[], stav: number): number {
	const prefiks = `(${stav})`;
	return paragrafi.findIndex((p) => p === prefiks || p.startsWith(`${prefiks} `));
}

/**
 * Applies the 35/2026 overlay (docs/zobs-2026-35-26-overlay.json) to the
 * frozen statute text: replaced paragraphs get the new wording, added ones are
 * inserted where the amending law adds them, deleted ones keep their text
 * marked as removed, and every change is listed in the article's `izmjena`.
 */
function sastaviZakon(): Zakon {
	const osnova = podaci as unknown as Zakon;
	const clanovi: ZakonClan[] = osnova.clanovi.map((c) => ({
		...c,
		paragrafi: [...c.paragrafi]
	}));
	const odsjeci: ZakonOdsjek[] = osnova.odsjeci.map((o) => ({
		...o,
		clanovi: [...o.clanovi]
	}));
	const poBroju = new Map(clanovi.map((c) => [c.broj, c]));

	const izmjena = (clan: ZakonClan, clanIzmjene: string): ZakonIzmjena => {
		clan.izmjena ??= { clanIzmjene, nov: false, stavke: [] };
		return clan.izmjena;
	};

	const umetni = (clan: ZakonClan, indeks: number, tekst: string, clanIzmjene: string) => {
		clan.paragrafi.splice(indeks, 0, tekst);
		const i = izmjena(clan, clanIzmjene);
		for (const s of i.stavke) if (s.indeks >= indeks) s.indeks += 1;
		i.stavke.push({ indeks, vrsta: 'dodano' });
	};

	// 1. Replaced paragraphs and patched items (mijenja).
	for (const [broj, m] of Object.entries(overlay.mijenja ?? {})) {
		const clan = poBroju.get(broj);
		if (!clan) continue;

		for (const p of m.paragrafi ?? []) {
			const stav = p.match(/^\((\d+)\)/);
			if (!stav) continue;
			const i = indeksPoStavu(clan.paragrafi, Number(stav[1]));
			if (i === -1) continue;
			izmjena(clan, m.clan_izmjene).stavke.push({
				indeks: i,
				vrsta: 'zamjena',
				stari: clan.paragrafi[i]
			});
			clan.paragrafi[i] = p;
		}

		for (const s of m.stavke ?? []) {
			if (s.zamjena !== undefined) {
				const i = indeksPoOznaci(clan.paragrafi, s.tacka);
				if (i === -1) continue;
				izmjena(clan, m.clan_izmjene).stavke.push({
					indeks: i,
					vrsta: 'zamjena',
					stari: clan.paragrafi[i]
				});
				clan.paragrafi[i] = s.zamjena;
			} else if (s.iza_rijeci !== undefined && s.dodaju_se !== undefined) {
				const i = indeksPoOznaci(clan.paragrafi, s.tacka);
				if (i === -1) continue;
				const stari = clan.paragrafi[i];
				const at = stari.indexOf(s.iza_rijeci);
				if (at === -1) continue;
				izmjena(clan, m.clan_izmjene).stavke.push({ indeks: i, vrsta: 'zamjena', stari });
				const kraj = at + s.iza_rijeci.length;
				clan.paragrafi[i] = `${stari.slice(0, kraj)} ${s.dodaju_se}${stari.slice(kraj)}`;
			} else if (s.dodaje_iza !== undefined && s.paragraf !== undefined) {
				const i = indeksPoOznaci(clan.paragrafi, s.dodaje_iza);
				if (i === -1) continue;
				umetni(clan, i + 1, s.paragraf, m.clan_izmjene);
			}
		}
	}

	// 2. Added paragraphs (dopunjuje), placed right after the paragraph before them.
	for (const [broj, d] of Object.entries(overlay.dopunjuje ?? {})) {
		const clan = poBroju.get(broj);
		if (!clan) continue;
		for (const p of d.paragrafi) {
			const stav = p.match(/^\((\d+)\)/);
			let indeks = clan.paragrafi.length;
			if (stav) {
				const prethodni = indeksPoStavu(clan.paragrafi, Number(stav[1]) - 1);
				if (prethodni !== -1) indeks = prethodni + 1;
			}
			umetni(clan, indeks, p, d.clan_izmjene);
		}
	}

	// 3. Deleted paragraphs (brise): the wording stays, marked as removed.
	for (const [broj, b] of Object.entries(overlay.brise ?? {})) {
		const clan = poBroju.get(broj);
		if (!clan) continue;
		const i = izmjena(clan, b.clan_izmjene);
		for (const tacka of b.tacke) {
			const k = indeksPoOznaci(clan.paragrafi, tacka);
			if (k === -1) continue;
			i.stavke.push({ indeks: k, vrsta: 'obrisano', stari: clan.paragrafi[k] });
		}
		if (b.zamjena?.length) i.zamjena = b.zamjena;
	}

	// 4. New articles (dodaje), placed after the article they follow.
	for (const [broj, d] of Object.entries(overlay.dodaje ?? {})) {
		const iza = poBroju.get(d.iza);
		if (!iza) continue;
		const clan: ZakonClan = {
			broj,
			odsjek: iza.odsjek,
			podnaslov: null,
			paragrafi: [...d.paragrafi],
			izmjena: { clanIzmjene: d.clan_izmjene, nov: true, stavke: [] }
		};
		const i = clanovi.findIndex((c) => c.broj === d.iza);
		if (i === -1) continue;
		clanovi.splice(i + 1, 0, clan);
		poBroju.set(clan.broj, clan);
		const odsjek = odsjeci.find((o) => o.id === clan.odsjek);
		if (odsjek) {
			const j = odsjek.clanovi.indexOf(d.iza);
			if (j === -1) odsjek.clanovi.push(clan.broj);
			else odsjek.clanovi.splice(j + 1, 0, clan.broj);
		}
	}

	return { ...osnova, odsjeci, clanovi };
}

/**
 * The frozen statute text, split per article by `scripts/split-law.mjs`
 * (predev/precheck/prebuild) — never typed by hand — with the 35/2026
 * amendment from the overlay applied.
 */
export const zakon = sastaviZakon();

const poBroju = new Map(zakon.clanovi.map((c) => [c.broj, c]));

export function nadjiClan(broj: string): ZakonClan | undefined {
	return poBroju.get(broj);
}

/** Previous and next article in the law's own order. */
export function susjedi(broj: string): { prethodni?: ZakonClan; sljedeci?: ZakonClan } {
	const i = zakon.clanovi.findIndex((c) => c.broj === broj);
	if (i === -1) return {};
	return { prethodni: zakon.clanovi[i - 1], sljedeci: zakon.clanovi[i + 1] };
}

export function nadjiOdsjek(id: string | null): ZakonOdsjek | undefined {
	return zakon.odsjeci.find((o) => o.id === id);
}

/** Bosnian diacritics folded to plain letters, so "saobracaj" finds "saobraćaj". */
const BEZ_DIJAKRITIKA: Record<string, string> = {
	č: 'c',
	ć: 'c',
	š: 's',
	ž: 'z',
	đ: 'd'
};

/** Lower-cased text with diacritics folded, plus a map back to the original index. */
function normalizuj(tekst: string): { tekst: string; mapa: number[] } {
	let out = '';
	const mapa: number[] = [];
	for (let i = 0; i < tekst.length; i++) {
		const c = tekst[i].toLowerCase();
		out += BEZ_DIJAKRITIKA[c] ?? c;
		mapa.push(i);
	}
	return { tekst: out, mapa };
}

export interface DioTeksta {
	tekst: string;
	pogodak: boolean;
}

/**
 * Splits text into parts, marking every occurrence of the query's words
 * (case and diacritics ignored). Used to highlight a hit in the law text.
 */
export function podijeliTekst(tekst: string, upit: string): DioTeksta[] {
	const rijeci = normalizuj(upit.trim()).tekst.split(/\s+/).filter(Boolean);
	if (rijeci.length === 0) return [{ tekst, pogodak: false }];

	const norm = normalizuj(tekst);
	const mark = new Array<boolean>(tekst.length).fill(false);
	for (const r of rijeci) {
		let od = 0;
		for (;;) {
			const at = norm.tekst.indexOf(r, od);
			if (at === -1) break;
			for (let k = at; k < at + r.length; k++) mark[norm.mapa[k]] = true;
			od = at + r.length;
		}
	}

	const dijelovi: DioTeksta[] = [];
	let start = 0;
	for (let i = 1; i <= tekst.length; i++) {
		if (i === tekst.length || mark[i] !== mark[start]) {
			dijelovi.push({ tekst: tekst.slice(start, i), pogodak: mark[start] });
			start = i;
		}
	}
	return dijelovi;
}

export interface ZakonPogodak {
	broj: string;
	naziv: string;
	paragraf: number;
	isjecak: string;
}

/** One article referenced by a norm citation, with its cited paragraph(s). */
interface CitiranClan {
	broj: string;
	/** Start of the link text: includes "Član" when it precedes the number. */
	od: number;
	/** End of the link text: end of the paragraph reference when one follows. */
	do: number;
	stavovi: number[];
}

/**
 * Reads article references out of a norm citation ("Član 61. stav (1)",
 * "Čl. 44. i 46. st. (1) i (2)", "Član 207., član 211. stav (1)",
 * "Čl. 117. st. (1) i (3) i 118. st. (1)"). Article numbers are the "N."
 * tokens; paragraph numbers are the parenthesised ones after them.
 */
function parsirajCitiranje(citat: string): CitiranClan[] {
	const nadjeni: { broj: string; od: number; do: number }[] = [];
	for (const m of citat.matchAll(/\b(\d+[a-z]?)\./g)) {
		nadjeni.push({
			broj: m[1].toLowerCase(),
			od: m.index ?? 0,
			do: (m.index ?? 0) + m[0].length
		});
	}

	const izlaz: CitiranClan[] = [];
	for (let i = 0; i < nadjeni.length; i++) {
		const n = nadjeni[i];
		const sljedeci = i + 1 < nadjeni.length ? nadjeni[i + 1].od : citat.length;
		const rep = citat.slice(n.do, sljedeci);

		const stavovi: number[] = [];
		let kraj = n.do;
		for (const pm of rep.matchAll(/\(\s*(\d+)\s*\)(?:\s*do\s*\(\s*(\d+)\s*\))?/g)) {
			const a = Number(pm[1]);
			const b = pm[2] ? Number(pm[2]) : a;
			if (b > a) {
				for (let k = a; k <= b && k - a <= 20; k++) stavovi.push(k);
				if (b - a > 20) stavovi.push(b);
			} else if (!stavovi.includes(a)) {
				stavovi.push(a);
			}
			kraj = n.do + (pm.index ?? 0) + pm[0].length;
		}

		let od = n.od;
		const prije = citat.slice(0, n.od);
		const kljucna = prije.match(/(?:Član|Čl\.|član|čl\.|člana)\s*$/i);
		if (kljucna?.index !== undefined) od = kljucna.index;

		izlaz.push({ broj: n.broj, od, do: kraj, stavovi });
	}

	// "Čl. 44. i 46. st. (1) i (2)": a paragraph list after one of two
	// articles joined by "i" applies to both, so the first can anchor to it too.
	for (let i = 1; i < izlaz.length; i++) {
		const izmedju = citat.slice(izlaz[i - 1].do, izlaz[i].od);
		if (
			izlaz[i - 1].stavovi.length === 0 &&
			izlaz[i].stavovi.length > 0 &&
			/^\s*i\s*$/i.test(izmedju)
		) {
			izlaz[i - 1].stavovi = [...izlaz[i].stavovi];
		}
	}

	return izlaz;
}

/** Index of the paragraph "(stav) ..." in the article, or null. */
function nadjiStavParagraf(clan: ZakonClan, stav: number): number | null {
	const oznaka = `(${stav})`;
	for (let i = 0; i < clan.paragrafi.length; i++) {
		const p = clan.paragrafi[i];
		if (p === oznaka || p.startsWith(oznaka + ' ') || p.startsWith(oznaka + '.')) return i;
	}
	// A single, unnumbered paragraph is the article's stav (1).
	if (stav === 1) return 0;
	return null;
}

export interface CitatDio {
	tekst: string;
	/** Target article when the citation resolves to one in the law. */
	clan?: string;
	/** Paragraph index in that article, when the cited paragraph resolves. */
	paragraf?: number | null;
}

/**
 * Splits a norm citation into plain text and tappable parts. A reference to an
 * article that exists in the frozen text becomes a link; any other stays text.
 */
export function podijeliCitat(citat: string): CitatDio[] {
	const dijelovi: CitatDio[] = [];
	let od = 0;
	for (const c of parsirajCitiranje(citat)) {
		if (c.od > od) dijelovi.push({ tekst: citat.slice(od, c.od) });
		const tekst = citat.slice(c.od, c.do);
		const clan = nadjiClan(c.broj);
		if (!clan) {
			dijelovi.push({ tekst });
		} else {
			let paragraf: number | null = null;
			for (const s of c.stavovi) {
				paragraf = nadjiStavParagraf(clan, s);
				if (paragraf !== null) break;
			}
			dijelovi.push({ tekst, clan: c.broj, paragraf });
		}
		od = c.do;
	}
	if (od < citat.length) dijelovi.push({ tekst: citat.slice(od) });
	return dijelovi;
}

const djelaPoClanu = new Map<string, Violation[]>();
for (const v of violations) {
	const citirani = new Set<string>();
	for (const c of parsirajCitiranje(v.clan_norme)) {
		if (nadjiClan(c.broj)) citirani.add(c.broj);
	}
	for (const broj of citirani) {
		const lista = djelaPoClanu.get(broj) ?? [];
		lista.push(v);
		djelaPoClanu.set(broj, lista);
	}
}

/** Offences whose norm citation references this article. */
export function djelaZaClan(broj: string): Violation[] {
	return djelaPoClanu.get(broj) ?? [];
}

/**
 * Searches the whole statute text: a paragraph hits when it contains every
 * word of the query (case and diacritics ignored). The snippet is the text
 * around the first match, with "…" where it is cut.
 */
export function pretraziZakon(upit: string): ZakonPogodak[] {
	const rijeci = normalizuj(upit.trim()).tekst.split(/\s+/).filter(Boolean);
	if (rijeci.length === 0) return [];

	const pogoci: ZakonPogodak[] = [];
	for (const clan of zakon.clanovi) {
		for (let p = 0; p < clan.paragrafi.length; p++) {
			const paragraf = clan.paragrafi[p];
			const norm = normalizuj(paragraf);
			let prvi = -1;
			let sve = true;
			for (const r of rijeci) {
				const at = norm.tekst.indexOf(r);
				if (at === -1) {
					sve = false;
					break;
				}
				if (prvi === -1 || at < prvi) prvi = at;
			}
			if (!sve) continue;

			const pocetak = Math.max(0, prvi - 60);
			const kraj = Math.min(paragraf.length, prvi + 140);
			pogoci.push({
				broj: clan.broj,
				naziv: clan.podnaslov ?? '',
				paragraf: p,
				isjecak:
					(pocetak > 0 ? '…' : '') +
					paragraf.slice(pocetak, kraj) +
					(kraj < paragraf.length ? '…' : '')
			});
		}
	}
	return pogoci;
}
