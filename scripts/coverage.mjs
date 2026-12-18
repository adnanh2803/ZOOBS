#!/usr/bin/env node
/**
 * Coverage gate: answers "is the law fully mapped?" with a number.
 *
 * Enumerates the numbered tačke of the penalty articles straight from the frozen
 * source, applies the 35/2026 overlay (deleted tačke, added articles), and diffs
 * against the authored data. Exits non-zero while any tačka is unmapped, so it can
 * gate CI (see .github/workflows/data-check.yml).
 *
 * Enumeration walks the article's lines and accepts a new tačka only when its
 * number advances (1 < 1a < 1b < 2 < 9a < 10). That ordering rule is what
 * separates a real tačka from an inline cross-reference that happens to start a
 * line, e.g. "... člana 120. i čl. 122.;" wrapping into "21) ...".
 *
 * Usage: node scripts/coverage.mjs [--json]
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const SOURCE = 'docs/zobs-2024-02-kaznene.md';
const OVERLAY = 'docs/zobs-2026-35-26-overlay.json';
const DATA_DIR = 'src/lib/data/prekrsaji';

/** Articles whose tačke are enumerated for map coverage. */
const ARTICLES = ['232', '233', '234', '234a', '235', '236', '237', '238', '239'];

/**
 * Number of numbered tačke each article contains, counted from the frozen source
 * with the 35/2026 overlay applied (čl. 235 tač. 1a–1c deleted; čl. 234b and 235a
 * added). The numbering skips values the law itself skips: čl. 232 has no 6 and
 * no 9, čl. 233 has no 20, čl. 236 has no 26, čl. 238 has no 27. 266 in total.
 */
const OCEKIVANO = {
	'232': 8,
	'233': 23,
	'234': 29,
	'234a': 12,
	'234b': 1,
	'235': 42,
	'235a': 3,
	'236': 34,
	'237': 35,
	'238': 45,
	'239': 34
};

/** Splits the sanction MD into { article -> [broj] } of its numbered tačke. */
function enumerate(md) {
	const lines = md.split('\n');
	const out = new Map();
	let clan = null;
	let aktivno = false;

	for (let i = 0; i < lines.length; i++) {
		const line = lines[i];
		const clanMatch = line.match(/^Član\s+(\d+[a-z]?)\.\s*$/);
		if (clanMatch) {
			clan = clanMatch[1];
			aktivno = ARTICLES.includes(clan);
			if (aktivno && !out.has(clan)) out.set(clan, []);
			continue;
		}
		if (!aktivno) continue;

		// A paragraph marker closes the current tačka and ends the tačka list of
		// this article unless another list follows (handled by clearing aktivno
		// only at the next Član, so later lists are still collected).
		if (/^\(\d+\)\s/.test(line)) continue;

		const tackaMatch = line.match(/^(\d+[a-z]?)\)\s/);
		if (!tackaMatch) continue;

		const broj = tackaMatch[1];

		// A cross-reference inside running text ("... člana 120. i čl. 122.;"
		// followed by a new line "21) vozač...") looks identical to a new tačka.
		// Ordering within the article is the discriminator: numbering only grows,
		// where 1a/1b, 9a, 14a, 16a, 35a count as later than their base number.
		const lista = out.get(clan);
		if (!lista) continue;
		const zadnji = lista[lista.length - 1];
		if (zadnji !== undefined && !jeKasniji(broj, zadnji)) continue;

		lista.push(broj);
	}
	return out;
}

/** Compares "1" < "1a" < "1b" < "2" < "9a" < "10". */
function jeKasniji(a, b) {
	const ra = a.match(/^(\d+)([a-z]?)$/);
	const rb = b.match(/^(\d+)([a-z]?)$/);
	if (!ra || !rb) return false;
	const na = Number(ra[1]);
	const nb = Number(rb[1]);
	if (na !== nb) return na > nb;
	return (ra[2] || '').localeCompare(rb[2] || '') > 0;
}

const overlay = JSON.parse(readFileSync(OVERLAY, 'utf8'));
const md = readFileSync(SOURCE, 'utf8');
const expected = enumerate(md);

// Apply the overlay: drop tačke the amendment deleted.
for (const [clan, del] of Object.entries(overlay.brise ?? {})) {
	const list = expected.get(clan);
	if (!list) continue;
	const remove = new Set(del.tacke);
	expected.set(clan, list.filter((b) => !remove.has(b)));
}
// Articles added wholesale by the amendment are enumerated from the overlay's
// own tačka count for the penalty articles (their text lives in the 35/2026
// PDF, not in the frozen MD). Articles added outside čl. 232–239 (čl. 42a) are
// not part of this tačka inventory.
for (const [clan, add] of Object.entries(overlay.dodaje ?? {})) {
	if (!add.tacke) continue;
	const list = [];
	for (let i = 1; i <= add.tacke; i++) list.push(String(i));
	expected.set(clan, list);
}

// Authored data.
const authored = new Set();
for (const file of readdirSync(DATA_DIR)) {
	if (!file.endsWith('.json')) continue;
	const clan = file.replace('.json', '');
	const data = JSON.parse(readFileSync(join(DATA_DIR, file), 'utf8'));
	for (const t of data.tacke ?? []) authored.add(`${clan}-${t.broj}`);
}

let total = 0;
let missing = 0;
let drift = 0;
const rows = [];
for (const clan of [...expected.keys()].sort((a, b) => Number(a.replace(/\D/g, '')) - Number(b.replace(/\D/g, '')))) {
	const ids = (expected.get(clan) ?? []).map((b) => `${clan}-${b}`);
	const absent = ids.filter((id) => !authored.has(id));
	const have = ids.length - absent.length;
	total += ids.length;
	missing += absent.length;

	// The parser must find exactly the verified inventory. Any drift means the
	// parser missed an item or the law text changed, and a "100 %" from a broken
	// parser would be worse than a red build — so drift fails the run too.
	const ocekivano = OCEKIVANO[clan];
	if (ocekivano !== undefined && ocekivano !== ids.length) drift++;
	const napomena = ocekivano !== undefined && ocekivano !== ids.length
		? `  ⚠ parsirano ${ids.length}, očekivano ${ocekivano}; u podacima a ne u izvoru: ${
				[...authored]
					.filter((id) => id.startsWith(`${clan}-`))
					.filter((id) => !ids.includes(id))
					.join(', ') || '—'
			}; u izvoru a ne u podacima: ${absent.join(', ') || '—'}`
		: '';

	rows.push({ clan, expected: ids.length, mapped: have, absent, napomena });
}

const mapped = total - missing;
const pct = total === 0 ? 0 : Math.round((mapped / total) * 100);

if (process.argv.includes('--json')) {
	console.log(JSON.stringify({ total, mapped, missing, pct, rows }, null, 2));
} else {
	console.log(`${'Član'.padEnd(8)}${'tačaka'.padStart(8)}${'mapirano'.padStart(10)}`);
	for (const r of rows) {
		const flag = r.absent.length ? `  manjka: ${r.absent.join(', ')}` : '';
		console.log(
			`${r.clan.padEnd(8)}${String(r.expected).padStart(8)}${String(r.mapped).padStart(10)}${flag}${r.napomena}`
		);
	}
	console.log('');
	console.log(`Ukupno: ${mapped} / ${total} tačaka mapirano (${pct}%)`);
}

if (drift > 0) {
	console.error(`\nINVENTAR SE NE SLAŽE: ${drift} član(ova) ima drugačiji broj tačaka od potvrđenog.`);
	console.error('Provjeri da li se izvorni tekst promijenio; ako nije, ispravi parser ili OCEKIVANO.');
	process.exit(2);
}

if (missing > 0) {
	console.error(`\nNEPOTPUNO: ${missing} tačaka nije u aplikaciji.`);
	process.exit(1);
}
console.log('POTPUNO: sve tačke kaznenih odredaba su mapirane.');