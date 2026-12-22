import { writable } from 'svelte/store';

const KLJUC = 'zoobs-sacuvano';

function ucitaj(): string[] {
	if (typeof window === 'undefined') return [];
	try {
		const sirovo = window.localStorage.getItem(KLJUC);
		if (!sirovo) return [];
		const lista: unknown = JSON.parse(sirovo);
		if (!Array.isArray(lista)) return [];
		return [...new Set(lista.filter((x): x is string => typeof x === 'string'))];
	} catch {
		return [];
	}
}

function sacuvaj(ids: string[]) {
	if (typeof window === 'undefined') return;
	try {
		window.localStorage.setItem(KLJUC, JSON.stringify(ids));
	} catch {
		// Pohrana nedostupna (privatni način rada) — sačuvani rade u ovoj sesiji.
	}
}

/** Ids of the offences bookmarked on this device, newest first. */
export const sacuvani = writable<string[]>([]);

/** Loads the saved bookmarks after mount, so hydration matches the prerendered page. */
export function ucitajSacuvane() {
	sacuvani.set(ucitaj());
}

export function promijeniSacuvan(id: string) {
	sacuvani.update((ids) => {
		const novi = ids.includes(id) ? ids.filter((x) => x !== id) : [id, ...ids];
		sacuvaj(novi);
		return novi;
	});
}

export function ukloniSacuvan(id: string) {
	sacuvani.update((ids) => {
		const novi = ids.filter((x) => x !== id);
		sacuvaj(novi);
		return novi;
	});
}
