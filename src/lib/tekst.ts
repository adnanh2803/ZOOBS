/** Bosnian diacritics folded to plain letters, so "saobracaj" finds "saobraćaj". */
const BEZ_DIJAKRITIKA: Record<string, string> = {
	č: 'c',
	ć: 'c',
	š: 's',
	ž: 'z',
	đ: 'd'
};

/** Lower-cased text with diacritics folded, plus a map back to the original index. */
export function normalizuj(tekst: string): { tekst: string; mapa: number[] } {
	let out = '';
	const mapa: number[] = [];
	for (let i = 0; i < tekst.length; i++) {
		const c = tekst[i].toLowerCase();
		out += BEZ_DIJAKRITIKA[c] ?? c;
		mapa.push(i);
	}
	return { tekst: out, mapa };
}

/** Lower-cased text with diacritics folded, for comparing and searching. */
export function sklopi(tekst: string): string {
	let out = '';
	for (let i = 0; i < tekst.length; i++) {
		const c = tekst[i].toLowerCase();
		out += BEZ_DIJAKRITIKA[c] ?? c;
	}
	return out;
}

export interface DioTeksta {
	tekst: string;
	pogodak: boolean;
}

/**
 * Splits text into parts, marking every occurrence of the query's words
 * (case and diacritics ignored). Used to highlight a hit in a result or the
 * law text.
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
