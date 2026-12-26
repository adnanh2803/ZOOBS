#!/usr/bin/env node
/**
 * Kantonal data gate: every cantonal entry must quote the frozen cantonal
 * document verbatim, point at a real canton and source, link only existing ZOBS
 * records/articles, and mark uncertain entries as drafts.
 *
 * Usage: node scripts/validate-kantoni.mjs
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const KANTONI_DIR = 'src/lib/data/kantoni';
const KANTONI_TS = 'src/lib/kantoni.ts';
const PREKRSAJI_DIR = 'src/lib/data/prekrsaji';
const LAW = 'docs/zobs-2024.md';
const OVERLAY = 'docs/zobs-2026-35-26-overlay.json';

const norm = (s) =>
	String(s ?? '')
		.replace(/\s+/g, ' ')
		.trim();

const errors = [];
const warnings = [];
const err = (m) => errors.push(m);
const warn = (m) => warnings.push(m);

// --- Known cantons (from the registry, so the two cannot drift) -------------
const kantoniSrc = readFileSync(KANTONI_TS, 'utf8');
const blok = kantoniSrc.match(/export const KANTONI[^=]*=\s*\[([\s\S]*?)\];/);
if (!blok) {
	err(`${KANTONI_TS}: nije pronađen spisak KANTONI`);
}
const kantonIds = new Set([...(blok?.[1] ?? '').matchAll(/id:\s*'([^']+)'/g)].map((m) => m[1]));
if (kantonIds.size === 0) err(`${KANTONI_TS}: KANTONI je prazan`);

// --- ZOBS ids and effective articles (base law + overlay additions) --------
const zobsIds = new Set();
for (const f of readdirSync(PREKRSAJI_DIR).filter((f) => f.endsWith('.json'))) {
	const clan = f.replace('.json', '');
	const data = JSON.parse(readFileSync(join(PREKRSAJI_DIR, f), 'utf8'));
	for (const t of data.tacke ?? []) zobsIds.add(`${clan}-1-${t.broj}`);
}
const overlays = JSON.parse(readFileSync(OVERLAY, 'utf8'));
const clanci = new Set();
for (const linija of readFileSync(LAW, 'utf8').split(/\r?\n/)) {
	const m = linija.trim().match(/^Član\s+(\d+[a-z]?)\.$/);
	if (m) clanci.add(m[1]);
}
for (const b of Object.keys(overlays.dodaje ?? {})) clanci.add(b);

// --- Text cache + verbatim quote matcher ------------------------------------
const cache = new Map();
function dokumentTekst(path) {
	if (!cache.has(path)) {
		try {
			const raw = readFileSync(path, 'utf8')
				.split('\n')
				.map((l) => l.replace(/^\s*>\s?/, ''))
				.join('\n');
			cache.set(path, norm(raw));
		} catch {
			cache.set(path, null);
		}
	}
	return cache.get(path);
}

/** Verbatim check allowing "(...)" / "…" elisions between quote segments. */
function citatPostoji(citat, tekst) {
	const segmenti = norm(citat)
		.split(/\(\.\.\.\)|…/g)
		.map((s) => s.trim())
		.filter((s) => s.length > 0);
	if (segmenti.length === 0) return false;
	let od = 0;
	for (const seg of segmenti) {
		if (seg.length < 12) return false;
		const at = tekst.indexOf(seg, od);
		if (at === -1) return false;
		od = at + seg.length;
	}
	return true;
}

// --- Files ------------------------------------------------------------------
const fajlovi = readdirSync(KANTONI_DIR)
	.filter((f) => f.endsWith('.json'))
	.sort();
const sviIds = new Set();
let ukupno = 0;

for (const file of fajlovi) {
	const kantonIzFajla = file.replace('.json', '');
	const where = `${KANTONI_DIR}/${file}`;
	const data = JSON.parse(readFileSync(join(KANTONI_DIR, file), 'utf8'));

	if (!kantonIds.has(kantonIzFajla)) err(`${where}: nepoznat kanton "${kantonIzFajla}"`);
	if (data.kanton !== kantonIzFajla) err(`${where}: "kanton" je ${data.kanton}, očekivano ${kantonIzFajla}`);

	const izvori = new Map();
	if (!Array.isArray(data.izvori) || data.izvori.length === 0) {
		err(`${where}: nema izvori`);
	}
	for (const izv of data.izvori ?? []) {
		if (!izv.id?.trim()) err(`${where}: izvor bez id`);
		if (izvori.has(izv.id)) err(`${where}: duplikat izvor id "${izv.id}"`);
		izvori.set(izv.id, izv);
		if (!izv.naslov?.trim()) err(`${where}/${izv.id}: prazan naslov`);
		if (!izv.vrsta?.trim()) err(`${where}/${izv.id}: prazna vrsta`);
		if (!izv.glasnik?.trim()) err(`${where}/${izv.id}: prazan glasnik`);
		if (!/^https:\/\//.test(izv.url ?? '')) err(`${where}/${izv.id}: url mora biti https`);
		if (!izv.dokument || !existsSync(izv.dokument)) {
			err(`${where}/${izv.id}: dokument ne postoji: ${izv.dokument}`);
		}
	}

	if (!Array.isArray(data.stavke) || data.stavke.length === 0) {
		err(`${where}: nema stavke`);
	}
	for (const s of data.stavke ?? []) {
		ukupno++;
		const w = `${where}#${s.id ?? '?'}`;
		if (!s.id?.trim()) err(`${w}: prazan id`);
		else if (sviIds.has(s.id)) err(`${w}: duplikat id ${s.id}`);
		else sviIds.add(s.id);

		if (!s.izvor || !izvori.has(s.izvor)) err(`${w}: nepoznat izvor "${s.izvor}"`);
		if (!s.odredba?.trim()) err(`${w}: prazna odredba`);
		if (!s.naslov?.trim()) err(`${w}: prazan naslov`);
		if (!s.opis?.trim()) err(`${w}: prazan opis`);
		if (!s.citat?.trim()) err(`${w}: prazan citat`);
		if (!['pravilo', 'kazna', 'postupak'].includes(s.vrsta)) {
			err(`${w}: vrsta "${s.vrsta}" nije pravilo/kazna/postupak`);
		}
		if (!['potvrđeno', 'nacrt'].includes(s.status)) {
			err(`${w}: status "${s.status}" nije potvrđeno/nacrt`);
		}
		if (s.needs_human && s.status !== 'nacrt') err(`${w}: needs_human bez status nacrt`);
		if (s.status === 'nacrt' && !s.needs_human) err(`${w}: status nacrt bez needs_human`);
		if (s.status === 'nacrt' && !s.napomena_zakonodavca?.trim()) {
			err(`${w}: nacrt bez napomena_zakonodavca`);
		}

		const izv = izvori.get(s.izvor);
		const tekst = izv?.dokument ? dokumentTekst(izv.dokument) : null;
		if (tekst === null) {
			if (izv?.dokument) err(`${w}: ne mogu pročitati ${izv.dokument}`);
		} else if (s.citat && !citatPostoji(s.citat, tekst)) {
			const msg = `${w}: citat nije doslovno u ${izv.dokument}: "${norm(s.citat).slice(0, 70)}…"`;
			if (s.status === 'nacrt') warn(msg);
			else err(msg);
		}

		if (s.kazna) {
			const k = s.kazna;
			if (!Number.isFinite(k.min) || !Number.isFinite(k.max) || k.min < 0 || k.max < k.min) {
				err(`${w}: neispravna kazna (${k.min}–${k.max})`);
			}
			if (!k.odredba?.trim()) err(`${w}: kazna bez odredbe`);
			if (!k.citat?.trim()) err(`${w}: kazna bez citata`);
			if (k.citat && tekst !== null && !citatPostoji(k.citat, tekst)) {
				err(`${w}: citat kazne nije doslovno u ${izv?.dokument}: "${norm(k.citat).slice(0, 70)}…"`);
			}
			if (k.citat) {
				const kt = norm(k.citat);
				for (const n of [k.min, k.max].filter((x) => Number.isFinite(x))) {
					if (!kt.includes(String(n))) err(`${w}: iznos ${n} KM nije vidljiv u citatu kazne`);
				}
			}
		}

		for (const pid of s.prekrsaji ?? []) {
			if (!zobsIds.has(pid)) err(`${w}: povezani prekršaj "${pid}" ne postoji`);
		}
		for (const c of s.clanovi ?? []) {
			if (!clanci.has(String(c))) err(`${w}: povezani član ZOBS "${c}" ne postoji`);
		}
	}
}

if (warnings.length) {
	console.log(`KANTONI UPOZORENJA (${warnings.length}):`);
	for (const w of warnings) console.log('  ! ' + w);
}
if (errors.length) {
	console.error(`KANTONI GREŠKE (${errors.length}):`);
	for (const e of errors) console.error('  x ' + e);
	process.exit(1);
}
console.log(`KANTONI OK: ${fajlovi.length} kanton(a), ${ukupno} kantonalnih stavki provjereno.`);
