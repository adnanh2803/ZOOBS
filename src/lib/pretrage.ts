import { writable } from 'svelte/store';

const KLJUC = 'zoobs-pretrage';
const MAX = 10;

function ucitaj(): string[] {
	if (typeof window === 'undefined') return [];
	try {
		const sirovo = window.localStorage.getItem(KLJUC);
		if (!sirovo) return [];
		const lista: unknown = JSON.parse(sirovo);
		if (!Array.isArray(lista)) return [];
		return [
			...new Set(
				lista.filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
			)
		].slice(0, MAX);
	} catch {
		return [];
	}
}

function sacuvaj(lista: string[]) {
	if (typeof window === 'undefined') return;
	try {
		window.localStorage.setItem(KLJUC, JSON.stringify(lista));
	} catch {
		// Pohrana nedostupna (privatni način rada) — pretrage rade u ovoj sesiji.
	}
}

/** Last ten searches on this device, newest first. */
export const skorePretrage = writable<string[]>([]);

/** Loads the saved searches after mount, so hydration matches the prerendered page. */
export function ucitajSkorePretrage() {
	skorePretrage.set(ucitaj());
}

export function zapamtiPretragu(upit: string) {
	const q = upit.trim().replace(/\s+/g, ' ');
	if (!q) return;
	skorePretrage.update((lista) => {
		const nova = [q, ...lista.filter((x) => x.toLowerCase() !== q.toLowerCase())].slice(0, MAX);
		sacuvaj(nova);
		return nova;
	});
}

export function obrisiSkorePretrage() {
	skorePretrage.set([]);
	sacuvaj([]);
}
