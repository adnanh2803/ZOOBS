import podaci from './data/zakon.json';

export interface ZakonClan {
	broj: string;
	odsjek: string | null;
	podnaslov: string | null;
	paragrafi: string[];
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

/**
 * The frozen statute text, split per article by `scripts/split-law.mjs`
 * (predev/precheck/prebuild) — never typed by hand.
 */
export const zakon = podaci as unknown as Zakon;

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
