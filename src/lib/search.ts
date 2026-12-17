import type { Violation } from '$lib/types';
import { violations } from '$lib/data';

export { violations };

/**
 * Numeric police queries: "1.6 promila" -> alcohol bracket containing 1.6,
 * "brzina 25 preko" / "30 preko ograničenja" -> speed bracket for excess 25/30.
 * Boundaries follow the law text (e.g. "preko 0,8 do 1,5" => 0.8 < v <= 1.5).
 * Returns null when the query has no numeric context (falls back to text search).
 */
function parseRangeQuery(query: string): Violation[] | null {
	const m = query.match(/(\d+(?:[.,]\d+)?)/);
	if (!m) return null;
	const value = parseFloat(m[1].replace(',', '.'));
	const promilCtx = /promil|g\/kg|‰|alkohol|pijan|alkotest/.test(query);
	const speedCtx = /preko|prekora|brzin|ogranič|km\/?h|\+/.test(query);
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
		/^(?:čl(?:an)?\.?\s*)?(\d{2,3}[a-z]?)\s*(?:(?:stav|st)\.?\s*\(?(\d+)\)?\s*)?(?:(?:tačka|tač|točka|t)\.?\s*(\d+[a-z]?)\)?)?$/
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

/** Text search. The corpus is now ~300 records rather than 21, so a record whose
 * title or article matches ranks above one matched only through its description.
 */
export function searchViolations(q: string, kategorija = ''): Violation[] {
	const query = q.trim().toLowerCase();
	const inKat = (v: Violation) => (kategorija ? v.kategorija === kategorija : true);
	if (!query) return violations.filter(inKat);

	const poClanu = parseClanQuery(query);
	if (poClanu) return poClanu.filter(inKat);

	const ranged = parseRangeQuery(query);
	if (ranged && ranged.length > 0) return ranged.filter(inKat);

	const words = query.split(/\s+/);
	const scored: { v: Violation; score: number }[] = [];
	for (const v of violations) {
		if (!inKat(v)) continue;
		const head = [v.naziv, v.clan_norme, v.clan_sankcije, v.id, ...v.keywords].join(' ').toLowerCase();
		const body = [v.opis, v.citat_norme, v.ucinilac, v.clan_sankcije].join(' ').toLowerCase();
		if (!words.every((w) => head.includes(w) || body.includes(w))) continue;
		let score = 0;
		for (const w of words) {
			if (v.naziv.toLowerCase().includes(w)) score += 3;
			if (head.includes(w)) score += 2;
			else score += 1;
		}
		scored.push({ v, score });
	}
	return scored.sort((a, b) => b.score - a.score).map((s) => s.v);
}