import { writable } from 'svelte/store';
import { jeKanton } from './kantoni';

const KLJUC = 'zoobs-kanton';

function ucitaj(): string {
	if (typeof window === 'undefined') return '';
	try {
		const vrijednost = window.localStorage.getItem(KLJUC) ?? '';
		return jeKanton(vrijednost) ? vrijednost : '';
	} catch {
		return '';
	}
}

function sacuvaj(id: string) {
	if (typeof window === 'undefined') return;
	try {
		if (id) window.localStorage.setItem(KLJUC, id);
		else window.localStorage.removeItem(KLJUC);
	} catch {
		// Pohrana nedostupna (privatni način rada) — izbor radi u ovoj sesiji.
	}
}

/** Selected canton id ('' = no canton, state ZOBS only). */
export const odabraniKanton = writable('');

/** Loads the saved canton after mount, so hydration matches the prerendered page. */
export function ucitajKanton() {
	odabraniKanton.set(ucitaj());
}

export function postaviKanton(id: string) {
	const vrijednost = jeKanton(id) ? id : '';
	sacuvaj(vrijednost);
	odabraniKanton.set(vrijednost);
}
