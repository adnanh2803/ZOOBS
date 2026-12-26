import { base } from '$app/paths';
import { findViolation } from '$lib/data';
import { jeKanton } from '$lib/kantoni';
import type { Violation } from '$lib/types';

/**
 * Client for the "Pitaj" assistant. The question goes to the Cloudflare Worker
 * at /api/pitaj (same origin on the published app); on static hosts the route
 * does not exist and the result is `nedostupno`.
 */
export type Ishod =
	| {
			vrsta: 'odgovor';
			odgovor: string;
			izvori: Violation[];
			kantonId: string;
			kantonalniIzvori: { id: string; naslov: string }[];
	  }
	| { vrsta: 'nema' }
	| { vrsta: 'nedostupno' }
	| { vrsta: 'greska' };

const MAX_UPIT = 300;
const MIN_UPIT = 2;
const VRIJEME_CEKANJA = 20000;

export async function pitaj(upit: string, kanton = ''): Promise<Ishod> {
	const q = upit.trim().replace(/\s+/g, ' ');
	if (q.length < MIN_UPIT || q.length > MAX_UPIT) return { vrsta: 'greska' };
	if (typeof navigator !== 'undefined' && navigator.onLine === false) return { vrsta: 'nedostupno' };

	const kontroler = new AbortController();
	const tajmer = setTimeout(() => kontroler.abort(), VRIJEME_CEKANJA);
	try {
		const res = await fetch(`${base}/api/pitaj`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ upit: q, kanton: jeKanton(kanton) ? kanton : '' }),
			signal: kontroler.signal
		});
		// 404/405: static host without the Worker; 503: quota spent or AI down.
		if (!res.ok) return res.status === 400 ? { vrsta: 'greska' } : { vrsta: 'nedostupno' };
		const tip = res.headers.get('content-type') ?? '';
		if (!tip.includes('application/json')) return { vrsta: 'nedostupno' };
		const podaci = (await res.json()) as {
			odgovor?: unknown;
			izvori?: unknown;
			nema?: unknown;
			kanton?: unknown;
			kantonalniIzvori?: unknown;
		};
		if (podaci.nema) return { vrsta: 'nema' };
		if (typeof podaci.odgovor !== 'string' || !podaci.odgovor.trim()) return { vrsta: 'greska' };
		const idjevi = Array.isArray(podaci.izvori)
			? podaci.izvori.filter((x): x is string => typeof x === 'string')
			: [];
		const izvori = idjevi
			.map((id) => findViolation(id))
			.filter((v): v is Violation => Boolean(v));
		const kantonId = typeof podaci.kanton === 'string' && jeKanton(podaci.kanton) ? podaci.kanton : '';
		const kantonalniIzvori = Array.isArray(podaci.kantonalniIzvori)
			? podaci.kantonalniIzvori
					.filter(
						(x): x is { id: string; naslov: string } =>
							Boolean(x) &&
							typeof x === 'object' &&
							typeof (x as { id?: unknown }).id === 'string' &&
							typeof (x as { naslov?: unknown }).naslov === 'string'
					)
					.map((x) => ({ id: x.id, naslov: x.naslov }))
			: [];
		return { vrsta: 'odgovor', odgovor: podaci.odgovor.trim(), izvori, kantonId, kantonalniIzvori };
	} catch {
		// Offline, aborted after 20 s, or the endpoint is unreachable.
		return { vrsta: 'nedostupno' };
	} finally {
		clearTimeout(tajmer);
	}
}
