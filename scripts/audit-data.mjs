#!/usr/bin/env node
/**
 * Data audit: cross-reference and consistency checks that go beyond
 * validate-data.mjs (which checks quotes and draft flags).
 *
 *  - every article cited by clan_norme / povezano / a sanction override exists
 *    in the law text (including articles added by the 35/2026 overlay)
 *  - paragraph numbers in a norm citation do not exceed the article's paragraphs
 *  - povezano labels are well formed ("Član N.")
 *  - the sanction files cover exactly the penalty articles; ids and aliases resolve
 *  - categories and liable parties come from src/lib/types.ts
 *  - overlay entries are structurally sound and point at existing law text
 *  - scripts/qa-queries.json refers to real record ids
 *
 * Usage: node scripts/audit-data.mjs
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const DATA_DIR = 'src/lib/data/prekrsaji';
const LAW = 'docs/zobs-2024.md';
const OVERLAY = 'docs/zobs-2026-35-26-overlay.json';
const ALIASES = 'src/lib/data/id-aliases.json';
const TYPES = 'src/lib/types.ts';
const QUERIES = 'scripts/qa-queries.json';
const SANKCIONI_CLANOVI = [
	'232',
	'233',
	'234',
	'234a',
	'234b',
	'235',
	'235a',
	'236',
	'237',
	'238',
	'239'
];

const greske = [];
const upozorenja = [];
const err = (m) => greske.push(m);
const warn = (m) => upozorenja.push(m);

const overlay = JSON.parse(readFileSync(OVERLAY, 'utf8'));
const aliasMap = JSON.parse(readFileSync(ALIASES, 'utf8'));

// --- Base law (raw markdown: paragraphs are "(N)" markers at line starts) ---
const lawLines = readFileSync(LAW, 'utf8').split(/\r?\n/);
const kraj = lawLines.findIndex((l) => /^\*+\s*$/.test(l.trim()));
const telo = kraj === -1 ? lawLines : lawLines.slice(0, kraj);

/** article -> { maxStav, linije[] } from the frozen law text. */
const bazni = new Map();
let trenutni = null;
for (const raw of telo) {
	const l = raw.trim();
	const m = l.match(/^Član\s+(\d+[a-z]?)\.$/);
	if (m) {
		trenutni = m[1];
		if (!bazni.has(trenutni)) bazni.set(trenutni, { maxStav: 1, linije: [] });
		continue;
	}
	if (!trenutni) continue;
	const clan = bazni.get(trenutni);
	clan.linije.push(l);
	const p = l.match(/^\((\d+)\)\s/);
	if (p) clan.maxStav = Math.max(clan.maxStav, Number(p[1]));
}

/** Highest paragraph number an article has from overlay paragraphs. */
function najveciStav(paragrafi) {
	let max = Array.isArray(paragrafi) ? paragrafi.length : 0;
	for (const p of paragrafi ?? []) {
		const m = String(p).match(/^\((\d+)\)/);
		if (m) max = Math.max(max, Number(m[1]));
	}
	return max;
}

/** Effective law after 35/2026: article -> highest paragraph number. */
const efektivni = new Map();
for (const [broj, c] of bazni) efektivni.set(broj, c.maxStav);

const izmjena = overlay.izmjena ?? '35/2026';
const jeClanIzmjene = (v) => /^Član \d+\.$/.test(v ?? '');

// --- Overlay checks -------------------------------------------------------
for (const [broj, add] of Object.entries(overlay.dodaje ?? {})) {
	if (bazni.has(broj)) err(`overlay.dodaje.${broj}: član već postoji u osnovnom tekstu`);
	if (!bazni.has(add.iza)) {
		err(`overlay.dodaje.${broj}: član ${add.iza} (iza) ne postoji u osnovnom tekstu`);
	}
	if (!jeClanIzmjene(add.clan_izmjene)) err(`overlay.dodaje.${broj}: loš clan_izmjene`);
	if (!Array.isArray(add.paragrafi) || add.paragrafi.length === 0) {
		err(`overlay.dodaje.${broj}: nema paragrafa`);
	}
	efektivni.set(broj, Math.max(1, najveciStav(add.paragrafi)));
}

for (const [broj, dop] of Object.entries(overlay.dopunjuje ?? {})) {
	if (!bazni.has(broj)) err(`overlay.dopunjuje.${broj}: nema člana u osnovnom tekstu`);
	if (!jeClanIzmjene(dop.clan_izmjene)) err(`overlay.dopunjuje.${broj}: loš clan_izmjene`);
	if (!Array.isArray(dop.paragrafi) || dop.paragrafi.length === 0) {
		err(`overlay.dopunjuje.${broj}: nema paragrafa`);
	}
	efektivni.set(broj, Math.max(efektivni.get(broj) ?? 0, najveciStav(dop.paragrafi)));
}

for (const [broj, del] of Object.entries(overlay.brise ?? {})) {
	const c = bazni.get(broj);
	if (!c) {
		err(`overlay.brise.${broj}: nema člana u osnovnom tekstu`);
		continue;
	}
	if (!jeClanIzmjene(del.clan_izmjene)) err(`overlay.brise.${broj}: loš clan_izmjene`);
	for (const tacka of del.tacke ?? []) {
		const re = new RegExp(`^${tacka}\\)\\s`);
		if (!c.linije.some((l) => re.test(l))) {
			err(`overlay.brise.${broj}: tačka ${tacka} nije nađena u osnovnom tekstu člana`);
		}
	}
}

for (const [broj, iz] of Object.entries(overlay.mijenja ?? {})) {
	const c = bazni.get(broj);
	if (!c) {
		err(`overlay.mijenja.${broj}: nema člana u osnovnom tekstu`);
		continue;
	}
	if (!jeClanIzmjene(iz.clan_izmjene)) err(`overlay.mijenja.${broj}: loš clan_izmjene`);
	if (Array.isArray(iz.stavke) && iz.stavke.length) {
		const postojece = new Set(
			c.linije.map((l) => l.match(/^(\d+[a-z]?)\)\s/)?.[1]).filter(Boolean)
		);
		for (const s of iz.stavke) {
			if (!/^\d+[a-z]?$/.test(s.tacka ?? '')) {
				err(`overlay.mijenja.${broj}: loša oznaka tačke "${s.tacka}"`);
				continue;
			}
			if (s.dodaje_iza) {
				if (!postojece.has(s.tacka) && !postojece.has(s.dodaje_iza)) {
					err(
						`overlay.mijenja.${broj}: tačka ${s.tacka} dodaje se iza nepostojeće ${s.dodaje_iza}`
					);
				}
				postojece.add(s.tacka);
			} else {
				if (!postojece.has(s.tacka)) {
					err(`overlay.mijenja.${broj}: tačka ${s.tacka} nije nađena u osnovnom tekstu člana`);
				}
				if (s.zamjena !== undefined && !String(s.zamjena).trim()) {
					err(`overlay.mijenja.${broj}: prazna zamjena za tačku ${s.tacka}`);
				}
				if (s.iza_rijeci !== undefined && !String(s.iza_rijeci).trim()) {
					err(`overlay.mijenja.${broj}: prazan iza_rijeci za tačku ${s.tacka}`);
				}
			}
		}
	} else if (Array.isArray(iz.paragrafi)) {
		if (!iz.paragrafi.length || iz.paragrafi.some((p) => !String(p).trim())) {
			err(`overlay.mijenja.${broj}: prazan paragraf`);
		}
	} else {
		err(`overlay.mijenja.${broj}: ni stavke ni paragrafi`);
	}
}

// --- Types -----------------------------------------------------------------
const typesSrc = readFileSync(TYPES, 'utf8');
function literalSet(re) {
	const m = typesSrc.match(re);
	if (!m) return new Set();
	return new Set([...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]));
}
const kategorije = literalSet(/export const KATEGORIJE = \[([\s\S]*?)\] as const;/);
const ucinioce = literalSet(/export type Ucinilac =\s*([\s\S]*?);/);
if (kategorije.size === 0) err('Nije moguće pročitati KATEGORIJE iz src/lib/types.ts');
if (ucinioce.size === 0) err('Nije moguće pročitati Ucinilac iz src/lib/types.ts');

// --- Records ---------------------------------------------------------------
/** All article numbers followed by a period in a citation ("Čl. 81. i 82." → 81, 82). */
function brojeviClanova(tekst) {
	const out = new Set();
	for (const m of String(tekst).matchAll(/(\d+[a-z]?)\.(?!\d)/g)) out.add(m[1]);
	return [...out];
}

const fajlovi = readdirSync(DATA_DIR)
	.filter((f) => f.endsWith('.json'))
	.sort();
const stvarniClanovi = new Set(fajlovi.map((f) => f.replace('.json', '')));

for (const c of SANKCIONI_CLANOVI) {
	if (!stvarniClanovi.has(c)) err(`Nedostaje fajl za član ${c}`);
}
for (const c of stvarniClanovi) {
	if (!SANKCIONI_CLANOVI.includes(c)) err(`Neočekivani fajl člana ${c}`);
}

const ids = new Set();
const nazivi = new Map();
let zapisa = 0;
let citata = 0;

for (const file of fajlovi) {
	const clan = file.replace('.json', '');
	const data = JSON.parse(readFileSync(join(DATA_DIR, file), 'utf8'));

	if (String(data.clan) !== clan) err(`${file}: "clan" je ${data.clan}, očekivano ${clan}`);
	if (data.izmjena && data.izmjena !== izmjena) {
		err(`${file}: nepoznata izmjena "${data.izmjena}"`);
	}
	if (
		!Number.isFinite(data.kazna_min) ||
		!Number.isFinite(data.kazna_max) ||
		data.kazna_min < 0 ||
		data.kazna_max < data.kazna_min
	) {
		err(`${file}: neispravan raspon kazne (${data.kazna_min}–${data.kazna_max})`);
	}
	if (!String(data.uvod_sankcije ?? '').trim()) err(`${file}: prazan uvod_sankcije`);
	if (!existsSync(String(data.source_md ?? '').split('#')[0])) {
		err(`${file}: source_md ne postoji: ${data.source_md}`);
	}
	if (Object.prototype.hasOwnProperty.call(overlay.dodaje ?? {}, clan) && data.izmjena !== izmjena) {
		err(`${file}: član je dodat izmjenom ${izmjena}, ali fajl nema "izmjena"`);
	}

	const brojevi = new Set();
	for (const t of data.tacke ?? []) {
		zapisa++;
		const id = `${clan}-1-${t.broj}`;
		if (ids.has(id)) err(`${id}: duplikat id`);
		ids.add(id);
		if (brojevi.has(t.broj)) err(`${file}: duplikat tačke ${t.broj}`);
		brojevi.add(t.broj);

		if (!String(t.naziv ?? '').trim()) err(`${id}: prazan naziv`);
		if (nazivi.has(t.naziv)) {
			warn(`${id}: naziv je već upotrijebljen (${nazivi.get(t.naziv)})`);
		} else {
			nazivi.set(t.naziv, id);
		}

		if (t.izmjena && t.izmjena !== izmjena) {
			err(`${id}: nepoznata izmjena "${t.izmjena}"`);
		}
		if (kategorije.size && !kategorije.has(t.kategorija)) {
			err(`${id}: kategorija "${t.kategorija}" nije u KATEGORIJE`);
		}
		if (ucinioce.size && !ucinioce.has(t.ucinilac)) {
			err(`${id}: učinilac "${t.ucinilac}" nije u tipu Ucinilac`);
		}
		if (t.kazna) {
			if (
				!Number.isFinite(t.kazna.min) ||
				!Number.isFinite(t.kazna.max) ||
				t.kazna.min < 0 ||
				t.kazna.max < t.kazna.min
			) {
				err(`${id}: neispravna vlastita kazna (${t.kazna.min}–${t.kazna.max})`);
			}
		}
		for (const k of t.kazne_dodatno ?? []) {
			if (ucinioce.size && !ucinioce.has(k.ucinilac)) {
				err(`${id}: kazne_dodatno učinilac "${k.ucinilac}" nije u tipu Ucinilac`);
			}
			if (
				!Number.isFinite(k.min) ||
				!Number.isFinite(k.max) ||
				k.min < 0 ||
				k.max < k.min
			) {
				err(`${id}: kazne_dodatno neispravan iznos (${k.min}–${k.max})`);
			}
		}

		// Norm citation.
		const norme = brojeviClanova(t.clan_norme ?? '');
		if (!norme.length) err(`${id}: clan_norme ne navodi nijedan član`);
		for (const b of norme) {
			citata++;
			if (!efektivni.has(b)) err(`${id}: clan_norme upućuje na nepostojeći član ${b}`);
		}
		const stavovi = [...String(t.clan_norme ?? '').matchAll(/\((\d+)\)/g)].map((m) =>
			Number(m[1])
		);
		const maxStav = Math.max(0, ...norme.map((b) => efektivni.get(b) ?? 0));
		for (const s of stavovi) {
			if (s < 1 || s > maxStav) {
				err(
					`${id}: clan_norme traži stav (${s}), a član ${norme.join('/')} ima najviše ${maxStav} stavova`
				);
			}
		}

		// Related articles.
		for (const p of t.povezano ?? []) {
			const m = String(p).match(/^Član (\d+[a-z]?)\.$/);
			if (!m) {
				err(`${id}: povezano "${p}" nije oblika "Član N."`);
				continue;
			}
			if (!efektivni.has(m[1])) err(`${id}: povezano upućuje na nepostojeći član ${m[1]}`);
		}

		// Sanction override (e.g. čl. 234b has a paragraph, not a numbered tačka).
		if (t.sankcija) {
			if (!String(t.sankcija).includes(`Član ${clan}.`)) {
				err(`${id}: sankcija ne pominje Član ${clan}.`);
			}
			for (const b of brojeviClanova(t.sankcija)) {
				if (!efektivni.has(b)) err(`${id}: sankcija upućuje na nepostojeći član ${b}`);
			}
		}
	}
}

// --- Aliases ---------------------------------------------------------------
for (const [key, target] of Object.entries(aliasMap)) {
	if (key.startsWith('$')) continue;
	if (!ids.has(target)) err(`id-aliases: "${key}" → "${target}" ne postoji među zapisima`);
	if (ids.has(key)) err(`id-aliases: ključ "${key}" je i pravi id`);
}

// --- QA query fixture ------------------------------------------------------
if (existsSync(QUERIES)) {
	const raw = JSON.parse(readFileSync(QUERIES, 'utf8'));
	const cases = Array.isArray(raw) ? raw : raw.cases;
	if (!Array.isArray(cases) || cases.length === 0) {
		err(`${QUERIES}: nema slučajeva`);
	} else {
		for (const c of cases) {
			if (typeof c.q !== 'string' || !c.q.trim()) err(`${QUERIES}: prazan upit`);
			if (!Number.isInteger(c.count) || c.count < 0) {
				err(`${QUERIES}: "${c.q}" nema ispravan count`);
			}
			if (c.first && !ids.has(c.first)) {
				err(`${QUERIES}: "${c.q}" očekuje nepostojeći id "${c.first}"`);
			}
			if (c.count === 0 && c.first) {
				err(`${QUERIES}: "${c.q}" ima count 0 ali i prvi id "${c.first}"`);
			}
		}
	}
}

if (upozorenja.length) {
	console.log(`AUDIT UPOZORENJA (${upozorenja.length}):`);
	for (const w of upozorenja) console.log('  ! ' + w);
}

if (greske.length) {
	console.error(`AUDIT GREŠKE (${greske.length}):`);
	for (const g of greske) console.error('  x ' + g);
	process.exit(1);
}

console.log(
	`AUDIT OK: ${zapisa} zapisa, ${bazni.size} članova zakona (${Object.keys(overlay.dodaje ?? {}).length} dodatih 35/2026), ${citata} citata norme provjereno.`
);
