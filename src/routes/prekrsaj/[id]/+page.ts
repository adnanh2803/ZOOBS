import { findViolation, violations } from '$lib/data';
import { error } from '@sveltejs/kit';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ params }) => {
	// findViolation resolves the pre-map curated slugs too, so shared links and
	// PWA-cached URLs from before the full map keep working.
	const v = findViolation(params.id);
	if (!v) throw error(404, 'Nije pronađeno');
	return { v };
};

export function entries() {
	return violations.map((v) => ({ id: v.id }));
}