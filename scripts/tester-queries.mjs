import { chromium } from 'playwright';

// Tester pass (AGENTS.md): police queries must return the correct hits.
// CHROME_PATH overrides the browser binary (CI and non-Windows use the bundled one).
//
// Numeric queries resolve by bracket, and the law itself makes some brackets
// overlap (see docs/zobs-2024-03-primjena.md §E), so those expect the right record
// first rather than a single hit.
const cases = [
	// [query, expectedFirstId|null, minCount, maxCount]
	['mobitel', '235a-1-1', 1, 6],
	['obijesna', '234b-1-1', 1, 6],
	['odbijanje', '234a-1-10', 1, 6],
	['1.6 promila', '234a-1-4', 1, 1],
	['0.9 promila', '235-1-26', 1, 1],
	['0.5 promila', '235-1-27', 1, 3],
	['3 promila', '234a-1-4', 1, 1],
	['brzina 25 preko', '235-1-3', 1, 3],
	['brzina 15 preko', '238-1-7a', 1, 5],
	['pojas', '235a-1-3', 1, 6],
	['kaciga', '237-1-15', 1, 6],
	['crveno svjetlo', '235-1-5', 1, 8],
	['član 234a', '234a-1-1', 12, 12],
	['235 tačka 6', '235-1-6', 1, 1],
	['čl. 236 st. 1 t. 1', '236-1-1', 1, 1],
	['član 999', null, 0, 0]
];

const launch = process.env.CHROME_PATH
	? { executablePath: process.env.CHROME_PATH }
	: {};
const browser = await chromium.launch(launch);
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' });

// Expand the result list so every hit is countable.
async function expand() {
	for (let i = 0; i < 20; i++) {
		const more = page.getByRole('button', { name: /Prikaži još/ });
		if ((await more.count()) === 0) break;
		await more.first().click();
		await page.waitForTimeout(150);
	}
}

let fail = 0;
for (const [q, expectedId, min, max] of cases) {
	await page.getByLabel('Pretraga prekršaja').fill(q);
	await page.waitForTimeout(400);
	await expand();
	const links = await page.locator('ul li a').evaluateAll((els) =>
		els.map((e) => e.getAttribute('href') ?? '')
	);
	const n = links.length;
	const first = links[0] ?? '';
	const okCount = n >= min && n <= max;
	const okId = expectedId === null || first.endsWith(`/prekrsaj/${expectedId}`);
	const ok = okCount && okId;
	if (!ok) fail++;
	console.log(
		ok ? 'PASS' : 'FAIL',
		JSON.stringify(q),
		'->',
		n,
		'hit(s) ::',
		first.split('/').pop() ?? '-',
		expectedId ? `(očekivano ${expectedId})` : ''
	);
}

await browser.close();
if (fail > 0) process.exit(1);
console.log('all tester queries passed');