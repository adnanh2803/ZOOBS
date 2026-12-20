import { writable } from 'svelte/store';

const KLJUC = 'zoobs-tema';
const BOJA_SVIJETLA = '#f8fafc';
const BOJA_TAMNA = '#0b1220';

export type Tema = 'tamna' | 'svijetla';

function odrediMetu(tamna: boolean) {
	if (typeof document === 'undefined') return;
	const boja = tamna ? BOJA_TAMNA : BOJA_SVIJETLA;

	// iOS 15-18 reads <meta name="theme-color">; replacing the node forces
	// Safari to repaint its bars instead of keeping the old colour.
	for (const stara of document.head.querySelectorAll('meta[name="theme-color"]')) {
		stara.remove();
	}
	const meta = document.createElement('meta');
	meta.setAttribute('name', 'theme-color');
	meta.setAttribute('content', boja);
	document.head.appendChild(meta);

	// iOS 26+ ignores the meta tag and samples the colour of the page edge
	// (body background, and fixed or sticky bars at the top and bottom).
	for (const id of ['safari-gore', 'safari-dolje']) {
		const el = document.getElementById(id);
		if (el) el.style.backgroundColor = boja;
	}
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

let tajmerTranzicija: number | undefined;

export function primijeniTemu(tamna: boolean) {
	tamnaTema.set(tamna);
	if (typeof document === 'undefined') return;
	const korijen = document.documentElement;

	// Freeze CSS transitions for this frame, so the page background, header,
	// cards, buttons, badges and inputs all change colour together. Without this
	// only the elements that carry transition-colors fade, one after another.
	korijen.classList.add('bez-tranzicija');
	korijen.classList.toggle('dark', tamna);
	try {
		window.localStorage.setItem(KLJUC, tamna ? 'tamna' : 'svijetla');
	} catch {
		// Pohrana nedostupna (privatni način rada) — tema i dalje radi u ovoj sesiji.
	}
	odrediMetu(tamna);
	void korijen.offsetWidth;
	window.clearTimeout(tajmerTranzicija);
	tajmerTranzicija = window.setTimeout(() => korijen.classList.remove('bez-tranzicija'), 80);
}

export function ucitajTemu() {
	primijeniTemu(jestTamna());
}
