import { writable } from 'svelte/store';

const KLJUC = 'zoobs-tema';

export type Tema = 'tamna' | 'svijetla';

function jestTamna(): boolean {
	if (typeof window === 'undefined') return false;
	try {
		return window.localStorage.getItem(KLJUC) === 'tamna';
	} catch {
		return false;
	}
}

export const tamnaTema = writable<boolean>(jestTamna());

export function primijeniTemu(tamna: boolean) {
	tamnaTema.set(tamna);
	if (typeof document === 'undefined') return;
	document.documentElement.classList.toggle('dark', tamna);
	try {
		window.localStorage.setItem(KLJUC, tamna ? 'tamna' : 'svijetla');
	} catch {
		// Pohrana nedostupna (privatni način rada) — tema i dalje radi u ovoj sesiji.
	}
}

export function ucitajTemu() {
	primijeniTemu(jestTamna());
}
