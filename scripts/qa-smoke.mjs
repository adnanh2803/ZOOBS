import { chromium } from 'playwright';

// App smoke tests against the built site (scripts/serve-build.mjs).
// Covers the routes, search deep links, offence and law pages, bookmarks,
// theme persistence, navigation modes, the 404 page, scroll-hide top bar and
// the offline PWA shell.
const BASE = (process.env.BASE_URL ?? 'http://localhost:4173').replace(/\/$/, '');
const launchOpts = process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {};
const browser = await chromium.launch(launchOpts);

let passed = 0;
const failed = [];
async function test(name, fn) {
	try {
		await fn();
		passed++;
		console.log('PASS', name);
	} catch (e) {
		failed.push(name);
		console.log('FAIL', name, '::', e?.message ?? e);
	}
}
const assert = (cond, msg) => {
	if (!cond) throw new Error(msg);
};

async function open(page, path) {
	const res = await page.goto(BASE + path, { waitUntil: 'load' });
	await page.waitForSelector('main');
	// Let the client-side mount (theme, bookmarks, recent searches) settle and
	// put the sticky header back at the top before a test clicks anything.
	await page.waitForTimeout(250);
	await page.evaluate(() => window.scrollTo(0, 0));
	return res;
}

async function readResults(page) {
	return page.evaluate(() => {
		const p = [...document.querySelectorAll('main p')].find((el) =>
			/^\d+ rezultata/.test(el.textContent.trim())
		);
		const count = p ? Number(p.textContent.trim().split(' ')[0]) : -1;
		const a = document.querySelector('ul#rezultati a[href*="/prekrsaj/"]');
		return { count, first: a ? a.getAttribute('href').split('/').pop() : null };
	});
}

// --- Phone, browser mode ---------------------------------------------------
const phone = await browser.newContext({ viewport: { width: 390, height: 844 } });
const p = await phone.newPage();

await test('home renders styled in browser mode with top tabs', async () => {
	await open(p, '/');
	assert((await p.title()).includes('Saobraćajni priručnik BiH'), 'page title');
	await p.getByRole('heading', { level: 1, name: 'Brza pretraga prekršaja' }).waitFor();
	const st = await p.evaluate(() => ({
		bg: getComputedStyle(document.body).backgroundColor,
		top: getComputedStyle(document.querySelector('.navigacija-preglednik')).display,
		bottom: getComputedStyle(document.getElementById('safari-dolje')).display,
		sw: document.documentElement.scrollWidth,
		iw: innerWidth
	}));
	assert(st.bg !== 'rgba(0, 0, 0, 0)', 'stylesheet not applied');
	assert(st.top === 'block', 'top tabs should show in browser');
	assert(st.bottom === 'none', 'bottom bar should be hidden in browser');
	assert(st.sw <= st.iw + 1, `horizontal overflow ${st.sw} > ${st.iw}`);
});

await test('search finds the expected record', async () => {
	await open(p, '/');
	await p.getByLabel('Pretraga prekršaja').fill('0.9 promila');
	await p.waitForTimeout(120);
	const r = await readResults(p);
	assert(r.count === 1 && r.first === '235-1-26', `got ${r.count} / ${r.first}`);
});

await test('search folds diacritics and synonyms', async () => {
	await open(p, '/');
	const input = p.getByLabel('Pretraga prekršaja');
	for (const q of ['zeljeznicki prijelaz', 'željeznički prijelaz']) {
		await input.fill(q);
		await p.waitForTimeout(120);
		const r = await readResults(p);
		assert(r.count === 9 && r.first === '239-1-25', `${q}: got ${r.count} / ${r.first}`);
	}
	await input.fill('kamion');
	await p.waitForTimeout(120);
	assert((await readResults(p)).first === '233-1-3', 'kamion did not find teretno vozilo');
	await input.fill('pola promila');
	await p.waitForTimeout(120);
	assert((await readResults(p)).count === 2, 'pola promila did not parse as 0.5');
});

await test('search clear button empties the field', async () => {
	await open(p, '/');
	const input = p.getByLabel('Pretraga prekršaja');
	await input.fill('kaciga');
	await p.waitForTimeout(120);
	const clear = p.locator('main button[aria-label="Obriši pretragu"]');
	await clear.waitFor();
	await clear.click();
	await p.waitForTimeout(120);
	assert((await input.inputValue()) === '', 'input not cleared');
	assert((await readResults(p)).count === 266, 'full list not restored');
	assert(
		(await p.locator('main button[aria-label="Obriši pretragu"]').count()) === 0,
		'clear stayed'
	);
});

await test('category filter narrows and can be cleared', async () => {
	await open(p, '/');
	assert(
		(await p.locator('main [role="group"] button').count()) === 0,
		'filters should start collapsed'
	);
	await p.locator('main').getByRole('button', { name: 'Filteri' }).click();
	const chip = p.locator('main [role="group"] button', { hasText: 'Alkohol' }).first();
	await chip.click();
	await p.waitForTimeout(120);
	const r = await readResults(p);
	assert(r.count === 9 && r.first === '234a-1-4', `filtered got ${r.count} / ${r.first}`);
	await p.locator('main').getByRole('button', { name: 'Očisti filtere' }).click();
	await p.waitForTimeout(120);
	assert((await readResults(p)).count === 266, 'filters not cleared');
});

await test('empty result offers suggestions and law search', async () => {
	await open(p, '/');
	const input = p.getByLabel('Pretraga prekršaja');
	await input.fill('asdfgh');
	await p.waitForTimeout(120);
	await p.getByText('Nema rezultata').first().waitFor();
	assert((await p.locator('a[href*="/zakon?q=asdfgh"]').count()) === 1, 'law search link missing');
	await p.locator('main').getByRole('button', { name: 'stop', exact: true }).click();
	await p.waitForTimeout(120);
	assert((await input.inputValue()) === 'stop', 'suggestion did not fill the field');
	const r = await readResults(p);
	assert(r.count === 38 && r.first === '235-1-1', `suggestion got ${r.count} / ${r.first}`);
});

await test('deep-linked query can still be edited', async () => {
	await open(p, '/?q=kaciga');
	const input = p.getByLabel('Pretraga prekršaja');
	await p.waitForFunction(
		() => document.querySelector('input[aria-label="Pretraga prekršaja"]')?.value === 'kaciga'
	);
	await input.fill('pojas');
	await p.waitForTimeout(120);
	assert((await input.inputValue()) === 'pojas', 'typing was overwritten by the URL');
	assert((await readResults(p)).count === 6, 'edited query results wrong');
});

await test('law search accepts a query in the address', async () => {
	await open(p, '/zakon?q=pojas');
	const input = p.getByLabel('Pretraži tekst zakona');
	await p.waitForFunction(
		() => document.querySelector('input[aria-label="Pretraži tekst zakona"]')?.value === 'pojas'
	);
	assert((await p.locator('main section ul li').count()) > 0, 'law query gave no hits');
});

await test('offence page shows fine, copy action and source link', async () => {
	await open(p, '/prekrsaj/235-1-26');
	const text = await p.locator('main').innerText();
	assert(text.includes('100–300 KM'), 'fine amount missing');
	assert(await p.getByRole('button', { name: 'Kopiraj za zapisnik' }).isVisible(), 'copy button');
	assert((await p.locator('a[href*="/zakon/174"]').count()) > 0, 'norm link to član 174');
	assert((await p.locator('a[href*="parlament.ba"]').count()) > 0, 'source link missing');
});

await test('bookmark toggle persists and can be removed', async () => {
	await open(p, '/prekrsaj/235-1-26');
	await p.locator('button[aria-label="Sačuvaj prekršaj"]').click();
	await p.locator('button[aria-label="Ukloni prekršaj iz sačuvanih"]').waitFor();
	await p.reload({ waitUntil: 'load' });
	await p.waitForSelector('main');
	assert(
		(await p.locator('button[aria-label="Ukloni prekršaj iz sačuvanih"]').count()) === 1,
		'bookmark lost after reload'
	);
	await open(p, '/');
	await p.getByRole('heading', { name: 'Sačuvano' }).waitFor();
	assert(
		(await p.locator('a[href$="/prekrsaj/235-1-26"]').count()) > 0,
		'bookmarked offence not in Sačuvano'
	);
	await p.locator('button[aria-label^="Ukloni"]').first().click();
	await p.getByRole('heading', { name: 'Sačuvano' }).waitFor({ state: 'detached' });
	await p.reload({ waitUntil: 'load' });
	await p.waitForSelector('main');
	assert(
		(await p.getByRole('heading', { name: 'Sačuvano' }).count()) === 0,
		'removed bookmark came back'
	);
});

await test('recent searches are remembered, rerun and cleared', async () => {
	await open(p, '/');
	await p.evaluate(() => localStorage.removeItem('zoobs-pretrage'));
	await p.reload({ waitUntil: 'load' });
	await p.waitForSelector('main');
	const input = p.getByLabel('Pretraga prekršaja');
	await input.fill('kaciga');
	await input.press('Enter');
	await input.fill('');
	const chip = p
		.locator('section[aria-labelledby="nedavne-pretrage-naslov"] button', { hasText: 'kaciga' })
		.first();
	await chip.waitFor();
	await chip.click();
	await p.waitForTimeout(150);
	const r = await readResults(p);
	assert(r.count === 3 && r.first === '237-1-15', `chip search got ${r.count} / ${r.first}`);
	await input.fill('');
	await p.getByRole('button', { name: 'Obriši nedavne pretrage' }).click();
	await p.getByRole('heading', { name: 'Nedavne pretrage' }).waitFor({ state: 'detached' });
	await p.reload({ waitUntil: 'load' });
	await p.waitForSelector('main');
	assert(
		(await p.getByRole('heading', { name: 'Nedavne pretrage' }).count()) === 0,
		'cleared searches came back'
	);
});

await test('AI assistant answers from records, falls back to search', async () => {
	let posljednjiUpit = null;
	let odgovorApi = {
		status: 200,
		body: {
			odgovor: 'Vožnja bez zakopčane zaštitne kacige kažnjava se sa 50 KM [1].',
			izvori: ['237-1-15']
		}
	};
	await p.route('**/api/pitaj', async (route) => {
		posljednjiUpit = JSON.parse(route.request().postData() ?? '{}').upit ?? null;
		await route.fulfill({
			status: odgovorApi.status,
			contentType: 'application/json',
			body: JSON.stringify(odgovorApi.body)
		});
	});

	// Success: a mocked Worker answer with the source records it used.
	await open(p, '/');
	await p.locator('main').getByRole('button', { name: 'Pitaj AI' }).click();
	const sheet = p.getByRole('dialog', { name: 'Pitaj AI' });
	await sheet.waitFor();
	await sheet.getByLabel('Pitanje za AI pomoćnika').fill('vožnja bez kacige');
	await sheet.getByRole('button', { name: 'Pitaj', exact: true }).click();
	await sheet.getByText('Vožnja bez zakopčane zaštitne kacige kažnjava se sa 50 KM [1].').waitFor();
	assert(posljednjiUpit === 'vožnja bez kacige', `sent ${posljednjiUpit}`);
	assert(
		(await sheet.innerText()).toLowerCase().includes('izvori iz priručnika'),
		'sources heading'
	);
	const izvor = sheet.locator('a[href$="/prekrsaj/237-1-15"]');
	await izvor.waitFor();
	await izvor.click();
	await p.waitForURL(/\/prekrsaj\/237-1-15/);

	// No matching record: the sheet offers to run the same text as a search.
	odgovorApi = { status: 200, body: { nema: true } };
	await open(p, '/');
	await p.locator('main').getByRole('button', { name: 'Pitaj AI' }).click();
	await sheet.waitFor();
	await sheet.getByLabel('Pitanje za AI pomoćnika').fill('kaciga');
	await sheet.getByRole('button', { name: 'Pitaj', exact: true }).click();
	await sheet.getByText('Nema podatka u priručniku').waitFor();
	await sheet.getByRole('button', { name: /Pretraži „kaciga“/ }).click();
	await p.waitForTimeout(150);
	assert((await p.getByLabel('Pretraga prekršaja').inputValue()) === 'kaciga', 'query not filled');
	assert((await readResults(p)).first === '237-1-15', 'fallback search results wrong');

	// Unavailable (503): the sheet explains and still offers the search.
	odgovorApi = { status: 503, body: { greska: 'nedostupno' } };
	await open(p, '/');
	await p.locator('main').getByRole('button', { name: 'Pitaj AI' }).click();
	await sheet.waitFor();
	await sheet.getByLabel('Pitanje za AI pomoćnika').fill('vožnja bez kacige');
	await sheet.getByRole('button', { name: 'Pitaj', exact: true }).click();
	await sheet.getByText('AI pomoćnik trenutno nije dostupan').waitFor();
	await p.keyboard.press('Escape');
	await p.waitForTimeout(150);
	assert((await p.getByRole('dialog').count()) === 0, 'sheet did not close on Escape');

	await p.unrouteAll();
});

await test('AI sheet fits a 390px phone without overflow', async () => {
	await open(p, '/');
	await p.locator('main').getByRole('button', { name: 'Pitaj AI' }).click();
	await p.getByRole('dialog', { name: 'Pitaj AI' }).waitFor();
	const r = await p.evaluate(() => ({
		sw: document.documentElement.scrollWidth,
		iw: innerWidth
	}));
	assert(r.sw <= r.iw + 1, `overflow ${r.sw} > ${r.iw}`);
	await p.keyboard.press('Escape');
});

await test('theme toggle is remembered', async () => {
	await open(p, '/');
	const before = await p.evaluate(() => document.documentElement.classList.contains('dark'));
	await p.locator('header button[aria-label*="temu"]').click();
	await p.waitForTimeout(150);
	const after = await p.evaluate(() => document.documentElement.classList.contains('dark'));
	assert(before !== after, 'theme class did not change');
	await p.reload({ waitUntil: 'load' });
	await p.waitForSelector('main');
	const reloaded = await p.evaluate(() => document.documentElement.classList.contains('dark'));
	assert(reloaded === after, 'theme choice not persisted');
	await p.locator('header button[aria-label*="temu"]').click();
});

await test('law browser searches and marks amendments', async () => {
	await open(p, '/zakon');
	await p.getByLabel('Pretraži tekst zakona').fill('saobracaj');
	await p.waitForTimeout(150);
	assert(
		(await p.locator('main section ul li button').count()) > 0,
		'law search returned no hits'
	);
	await p.locator('main section ul li button').first().click();
	await p.waitForURL(/\/zakon\/\d+[a-z]?/);
	await p.waitForSelector('main mark');
	assert((await p.locator('main mark').count()) > 0, 'search hit not highlighted');

	await open(p, '/zakon/235');
	const text = await p.locator('main').innerText();
	assert(text.includes('Član 235.'), 'article heading');
	assert(text.includes('Izmijenjeno 35/2026'), '35/2026 badge missing');
	assert(text.includes('Brisano 35/2026'), 'deleted paragraph badge missing');
	assert((await p.locator('a[href$="/zakon/235a"]').count()) > 0, 'replacement link missing');
});

await test('secondary pages render', async () => {
	await open(p, '/izmjene');
	await p.getByRole('heading', { level: 1, name: 'Šta je promijenjeno?' }).waitFor();
	await open(p, '/kategorije');
	await p.getByRole('heading', { level: 1, name: 'Kategorije' }).waitFor();
	await open(p, '/pokrivenost');
	await p.getByRole('heading', { level: 1, name: 'Pokrivenost zakona' }).waitFor();
	assert((await p.locator('main').innerText()).includes('266'), 'coverage count missing');
});

await test('unknown route shows the 404 page', async () => {
	const res = await p.goto(`${BASE}/nepostojeca-stranica`, { waitUntil: 'load' });
	assert(res?.status() === 404, `status ${res?.status()}`);
	await p.getByText('Stranica nije pronađena').first().waitFor();
	assert((await p.locator('a[href$="/"]').count()) > 0, 'no link back home');
});

await test('kanton selector layers cantonal rules and persists', async () => {
	await open(p, '/');
	await p.evaluate(() => localStorage.removeItem('zoobs-kanton'));
	await p.reload({ waitUntil: 'load' });
	await p.waitForSelector('main');
	const dugme = p.locator('header button[aria-label^="Odaberi kanton"]');
	await dugme.waitFor();
	assert((await dugme.innerText()).includes('BiH'), 'no-canton label missing');
	await dugme.click();
	const dijalog = p.locator('dialog[aria-label="Odaberi kanton"]');
	await dijalog.waitFor();
	await dijalog.getByRole('button', { name: /^Kanton Sarajevo/ }).click();
	await p.waitForFunction(() => localStorage.getItem('zoobs-kanton') === 'ks');
	assert((await dugme.innerText()).includes('KS'), 'header does not show KS after selection');

	// Offence page: cantonal block is separate from the ZOBS legal basis.
	await open(p, '/prekrsaj/236-1-4');
	await p.getByText('Kantonalno — Kanton Sarajevo', { exact: true }).first().waitFor();
	const tekst = await p.locator('main').innerText();
	assert(tekst.includes('Kantonalna kazna: 50–250 KM'), 'cantonal fine missing');
	assert(
		(await p.locator('a[href="https://ms.ks.gov.ba/node/1434"]').count()) > 0,
		'cantonal official source missing'
	);
	assert(tekst.includes('Pravna osnova'), 'ZOBS legal basis missing');

	// Law article page shows the linked cantonal entry too.
	await open(p, '/zakon/36');
	await p.getByText('Kantonalno — Kanton Sarajevo', { exact: true }).first().waitFor();
	assert(
		(await p.locator('main').innerText()).includes('Radnja vozilom bez prethodne provjere sigurnosti'),
		'cantonal entry missing on law article'
	);

	// Search page: selected canton adds a separate "Kantonalno" result section.
	await open(p, '/');
	await p.getByLabel('Pretraga prekršaja').fill('telefon slušalice');
	await p.waitForTimeout(150);
	await p.locator('#kantonalni-rezultati').waitFor();
	assert(
		(await p.locator('article#ks-zousks-35-5').count()) > 0,
		'cantonal search result missing'
	);

	// Deselect: the cantonal block disappears and ZOBS stays as it was.
	await p.locator('header button[aria-label^="Odaberi kanton"]').click();
	await dijalog.getByRole('button', { name: /^Bez kantona/ }).click();
	await p.waitForFunction(() => !localStorage.getItem('zoobs-kanton'));
	await open(p, '/prekrsaj/236-1-4');
	assert(
		(await p.getByText('Kantonalno — Kanton Sarajevo', { exact: true }).count()) === 0,
		'cantonal block stayed after deselect'
	);
});

await test('kantonal handbook pages list cantons and entries', async () => {
	await open(p, '/kantoni');
	await p.getByRole('heading', { level: 1, name: 'Kantonalni priručnici' }).waitFor();
	assert((await p.locator('main ul li').count()) >= 10, 'not all cantons listed');
	const lista = await p.locator('main').innerText();
	assert(lista.includes('Kanton Sarajevo'), 'KS missing from list');
	assert(lista.includes('Nema unesenih propisa'), 'empty canton state missing');

	await open(p, '/kantoni/ks');
	await p.getByRole('heading', { level: 1, name: 'Kanton Sarajevo' }).waitFor();
	const ks = await p.locator('main').innerText();
	assert(
		ks.includes('Zakon o uređenju saobraćaja na području Kantona Sarajevo'),
		'KS source title missing'
	);
	assert(ks.includes('Radnja vozilom bez prethodne provjere sigurnosti'), 'KS entry missing');
	assert(ks.includes('Kantonalna kazna: 50–250 KM'), 'KS fine missing');
	assert(
		(await p.locator('a[href="https://ms.ks.gov.ba/node/1434"]').count()) > 0,
		'KS source link missing'
	);

	await open(p, '/kantoni/tk');
	await p.getByText('Nema unesenih propisa').first().waitFor();
});

await test('top bar hides on scroll down and returns on scroll up', async () => {
	await open(p, '/');
	await p.evaluate(() => window.scrollTo(0, 500));
	await p.waitForTimeout(350);
	assert(
		await p.evaluate(() => document.getElementById('vrh').classList.contains('sakriven')),
		'top bar did not hide'
	);
	await p.evaluate(() => window.scrollTo(0, 300));
	await p.waitForTimeout(350);
	assert(
		!(await p.evaluate(() => document.getElementById('vrh').classList.contains('sakriven'))),
		'top bar did not return'
	);
});

await test('no horizontal overflow on main pages', async () => {
	for (const path of [
		'/',
		'/prekrsaj/235-1-26',
		'/zakon',
		'/zakon/235',
		'/kategorije',
		'/pokrivenost',
		'/izmjene',
		'/kantoni',
		'/kantoni/ks'
	]) {
		await open(p, path);
		const r = await p.evaluate(() => ({
			sw: document.documentElement.scrollWidth,
			iw: innerWidth
		}));
		assert(r.sw <= r.iw + 1, `${path}: overflow ${r.sw} > ${r.iw}`);
	}
});

await phone.close();

// --- Desktop ---------------------------------------------------------------
const desktop = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const d = await desktop.newPage();

await test('desktop shows header navigation only', async () => {
	await open(d, '/');
	const st = await d.evaluate(() => ({
		headNav: getComputedStyle(document.querySelector('header nav')).display,
		top: getComputedStyle(document.querySelector('.navigacija-preglednik')).display,
		bottom: getComputedStyle(document.getElementById('safari-dolje')).display,
		sw: document.documentElement.scrollWidth,
		iw: innerWidth
	}));
	assert(st.headNav === 'flex', 'header nav hidden');
	assert(st.top === 'none' && st.bottom === 'none', 'phone nav shown on desktop');
	assert(st.sw <= st.iw + 1, `horizontal overflow ${st.sw} > ${st.iw}`);
	await d.locator('header nav a', { hasText: 'Kategorije' }).click();
	await d.waitForURL('**/kategorije');
	await d.getByRole('heading', { level: 1, name: 'Kategorije' }).waitFor();
});

await desktop.close();

// --- Installed app (standalone) -------------------------------------------
const standalone = await browser.newContext({ viewport: { width: 390, height: 844 } });
await standalone.addInitScript(() => {
	try {
		Object.defineProperty(navigator, 'standalone', { get: () => true, configurable: true });
	} catch {
		// ignore
	}
});
const s = await standalone.newPage();

await test('installed app uses the fixed bottom tab bar', async () => {
	await open(s, '/');
	const st = await s.evaluate(() => {
		const top = document.querySelector('.navigacija-preglednik');
		const bottom = document.getElementById('safari-dolje');
		const r = bottom.getBoundingClientRect();
		return {
			cls: document.documentElement.className,
			top: getComputedStyle(top).display,
			bottom: getComputedStyle(bottom).display,
			pos: getComputedStyle(bottom).position,
			bottomEdge: Math.round(r.bottom),
			ih: innerHeight
		};
	});
	assert(st.cls.includes('aplikacija'), 'standalone class missing');
	assert(st.top === 'none', 'top tabs visible in installed app');
	assert(st.bottom === 'block' && st.pos === 'fixed', 'bottom bar not fixed');
	assert(Math.abs(st.bottomEdge - st.ih) <= 2, 'bottom bar not at screen bottom');
	await s.locator('#safari-dolje a', { hasText: 'Zakon' }).click();
	await s.waitForURL(/\/zakon$/);
	await s.getByRole('heading', { level: 1 }).waitFor();
});

await standalone.close();

// --- Offline PWA -----------------------------------------------------------
const offline = await browser.newContext({ viewport: { width: 390, height: 844 } });
const o = await offline.newPage();

await test('visited law article opens offline', async () => {
	await open(o, '/zakon/235');
	const sw = await o.evaluate(() =>
		Promise.race([
			'serviceWorker' in navigator
				? navigator.serviceWorker.ready.then((reg) => (reg.active ? 'ready' : 'no-active'))
				: Promise.resolve('no-sw'),
			new Promise((r) => setTimeout(() => r('timeout'), 15000))
		])
	);
	assert(sw === 'ready', `service worker: ${sw}`);
	await o.reload({ waitUntil: 'load' });
	await o.waitForSelector('main');
	for (let i = 0; i < 3; i++) {
		if (await o.evaluate(() => !!navigator.serviceWorker.controller)) break;
		await o.reload({ waitUntil: 'load' });
		await o.waitForSelector('main');
	}
	assert(await o.evaluate(() => !!navigator.serviceWorker.controller), 'page not controlled by SW');
	await o.waitForTimeout(700);
	await offline.setOffline(true);
	await o.reload({ waitUntil: 'domcontentloaded' });
	await o.waitForSelector('main h1', { timeout: 10000 });
	await o.getByText('Offline').first().waitFor({ timeout: 10000 });
	const text = await o.locator('main').innerText();
	assert(text.includes('Član 235.'), 'offline law text missing');
	assert(text.includes('Offline'), 'offline indicator missing');
	await offline.setOffline(false);
});

await offline.close();

await browser.close();

console.log(`\n${passed} smoke checks passed, ${failed.length} failed`);
if (failed.length) {
	console.log('Failed: ' + failed.join('; '));
	process.exit(1);
}
