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
