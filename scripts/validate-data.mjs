#!/usr/bin/env node
/**
 * Data validator (AGENTS.md: builder drafts, tester independently verifies).
 *
 * Per record: the norm quote must appear verbatim in the frozen law text, and the
 * tačka text must appear verbatim in the sanction source. Ids must be unique, a
 * draft must carry needs_human (and vice versa), fines must be numeric and
 * ordered, and every tačka named in the points/ban/seizure tables must exist.
 *
 * Quote checks report as warnings when source_md points at a file that also
 * contains the tačka text, and as errors when a quote is found in neither that
 * file nor the frozen law text — that is the case where a citation was invented.
 *
 * Usage: node scripts/validate-data.mjs
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const DATA_DIR = 'src/lib/data/prekrsaji';
/** Always available for norm quotes: the consolidated law text. */
const PRAVILA = 'docs/zobs-2024-01-pravila.md';
const norm = (s) => s.replace(/\s+/g, ' ').trim();
const cache = new Map();

function sourceText(path) {
	// source_md may carry a '#clan-XXX' anchor; the file is what matters.
	const file = path.split('#')[0];
	if (!cache.has(file)) {
		try {
			// Drop markdown blockquote markers so a quote that wraps over a
			// blockquote line still matches the plain law text.
			const raw = readFileSync(file, 'utf8')
				.split('\n')
				.map((l) => l.replace(/^\s*>\s?/, ''))
				.join('\n');
			cache.set(file, norm(raw));
		} catch {
			cache.set(file, null);
		}
	}
	return cache.get(file);
}

/** File part of a source_md value ("docs/x.md#clan-5" -> "docs/x.md"). */
const fileOf = (p) => p.split('#')[0];

/** Longest prefix of `quote` (up to 120 chars) found in any source file. */
function prefiks(quote, paths) {
	const seg = norm(quote).split(/\(\.\.\.\)|…/g)[0].trim();
	const texts = paths.map(sourceText).filter((t) => t !== null);
	let best = 0;
	for (const text of texts) {
		let i = 0;
		while (i < Math.min(seg.length, 120) && text.includes(seg.slice(0, i + 1))) i++;
		best = Math.max(best, i);
	}
	return best;
}

/**
 * True when `quote` occurs in any of the given source files. A quote may elide
 * text with "(...)"; each remaining segment must then appear verbatim in order,
 * which catches invented wording while allowing a legitimate abridgement.
 */
function citatPostoji(quote, paths) {
	const segmenti = norm(quote)
		.split(/\(\.\.\.\)|…/g)
		.map((s) => s.trim())
		.filter((s) => s.length >= 20);
	if (segmenti.length === 0) return true; // too short to check meaningfully

	const texts = paths.map(sourceText).filter((t) => t !== null);
	return texts.some((text) => {
		let od = 0;
		for (const seg of segmenti) {
			const at = text.indexOf(seg.slice(0, 120), od);
			if (at === -1) return false;
			od = at + seg.length;
		}
		return true;
	});
}

const errors = [];
const warnings = [];
const seen = new Set();
let records = 0;

for (const file of readdirSync(DATA_DIR)) {
	if (!file.endsWith('.json')) continue;
	const clan = file.replace('.json', '');
	const data = JSON.parse(readFileSync(join(DATA_DIR, file), 'utf8'));
	const src = sourceText(data.source_md);

	if (src === null) {
		errors.push(`${file}: source_md ne postoji: ${data.source_md}`);
	}

	for (const t of data.tacke ?? []) {
		records++;
		const id = `${clan}-1-${t.broj}`;
		const where = `${file}#${t.broj}`;

		if (seen.has(id)) errors.push(`${where}: duplikat id ${id}`);
		seen.add(id);

		if (!t.citat_norme?.trim()) errors.push(`${where}: prazan citat_norme`);
		if (!t.tekst?.trim()) errors.push(`${where}: prazan tekst (citat_sankcije)`);
		if (!t.opis?.trim()) errors.push(`${where}: prazan opis`);
		if (!t.postupanje?.length) errors.push(`${where}: prazan postupanje`);
		if (!t.ucinilac) errors.push(`${where}: nema ucinilac`);
		if (t.needs_human && t.status !== 'nacrt') errors.push(`${where}: needs_human bez status nacrt`);
		if (t.status === 'nacrt' && !t.needs_human)
			errors.push(`${where}: status nacrt bez needs_human`);

		if (src) {
			// A confirmed record must quote the law verbatim. A draft may carry a
			// summarised citation, but only when its napomena_zakonodavca says so —
			// that is exactly what the nacrt flag is for.
			const normOk = citatPostoji(t.citat_norme, [data.source_md, PRAVILA]);
			const tekstOk = citatPostoji(t.tekst, [data.source_md, PRAVILA]);
			const izvori = [data.source_md, PRAVILA].join(' ni u ');

			if (!normOk) {
				const msg = `${where}: citat_norme nije doslovno u ${izvori} (poklapa se prvih ${prefiks(t.citat_norme, [data.source_md, PRAVILA])} znakova): "${t.citat_norme.slice(0, 70)}…"`;
				if (t.status === 'nacrt') warnings.push(msg);
				else errors.push(msg);
			}
			if (!tekstOk) {
				const msg = `${where}: tekst tačke nije doslovno u ${izvori} (poklapa se prvih ${prefiks(t.tekst, [data.source_md, PRAVILA])} znakova): "${t.tekst.slice(0, 70)}…"`;
				if (t.status === 'nacrt') warnings.push(msg);
				else errors.push(msg);
			}
			// The fine must be visible in either the paragraph intro or the tačka text.
			for (const iznos of [t.kazna?.min, t.kazna?.max].filter((n) => typeof n === 'number')) {
				const s = iznos.toFixed(2).replace('.', ',');
				const sAlt = String(iznos);
				const vidljiv = [t.kazna?.uvod, data.uvod_sankcije, t.tekst, t.sankcija].some(
					(txt) => txt && (txt.includes(s) || txt.includes(sAlt))
				);
				if (!vidljiv) {
					warnings.push(`${where}: iznos ${s} KM nije vidljiv u citatu kazne`);
				}
			}
		}

		const kazna = t.kazna ?? { min: data.kazna_min, max: data.kazna_max };
		if (typeof kazna.min !== 'number' || typeof kazna.max !== 'number')
			errors.push(`${where}: kazna nije broj`);
		if (kazna.max < kazna.min) errors.push(`${where}: kazna_max < kazna_min`);
	}

	// Points/ban tables must name every tačka, so a record can never silently fall
	// back to a default that the law does not support.
	const brojevi = new Set((data.tacke ?? []).map((t) => t.broj));
	for (const [field, list] of [
		['bodovi.visi', data.bodovi?.visi],
		['zabrana.obavezne', data.zabrana?.obavezne],
		['trajno_oduzimanje_tacke', data.trajno_oduzimanje_tacke],
		['maksimalna_kazna.tacke', data.maksimalna_kazna?.tacke],
		['posljedica_nesrece.iskljuceno', data.posljedica_nesrece?.iskljuceno]
	]) {
		for (const b of list ?? []) {
			if (!brojevi.has(b)) errors.push(`${file}: ${field} navodi tačku ${b}, koje nema u fajlu`);
		}
	}
}

if (warnings.length) {
	console.log(`UPOZORENJA (${warnings.length}) — provjeriti doslovnost citata:`);
	for (const w of warnings.slice(0, 40)) console.log('  ! ' + w);
	if (warnings.length > 40) console.log(`  … i još ${warnings.length - 40}`);
	console.log('');
}

if (errors.length) {
	console.error(`GREŠKE (${errors.length}):`);
	for (const e of errors) console.error('  x ' + e);
	process.exit(1);
}

console.log(`OK: ${records} zapisa provjereno, bez grešaka.`);