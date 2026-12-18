import { writable } from 'svelte/store';

const KLJUC = 'zoobs-tema';

export type Tema = 'tamna' | 'svijetla';

function odrediMetu(tamna: boolean) {
	if (typeof document === 'undefined') return;
	const meta = document.querySelector('meta[name="theme-color"]');
	if (meta) meta.setAttribute('content', tamna ? '#0b1220' : '#f8fafc');
}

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
	odrediMetu(tamna);
}

export function ucitajTemu() {
	primijeniTemu(jestTamna());
}
