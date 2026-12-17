import { browser } from '$app/environment';
import { error } from '@sveltejs/kit';
import { nadjiClan, nadjiOdsjek, susjedi, zakon, djelaZaClan } from '$lib/zakon';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ params, url }) => {
	const clan = nadjiClan(params.clan);
	if (!clan) throw error(404, 'Član nije pronađen');
	// Prerender forbids reading searchParams; the query only arrives on client
	// navigation from the law search, where the terms are highlighted.
	const q = browser ? (url.searchParams.get('q') ?? '').trim() : '';
	return {
		clan,
		odsjek: nadjiOdsjek(clan.odsjek) ?? null,
		...susjedi(params.clan),
		q,
		djela: djelaZaClan(clan.broj),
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
