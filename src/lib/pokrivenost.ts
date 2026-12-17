/**
 * Coverage summary for the `/pokrivenost` page.
 *
 * This module reports only what the data itself can prove: how many tačke each
 * sanction article contributes and which records are still drafts. It does not
 * claim a percentage of the law — comparing against the law needs the law text,
 * which is not in the client bundle. The authoritative check is
 * `scripts/coverage.mjs`, which enumerates the tačke straight from
 * `docs/zobs-2024-02-kaznene.md`, applies the 35/2026 overlay and exits non-zero
 * while any tačka is unmapped. It runs in CI (`.github/workflows/data-check.yml`).
 */
import { violations } from '$lib/data';

export interface RedPokrivenosti {
	clan: string;
	zapisa: number;
	nacrti: number;
}

export function extraktPokrivenosti() {
	const rows = new Map<string, RedPokrivenosti>();
	for (const v of violations) {
		const row = rows.get(v.clan_broj) ?? { clan: v.clan_broj, zapisa: 0, nacrti: 0 };
		row.zapisa += 1;
		if (v.status === 'nacrt') row.nacrti += 1;
		rows.set(v.clan_broj, row);
	}

	const clanovi = [...rows.values()].sort((a, b) => {
		const na = Number(a.clan.replace(/\D/g, ''));
		const nb = Number(b.clan.replace(/\D/g, ''));
		return na - nb || a.clan.localeCompare(b.clan);
	});

	return {
		rows: clanovi,
		ukupno: violations.length,
		nacrti: violations.filter((v) => v.status === 'nacrt').length,
		potvrdjeno: violations.filter((v) => v.status === 'potvrdjeno').length
	};
}