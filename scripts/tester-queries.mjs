import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';

// Golden police-query corpus (scripts/qa-queries.json).
// Every case must return exactly the expected number of hits, with the expected
// first record. The corpus is the regression net for search scoring, citations
// and numeric brackets.
//
// Serve the built site first (node scripts/serve-build.mjs 4173) or a dev server
// and set BASE_URL; CHROME_PATH overrides the browser binary.
const BASE = (process.env.BASE_URL ?? 'http://localhost:4173').replace(/\/$/, '');
const raw = JSON.parse(readFileSync('scripts/qa-queries.json', 'utf8'));
const cases = Array.isArray(raw) ? raw : raw.cases;

const launch = process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {};
const browser = await chromium.launch(launch);
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
await page.goto(`${BASE}/`, { waitUntil: 'load' });
await page.waitForSelector('input[aria-label="Pretraga prekršaja"]');

async function readResults() {
	return page.evaluate(() => {
		const p = [...document.querySelectorAll('main p')].find((el) =>
			/^\d+ rezultata/.test(el.textContent.trim())
		);
		const count = p ? Number(p.textContent.trim().split(' ')[0]) : -1;
		let first = null;
		const ul = p?.nextElementSibling;
		if (ul && ul.tagName === 'UL') {
			const a = ul.querySelector('a[href*="/prekrsaj/"]');
			first = a ? a.getAttribute('href').split('/').pop() : null;
		}
		return { count, first };
	});
}

const input = page.getByLabel('Pretraga prekršaja');
let fail = 0;

for (const c of cases) {
	await input.fill(c.q);
	await page.waitForTimeout(40);
	const { count, first } = await readResults();
	const okCount = count === c.count;
	const okFirst = (c.first ?? null) === first;
	const ok = okCount && okFirst;
	if (!ok) {
		fail++;
		console.log(
			'FAIL',
			JSON.stringify(c.q),
			'->',
			count,
			'hit(s), first:',
			first ?? '-',
			`(expected ${c.count}, ${c.first ?? '-'})`
		);
	} else {
		console.log('PASS', JSON.stringify(c.q), '->', count, 'hit(s) ::', first ?? '-');
	}
}

await browser.close();
if (fail > 0) process.exit(1);
console.log(`all ${cases.length} tester queries passed`);
