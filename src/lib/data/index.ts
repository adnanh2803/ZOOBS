import type { Violation, PosljedicaNesrece, Ucinilac } from '$lib/types';
import aliases from './id-aliases.json';

/** One numbered tačka of a sanction article, as authored from the frozen law text. */
interface Tacka {
	broj: string;
	naziv: string;
	kategorija: string;
	keywords: string[];
	ucinilac: Ucinilac;
	clan_norme: string;
	citat_norme: string;
	/** Verbatim tačka text, ending with the "(član X)" reference as in the source. */
	tekst: string;
	/** Overrides the citation when the offence lives in a paragraph, not a numbered tačka. */
	sankcija?: string;
	opis: string;
	postupanje: string[];
	/**
	 * Overrides the article's fine bracket for a tačka the law treats separately
	 * (e.g. čl. 238 st. (1) tač. 14a) → 200 KM flat).
	 */
	kazna?: { min: number; max: number; uvod?: string };
	/** Extra fine rows when one tačka fines several parties (čl. 232, 233, 234). */
	kazne_dodatno?: { ucinilac: Ucinilac; min: number; max: number; osnov: string }[];
	/** Numeric bracket this tačka answers to in police numeric queries. */
	opseg?: { min: number; max: number | null; jedinica: 'promil' | 'kmh' };
	izmjena?: string;
	status?: 'potvrdjeno' | 'nacrt';
	needs_human?: boolean;
	napomena_zakonodavca?: string;
	povezano?: string[];
}

interface ClanFile {
	clan: string;
	kazna_min: number;
	kazna_max: number;
	uvod_sankcije: string;
	source_md: string;
	/** Points: numbers of tačke that carry the higher count. */
	bodovi?: { visi: string[]; visi_vrijednost: string; nizi_vrijednost: string } | { fiksno: string };
	/** Driving ban: tačke where it is mandatory, plus the duration. */
	zabrana?: {
		obavezne: string[];
		trajanje: string;
		neobavezne_trajanje?: string;
		nema?: boolean;
	};
	posljedica_nesrece?: PosljedicaNesrece;
	trajno_oduzimanje?: string;
	/** Tačke for which the permanent-seizure measure is available (čl. 234a st. (4)). */
	trajno_oduzimanje_tacke?: string[];
	maksimalna_kazna?: { tacke: string[]; osnov: string };
	izmjena?: string;
	tacke: Tacka[];
}

function napravi(c: ClanFile): Violation[] {
	return c.tacke.map((t) => {
		const kazna = t.kazna ?? { min: c.kazna_min, max: c.kazna_max };
		const uvod = t.kazna?.uvod ?? c.uvod_sankcije;

		let bodovi = '0';
		if (c.bodovi && 'fiksno' in c.bodovi) bodovi = c.bodovi.fiksno;
		else if (c.bodovi) {
			bodovi = c.bodovi.visi.includes(t.broj) ? c.bodovi.visi_vrijednost : c.bodovi.nizi_vrijednost;
		}

		let zabrana = 'nema';
		if (c.zabrana && !c.zabrana.nema) {
			zabrana = c.zabrana.obavezne.includes(t.broj)
				? c.zabrana.trajanje
				: (c.zabrana.neobavezne_trajanje ?? c.zabrana.trajanje);
		}

		const maks = c.maksimalna_kazna?.tacke.includes(t.broj)
			? `Obavezna maksimalna kazna iz raspona — ${c.maksimalna_kazna.osnov}.`
			: undefined;

		const v: Violation = {
			id: `${c.clan}-1-${t.broj}`,
			naziv: t.naziv,
			kategorija: t.kategorija,
			keywords: t.keywords,
			clan_norme: t.clan_norme,
			citat_norme: t.citat_norme,
			clan_sankcije: t.sankcija ?? `Član ${c.clan}. stav (1) tačka ${t.broj})`,
			citat_sankcije: t.tekst,
			uvod_sankcije: uvod,
			kazna_min: kazna.min,
			kazna_max: kazna.max,
			bodovi,
			zabrana,
			zatvor: 'ne',
			opis: maks ? `${t.opis} ${maks}` : t.opis,
			source_md: c.source_md,
			status: t.status ?? 'potvrdjeno',
			clan_broj: c.clan,
			ucinilac: t.ucinilac,
			postupanje: t.postupanje,
			povezano: t.povezano
		};

		if (t.opseg) {
			v.opseg_min = t.opseg.min;
			v.opseg_max = t.opseg.max;
			v.opseg_jedinica = t.opseg.jedinica;
		}
		if (t.kazne_dodatno?.length) {
			v.kazne = [{ ucinilac: t.ucinilac, min: kazna.min, max: kazna.max, osnov: 'st. (1)' }, ...t.kazne_dodatno];
		}
		if (c.posljedica_nesrece && !c.posljedica_nesrece.iskljuceno?.includes(t.broj)) {
			v.posljedica_nesrece = c.posljedica_nesrece;
		}
		if (c.trajno_oduzimanje && c.trajno_oduzimanje_tacke?.includes(t.broj)) {
			v.trajno_oduzimanje = c.trajno_oduzimanje;
		}
		if (c.maksimalna_kazna?.tacke.includes(t.broj)) v.maksimalna_kazna = c.maksimalna_kazna.osnov;

		const izmjena = t.izmjena ?? c.izmjena;
		if (izmjena) v.izmjena = izmjena;
		if (t.needs_human) v.needs_human = true;
		if (t.napomena_zakonodavca) v.napomena_zakonodavca = t.napomena_zakonodavca;
		if (v.needs_human && v.status !== 'nacrt') v.status = 'nacrt';

		return v;
	});
}

/**
 * Per-article source files. Each one is authored against
 * `docs/zobs-2024-02-kaznene.md` (and the 35/2026 overlay where it changed the article);
 * this module only expands them into the flat records the app renders.
 */
import clan232 from './prekrsaji/232.json';
import clan233 from './prekrsaji/233.json';
import clan234 from './prekrsaji/234.json';
import clan234a from './prekrsaji/234a.json';
import clan234b from './prekrsaji/234b.json';
import clan235 from './prekrsaji/235.json';
import clan235a from './prekrsaji/235a.json';
import clan236 from './prekrsaji/236.json';
import clan237 from './prekrsaji/237.json';
import clan238 from './prekrsaji/238.json';
import clan239 from './prekrsaji/239.json';

const fajlovi = [
	clan232,
	clan233,
	clan234,
	clan234a,
	clan234b,
	clan235,
	clan235a,
	clan236,
	clan237,
	clan238,
	clan239
] as unknown as ClanFile[];

export const violations: Violation[] = fajlovi.flatMap(napravi);

const aliasMap = aliases as Record<string, string>;

/** Resolves a URL id, falling back through the pre-map curated slugs. */
export function findViolation(id: string): Violation | undefined {
	const directs = violations.find((v) => v.id === id);
	if (directs) return directs;
	const mapped = aliasMap[id];
	return mapped ? violations.find((v) => v.id === mapped) : undefined;
}

export { aliasMap };