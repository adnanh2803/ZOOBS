import { base } from '$app/paths';

/** Must match the law pages cache route in vite.config.ts. */
const KES_ZAKONA = 'zakon';

async function dohvati(url: string): Promise<Response | null> {
	try {
		const odgovor = await fetch(url);
		if (odgovor.ok) return odgovor;
	} catch {
		// try the .html file below
	}
	try {
		// Some static hosts serve a prerendered page only as "<path>.html".
		const odgovor = await fetch(`${url}.html`);
		if (odgovor.ok) return odgovor;
	} catch {
		// nothing to cache
	}
	return null;
}

/**
 * Saves a law page's HTML in the service worker's cache on its first visit so
 * the page can be opened offline later: the section index and every article
 * visited stay readable without a connection. The service worker serves a
 * navigation to a cached law page from this cache (vite.config.ts).
 */
export async function sacuvajZakonStranicu(putanja: string): Promise<void> {
	if (typeof navigator === 'undefined' || !navigator.onLine) return;
	if (!('caches' in window)) return;
	try {
		const url = `${base}${putanja}`;
		const kes = await caches.open(KES_ZAKONA);
		if (await kes.match(url)) return;
		const odgovor = await dohvati(url);
		if (odgovor) await kes.put(url, odgovor);
	} catch {
		// Dev server or a host without the prerendered file: the text still
		// works from the app bundle, only this page's URL is not cached.
	}
}
