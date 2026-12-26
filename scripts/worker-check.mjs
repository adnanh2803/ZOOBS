import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

/**
 * Checks the Worker's grounded-answer path without any network or quota: it
 * imports the bundle Wrangler produces during `deploy --dry-run` and calls the
 * fetch handler with a fake AI binding that records the prompt and returns a
 * canned answer.
 *
 * What it protects: the records the model is allowed to see (retrieval), the
 * rule that no records means no model call, the ids returned to the app, and the
 * input validation. Run it after the dry-run build:
 *
 *   npx --yes wrangler@4 deploy --dry-run --outdir /tmp/wrangler-out
 *   WORKER_DIR=/tmp/wrangler-out node scripts/worker-check.mjs
 */
const dir = process.env.WORKER_DIR ?? '/tmp/wrangler-out';
const fajl = readdirSync(dir)
	.filter((f) => f.endsWith('.js'))
	.sort((a, b) => statSync(join(dir, b)).size - statSync(join(dir, a)).size)[0];
if (!fajl) {
	console.error(`Nema .js bundle-a u ${dir} — pokreni prvo wrangler deploy --dry-run --outdir ${dir}`);
	process.exit(1);
}

const worker = (await import(pathToFileURL(join(dir, fajl)).href)).default;

let passed = 0;
const failed = [];
function check(name, cond, detalj = '') {
	if (cond) {
		passed++;
		console.log('PASS', name);
	} else {
		failed.push(name);
		console.log('FAIL', name, detalj ? `:: ${detalj}` : '');
	}
}

const ASSETS = {
	async fetch() {
		return new Response('asset', { status: 200 });
	}
};

/** Fake Workers AI: records the prompt, answers with a fixed string. */
function ai() {
	const pozivi = [];
	return {
		pozivi,
		binding: {
			async run(model, inputs) {
				pozivi.push({ model, inputs });
				return { response: 'Odgovor iz zapisa [1].' };
			}
		}
	};
}

async function pitaj(env, upit, kanton) {
	const tijelo = { upit };
	if (kanton !== undefined) tijelo.kanton = kanton;
	const res = await worker.fetch(
		new Request('https://zoobs.example/api/pitaj', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(tijelo)
		}),
		env
	);
	return { status: res.status, body: await res.json() };
}

// --- Retrieval and grounding ------------------------------------------------
{
	const { pozivi, binding } = ai();
	const r = await pitaj({ ASSETS, AI: binding }, 'kolika je kazna za vožnju bez kacige');
	check('in-scope question answers', r.status === 200 && typeof r.body.odgovor === 'string', r.status);
	check('returns the source record ids', Array.isArray(r.body.izvori) && r.body.izvori.length > 0);
	check('source is the helmet offence', (r.body.izvori ?? []).includes('237-1-15'), String(r.body.izvori));
	check('calls the model once', pozivi.length === 1);
	const prompt = JSON.stringify(pozivi[0]?.inputs?.messages ?? []);
	check('prompt carries the retrieved record', prompt.includes('zaštitne kacige'));
	check('prompt forbids inventing law', prompt.includes('Ne izmišljaj kazne'));
	check(
		'prompt requires the no-data answer',
		prompt.includes('Nema podatka u priručniku'),
		'rule 3'
	);
}

// A numeric police query resolves to its bracket, not to a title search.
{
	const { pozivi, binding } = ai();
	const r = await pitaj({ ASSETS, AI: binding }, '0.9 promila');
	check('0.9 promila answers', r.status === 200, r.status);
	check('0.9 promila source', (r.body.izvori ?? []).includes('235-1-26'), String(r.body.izvori));
	check('0.9 promila called the model', pozivi.length === 1);
}

// A citation inside a sentence goes to that article's records.
{
	const { binding } = ai();
	const r = await pitaj({ ASSETS, AI: binding }, 'šta kaže član 235 o alkoholu');
	check('article citation answers', r.status === 200, r.status);
	check(
		'article citation stays in čl. 235',
		(r.body.izvori ?? []).length > 0 && r.body.izvori.every((id) => id.startsWith('235-')),
		String(r.body.izvori)
	);
}

// Nothing matched: no model call, no invented answer.
{
	const { pozivi, binding } = ai();
	const r = await pitaj({ ASSETS, AI: binding }, 'kako se kalibriše mikroskop');
	check('out-of-scope question says no data', r.status === 200 && r.body.nema === true, r.status);
	check('out-of-scope question never calls the model', pozivi.length === 0, `${pozivi.length} calls`);
	check('no-data answer carries no sources', r.body.izvori === undefined);
}

// Draft records are named in the prompt so the model must flag them.
{
	const { pozivi, binding } = ai();
	const r = await pitaj({ ASSETS, AI: binding }, 'alkohol 0,5 promila');
	check('draft query answers', r.status === 200, r.status);
	check('draft query returns draft records', (r.body.izvori ?? []).length > 0, String(r.body.izvori));
	const prompt = JSON.stringify(pozivi[0]?.inputs?.messages ?? []);
	check('prompt carries the draft status', prompt.includes('STATUS: NACRT'));
	check('prompt asks to flag drafts explicitly', prompt.includes('VAŽNO'));
}

// --- Cantonal layer (Kanton Sarajevo) --------------------------------------
{
	const { pozivi, binding } = ai();
	const r = await pitaj(
		{ ASSETS, AI: binding },
		'radnja vozilom bez prethodne provjere sigurnosti',
		'ks'
	);
	check('canton question answers', r.status === 200 && typeof r.body.odgovor === 'string', r.status);
	check('canton answer names the canton', r.body.kanton === 'ks', JSON.stringify(r.body));
	check(
		'cantonal source is returned',
		(r.body.kantonalniIzvori ?? []).some((x) => x.id === 'ks-zousks-33-1'),
		JSON.stringify(r.body.kantonalniIzvori)
	);
	const prompt = JSON.stringify(pozivi[0]?.inputs?.messages ?? []);
	check('prompt carries the cantonal entry', prompt.includes('KANTONALNO (Kanton Sarajevo)'));
	check(
		'prompt tells the model cantonal rules are separate',
		prompt.includes('ne mijenjaju ZOBS kaznu')
	);
}
{
	const { pozivi, binding } = ai();
	const r = await pitaj(
		{ ASSETS, AI: binding },
		'radnja vozilom bez prethodne provjere sigurnosti'
	);
	check('without a canton no cantonal sources', r.body.kantonalniIzvori === undefined);
	const prompt = JSON.stringify(pozivi[0]?.inputs?.messages ?? []);
	check('without a canton the prompt has no cantonal block', !prompt.includes('KANTONALNO'));
}
{
	// An unknown canton degrades to the state ZOBS answer instead of failing.
	const { binding } = ai();
	const r = await pitaj({ ASSETS, AI: binding }, 'vožnja bez kacige', 'nepostojeci');
	check('unknown canton still answers', r.status === 200 && r.body.nema !== true, r.status);
	check('unknown canton returns no cantonal sources', r.body.kantonalniIzvori === undefined);
}

// --- Failure modes ----------------------------------------------------------
{
	// A record matched but the AI binding is missing (preview, misconfiguration).
	const r = await pitaj({ ASSETS }, 'vožnja bez kacige');
	check('missing AI binding answers 503', r.status === 503, r.status);
	check('503 names the reason', r.body.greska === 'nedostupno', JSON.stringify(r.body));
}
{
	// Quota spent / model error at the binding.
	const r = await pitaj(
		{
			ASSETS,
			AI: {
				async run() {
					throw new Error('quota exceeded');
				}
			}
		},
		'vožnja bez kacige'
	);
	check('AI error answers 503', r.status === 503 && r.body.greska === 'nedostupno', r.status);
}
{
	// An empty model reply must not become an answer.
	const r = await pitaj({ ASSETS, AI: { run: async () => ({ response: '   ' }) } }, 'vožnja bez kacige');
	check('empty model reply answers 503', r.status === 503, r.status);
}

// --- Input handling ---------------------------------------------------------
{
	const { pozivi, binding } = ai();
	const res = await worker.fetch(
		new Request('https://zoobs.example/api/pitaj', { method: 'GET' }),
		{ ASSETS, AI: binding }
	);
	check('GET is rejected', res.status === 405, res.status);
}
{
	const res = await pitaj({ ASSETS }, 'a');
	check('a one-character question is rejected', res.status === 400, res.status);
}
{
	const res = await pitaj({ ASSETS }, 'x'.repeat(301));
	check('an over-long question is rejected', res.status === 400, res.status);
}
{
	const { pozivi, binding } = ai();
	const res = await worker.fetch(
		new Request('https://zoobs.example/api/pitaj', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: 'not json'
		}),
		{ ASSETS, AI: binding }
	);
	check('malformed JSON is rejected', res.status === 400, res.status);
	check('malformed JSON never calls the model', pozivi.length === 0);
}
{
	// Static assets and unknown API paths.
	const res = await worker.fetch(new Request('https://zoobs.example/zakon/235'), { ASSETS });
	check('non-API requests reach the assets', (await res.text()) === 'asset');
	const res2 = await worker.fetch(new Request('https://zoobs.example/api/other'), { ASSETS });
	check('unknown API path answers 404 JSON', res2.status === 404, res2.status);
}

console.log(`\n${passed} worker checks passed, ${failed.length} failed`);
if (failed.length) {
	console.log('Failed: ' + failed.join('; '));
	process.exit(1);
}
