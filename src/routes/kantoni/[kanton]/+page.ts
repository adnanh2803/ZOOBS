import { KANTONI, podaciKantona } from '$lib/kantoni';
import { error } from '@sveltejs/kit';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ params }) => {
	const kanton = KANTONI.find((k) => k.id === params.kanton);
	if (!kanton) throw error(404, 'Nije pronađeno');
	return { kanton, podaci: podaciKantona(kanton.id) ?? null };
};

export function entries() {
	return KANTONI.map((k) => ({ kanton: k.id }));
}
