import { error } from '@sveltejs/kit';
import { nadjiClan, nadjiOdsjek, susjedi, zakon } from '$lib/zakon';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ params, url }) => {
	const clan = nadjiClan(params.clan);
	if (!clan) throw error(404, 'Član nije pronađen');
	return {
		clan,
		odsjek: nadjiOdsjek(clan.odsjek) ?? null,
		...susjedi(params.clan),
		q: url.searchParams.get('q')?.trim() ?? '',
		zakon: {
			naslov: zakon.naslov,
			verzija: zakon.verzija,
			izvor: zakon.izvor,
			preuzimanje: zakon.preuzimanje
		}
	};
};

export function entries() {
	return zakon.clanovi.map((c) => ({ clan: c.broj }));
}
