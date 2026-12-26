import { rangUpita } from './lib/search';
import {
	jeKanton,
	nadjiKanton,
	stavkeZaPrekrsaj,
	type KantonalnaStavka
} from './lib/kantoni';
import type { Violation } from './lib/types';

/**
 * Cloudflare Worker for the published app: serves the built static site and
 * exposes the grounded "Pitaj" endpoint. The Worker keeps the AI binding
 * server-side, so no API key ever reaches the browser.
 *
 * Workers AI free plan: 10,000 Neurons per day (resets 00:00 UTC, roughly a
 * few hundred short answers). When the quota is spent or the call fails, the
 * endpoint answers 503 and the app keeps working without the assistant.
 */

const MODEL = '@cf/meta/llama-3.1-8b-instruct-fp8-fast';
const MAX_UPIT = 300;
const MIN_UPIT = 2;
/** How many matching records the model sees as its only allowed source. */
const NAJ_VISE_IZVORA = 5;

interface AiBinding {
	run(model: string, inputs: Record<string, unknown>): Promise<unknown>;
}

interface Env {
	ASSETS: { fetch(request: Request): Promise<Response> };
	AI?: AiBinding;
}

const GRESKA_NEDOSTUPNO = 'nedostupno';

const UPUTSTVO = `Ti si pomoćnik u aplikaciji ZOOBS — saobraćajnom priručniku za policijske službenike u Bosni i Hercegovini (ZOBS, Zakon o osnovama sigurnosti saobraćaja na putevima).

Odgovaraš ISKLJUČIVO na osnovu zapisa iz priručnika koji su priloženi u poruci korisnika. Poštuj ova pravila bez izuzetka:
1. Ne izmišljaj kazne, bodove, zabrane, članove zakona ni brojeve stavova/tačaka. Koristi samo podatke navedene u zapisima.
2. Kad navodiš zapis, označi ga brojem u uglastim zagradama, npr. [1].
3. Ako zapisi ne sadrže odgovor, odgovori tačno: „Nema podatka u priručniku.“
4. Ako zapis ima oznaku Nacrt, upozori da je to nacrt i da treba provjeriti prije primjene.
5. Ne računaj iznose koji nisu navedeni u zapisima (npr. zbir kazni, umanjenja).
6. Piši na bosanskom jeziku, kratko i jasno: 2 do 4 rečenice, običan tekst bez Markdown naslova i lista. Kada zapis navodi kaznu, bodove ili zabranu, navedi ih.
7. Ne pominji proces, modele ni da si AI osim ako korisnik to izričito pita.
8. Ako su priloženi KANTONALNI ZAPISI, oni važe samo za navedeni kanton. Označi ih kao kantonalne ([K1], [K2]…) i reci da važe na području tog kantona; ne mijenjaju ZOBS kaznu i ne smiju se stapati s njome. Ako nema kantonalnih zapisa, kanton ne pominji.`;

function iznos(min: number, max: number): string {
	return min === max ? `${min} KM` : `${min}–${max} KM`;
}

/** One cantonal entry, as text the model may quote (labelled K1, K2, …). */
function opisKantonalneStavke(s: KantonalnaStavka, redni: number, kantonNaziv: string): string {
	const redovi = [
		`[K${redni}] KANTONALNO (${kantonNaziv}) — ${s.naslov} (${s.odredba})`,
		`Opis: ${s.opis}`,
		`Citat: „${s.citat}“`
	];
	if (s.kazna) redovi.push(`Kantonalna kazna: ${iznos(s.kazna.min, s.kazna.max)} (${s.kazna.odredba})`);
	if (s.status === 'nacrt') {
		redovi.push(
			`STATUS: NACRT — nije potvrđeno.${s.napomena_zakonodavca ? ` Napomena: ${s.napomena_zakonodavca}` : ''}`
		);
	}
	return redovi.join('\n');
}

/** One matching record, as plain text the model may quote from. */
function opisZapisa(v: Violation, redni: number): string {
	const redovi = [
		`[${redni}] ${v.naziv}`,
		`Kategorija: ${v.kategorija}`,
		`Norma: ${v.clan_norme}`,
		`Sankcija: ${v.clan_sankcije}`,
		`Učinilac: ${v.ucinilac}`,
		`Kazna: ${iznos(v.kazna_min, v.kazna_max)}`
	];
	if (v.kazne?.length) {
		redovi.push(
			`Kazne po učiniocu: ${v.kazne.map((k) => `${k.ucinilac} ${iznos(k.min, k.max)}`).join('; ')}`
		);
	}
	redovi.push(`Bodovi: ${v.bodovi}`, `Zabrana: ${v.zabrana}`);
	if (v.zatvor && v.zatvor !== 'ne') redovi.push(`Zatvor: ${v.zatvor}`);
	if (v.posljedica_nesrece) {
		const p = v.posljedica_nesrece;
		redovi.push(
			`Uz saobraćajnu nezgodu (${p.clan}): ${iznos(p.kazna_min, p.kazna_max)}, ${p.bodovi} boda, zabrana ${p.zabrana}`
		);
	}
	if (v.trajno_oduzimanje) redovi.push(`Trajno oduzimanje vozila: ${v.trajno_oduzimanje}`);
	if (v.maksimalna_kazna) redovi.push(`Maksimalna kazna: ${v.maksimalna_kazna}`);
	if (v.opis) redovi.push(`Opis: ${v.opis}`);
	if (v.status === 'nacrt') {
		redovi.push(
			`STATUS: NACRT — nije potvrđeno.${v.napomena_zakonodavca ? ` Napomena: ${v.napomena_zakonodavca}` : ''}`
		);
	}
	return redovi.join('\n');
}

function json(podaci: unknown, status = 200): Response {
	return new Response(JSON.stringify(podaci), {
		status,
		headers: {
			'Content-Type': 'application/json; charset=utf-8',
			'Cache-Control': 'no-store'
		}
	});
}

/** The model's answer as text, whether it returns `response` or chat choices. */
function tekstOdgovora(rezultat: unknown): string {
	if (typeof rezultat === 'string') return rezultat;
	if (!rezultat || typeof rezultat !== 'object') return '';
	const r = rezultat as { response?: unknown; choices?: { message?: { content?: unknown } }[] };
	if (typeof r.response === 'string') return r.response;
	const izbor = r.choices?.[0]?.message?.content;
	return typeof izbor === 'string' ? izbor : '';
}

async function odgovoriNaPitanje(env: Env, upit: string, kanton = ''): Promise<Response> {
	// Retrieval happens in code with the app's own search (diacritics, synonyms,
	// numeric brackets, article queries); the model never chooses the records.
	const nadjeni = rangUpita(upit, NAJ_VISE_IZVORA);
	if (nadjeni.length === 0) return json({ nema: true });
	if (!env.AI) return json({ greska: GRESKA_NEDOSTUPNO }, 503);

	const zapisi = nadjeni.map((v, i) => opisZapisa(v, i + 1)).join('\n\n');

	// Cantonal entries only for the selected canton and only for the retrieved
	// offences; they are labelled separately so the model cannot merge them with
	// the state ZOBS fine.
	const kantonNaziv = kanton ? (nadjiKanton(kanton)?.naziv ?? '') : '';
	const kantonalne: KantonalnaStavka[] = [];
	if (kanton) {
		const vidjeni = new Set<string>();
		for (const v of nadjeni) {
			for (const s of stavkeZaPrekrsaj(kanton, v.id)) {
				if (vidjeni.has(s.id)) continue;
				vidjeni.add(s.id);
				kantonalne.push(s);
			}
		}
	}
	const kantonalniDeo = kantonalne.length
		? `\n\nKantonalni zapisi (važe samo za ${kantonNaziv}):\n\n${kantonalne
				.map((s, i) => opisKantonalneStavke(s, i + 1, kantonNaziv))
				.join('\n\n')}`
		: '';

	// The drafts are known here, so the warning is asked for explicitly rather
	// than left to the model to notice in the record text.
	const nacrti = nadjeni
		.map((v, i) => (v.status === 'nacrt' ? `[${i + 1}]` : null))
		.filter((x): x is string => x !== null);
	const nacrtiK = kantonalne
		.map((s, i) => (s.status === 'nacrt' ? `[K${i + 1}]` : null))
		.filter((x): x is string => x !== null);
	const sviNacrti = [...nacrti, ...nacrtiK];
	const upozorenjeNacrt = sviNacrti.length
		? `\n\nVAŽNO: ${sviNacrti.join(', ')} ${sviNacrti.length > 1 ? 'su označeni' : 'je označen'} kao NACRT (nije pravno potvrđeno). U odgovoru obavezno napomeni da je to nacrt i da ga treba provjeriti prije primjene.`
		: '';
	try {
		const rezultat = await env.AI.run(MODEL, {
			messages: [
				{ role: 'system', content: UPUTSTVO },
				{
					role: 'user',
					content: `Pitanje: ${upit}\n\nZapisi iz priručnika:\n\n${zapisi}${kantonalniDeo}${upozorenjeNacrt}`
				}
			],
			temperature: 0.2,
			max_tokens: 220
		});
		const odgovor = tekstOdgovora(rezultat).trim();
		if (!odgovor) return json({ greska: GRESKA_NEDOSTUPNO }, 503);
		if (kantonalne.length) {
			return json({
				odgovor,
				izvori: nadjeni.map((v) => v.id),
				kanton,
				kantonalniIzvori: kantonalne.map((s) => ({ id: s.id, naslov: s.naslov }))
			});
		}
		return json({ odgovor, izvori: nadjeni.map((v) => v.id) });
	} catch {
		// Quota spent, model unavailable or a network error at the binding.
		return json({ greska: GRESKA_NEDOSTUPNO }, 503);
	}
}

export default {
	async fetch(request: Request, env: Env): Promise<Response> {
		const url = new URL(request.url);
		if (url.pathname === '/api/pitaj') {
			if (request.method !== 'POST') return json({ greska: 'metod' }, 405);
			let tijelo: unknown;
			try {
				tijelo = await request.json();
			} catch {
				return json({ greska: 'neispravan_upit' }, 400);
			}
			const upit =
				tijelo && typeof tijelo === 'object' && 'upit' in tijelo
					? String((tijelo as { upit: unknown }).upit ?? '')
							.trim()
							.replace(/\s+/g, ' ')
					: '';
			const kanton =
				tijelo && typeof tijelo === 'object' && 'kanton' in tijelo
					? String((tijelo as { kanton: unknown }).kanton ?? '')
					: '';
			if (upit.length < MIN_UPIT || upit.length > MAX_UPIT) {
				return json({ greska: 'neispravan_upit' }, 400);
			}
			return odgovoriNaPitanje(env, upit, jeKanton(kanton) ? kanton : '');
		}
		if (url.pathname.startsWith('/api/')) return json({ greska: 'nepoznato' }, 404);
		return env.ASSETS.fetch(request);
	}
};
