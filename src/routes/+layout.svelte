<script lang="ts">
	import '../app.css';
	import { base } from '$app/paths';
	import { page } from '$app/state';
	import { Button } from '$lib/components/ui/button';
	import favicon from '$lib/assets/favicon.svg';
	import { onMount } from 'svelte';
	import {
		BookOpen,
		ChartColumn,
		Download,
		LayoutGrid,
		MapPin,
		Moon,
		RefreshCw,
		Search,
		Siren,
		Sun
	} from '@lucide/svelte';
	import { tamnaTema, primijeniTemu, ucitajTemu } from '$lib/tema';
	import { ucitajSacuvane } from '$lib/sacuvano';
	import { ucitajSkorePretrage } from '$lib/pretrage';
	import KantonSheet from '$lib/components/KantonSheet.svelte';
	import { nadjiKanton } from '$lib/kantoni';
	import { odabraniKanton, ucitajKanton } from '$lib/kantonskiIzbor';

	let { children } = $props();
	let installEvt = $state<(Event & { prompt: () => Promise<void> }) | null>(null);
	let novaVerzija = $state(false);
	let osvjezava = $state(false);
	let kantonOtvoren = $state(false);
	let izabraniKanton = $derived(nadjiKanton($odabraniKanton));
	let azurirajSW: ((reloadPage?: boolean) => Promise<void>) | undefined;
	let swRegistracija: ServiceWorkerRegistration | undefined;
	let prethodniY = 0;
	let zadnjaPutanja = '';

	const kartice = [
		{
			href: `${base}/`,
			naziv: 'Pretraga',
			ikona: Search,
			poklapa: (p: string) => p === '/' || p.startsWith('/prekrsaj')
		},
		{
			href: `${base}/kategorije`,
			naziv: 'Kategorije',
			ikona: LayoutGrid,
			poklapa: (p: string) => p.startsWith('/kategorije')
		},
		{
			href: `${base}/pokrivenost`,
			naziv: 'Pokrivenost',
			ikona: ChartColumn,
			poklapa: (p: string) => p.startsWith('/pokrivenost')
		},
		{
			href: `${base}/zakon`,
			naziv: 'Zakon',
			ikona: BookOpen,
			poklapa: (p: string) => p.startsWith('/zakon') || p.startsWith('/izmjene')
		}
	];

	const putanja = $derived(page.url.pathname.slice(base.length) || '/');

	// A new page starts with the top bar visible again.
	$effect(() => {
		if (putanja === zadnjaPutanja) return;
		zadnjaPutanja = putanja;
		document.getElementById('vrh')?.classList.remove('sakriven');
		prethodniY = window.scrollY;
	});

	onMount(() => {
		ucitajTemu();
		ucitajSacuvane();
		ucitajSkorePretrage();
		ucitajKanton();
		const vrh = document.getElementById('vrh');
		prethodniY = window.scrollY;
		// Hide the top bar while scrolling down, bring it back on the first
		// upward scroll or at the top of the page.
		window.addEventListener(
			'scroll',
			() => {
				if (!vrh) return;
				const y = Math.max(0, window.scrollY);
				const delta = y - prethodniY;
				prethodniY = y;
				if (y <= 40) {
					vrh.classList.remove('sakriven');
					return;
				}
				if (delta > 4) vrh.classList.add('sakriven');
				else if (delta < -4) vrh.classList.remove('sakriven');
			},
			{ passive: true }
		);
		window.addEventListener('beforeinstallprompt', (e) => {
			e.preventDefault();
			installEvt = e as Event & { prompt: () => Promise<void> };
		});
		if ('serviceWorker' in navigator) {
			import('virtual:pwa-register')
				.then(({ registerSW }) => {
					azurirajSW = registerSW({
						immediate: true,
						onNeedRefresh() {
							novaVerzija = true;
						},
						onRegisteredSW(_url, registracija) {
							swRegistracija = registracija;
						}
					});
				})
				.catch(() => {
					// Offline unavailable (e.g. dev server) — app still works online.
				});

			// Installed PWAs stay open for days, so look for a new version when the
			// app returns to the screen and once an hour while it is open.
			document.addEventListener('visibilitychange', () => {
				if (document.visibilityState === 'visible') swRegistracija?.update().catch(() => {});
			});
			window.setInterval(() => swRegistracija?.update().catch(() => {}), 60 * 60 * 1000);
		}
	});

	async function osvjezi() {
		if (osvjezava) return;
		osvjezava = true;
		navigator.serviceWorker.addEventListener(
			'controllerchange',
			() => window.location.reload(),
			{ once: true }
		);
		await azurirajSW?.(true);
		// Reload even if this browser keeps the old worker in control.
		window.setTimeout(() => window.location.reload(), 2500);
	}

	async function installApp() {
		if (!installEvt) return;
		await installEvt.prompt();
		installEvt = null;
	}
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<link rel="manifest" href="{base}/manifest.webmanifest" />
	<link rel="apple-touch-icon" href="{base}/icons/icon-180.png" />
	<meta name="mobile-web-app-capable" content="yes" />
	<meta name="apple-mobile-web-app-capable" content="yes" />
	<meta name="apple-mobile-web-app-status-bar-style" content="default" />
	<title>Saobraćajni priručnik BiH — brza pretraga prekršaja</title>
	<meta
		name="description"
		content="Brza pretraga prekršaja iz Zakona o osnovama sigurnosti saobraćaja na putevima u BiH za policijske službenike."
	/>
</svelte:head>

<div class="min-h-screen bg-background text-foreground">
	<div id="vrh" class="vrh sticky top-0 z-30">
		<header id="safari-gore" class="border-b border-border bg-background">
			<div class="mx-auto flex h-14 max-w-5xl items-center gap-2 px-4">
			<a href="{base}/" class="flex min-w-0 items-center gap-2">
				<span
					class="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground"
				>
					<Siren size={18} aria-hidden="true" />
				</span>
				<span class="truncate text-base font-bold lg:hidden">ZOBS BiH</span>
				<span class="hidden truncate text-base font-bold lg:inline"
					>Saobraćajni priručnik BiH</span
				>
			</a>

			<nav class="ml-auto hidden items-center gap-1 md:flex" aria-label="Glavna navigacija">
				{#each kartice as k}
					{@const Ikona = k.ikona}
					{@const aktivna = k.poklapa(putanja)}
					<Button
						variant={aktivna ? 'secondary' : 'ghost'}
						size="sm"
						href={k.href}
						aria-current={aktivna ? 'page' : undefined}
						class={aktivna ? 'text-foreground' : 'text-muted-foreground'}
					>
						<Ikona size={18} aria-hidden="true" />
						{k.naziv}
					</Button>
				{/each}
			</nav>

			<div class="ml-auto flex shrink-0 items-center gap-1 md:ml-0">
				<Button
					variant="outline"
					size="sm"
					class="h-11 shrink-0 gap-1 px-2"
					onclick={() => (kantonOtvoren = true)}
					aria-label={izabraniKanton
						? `Odaberi kanton (${izabraniKanton.naziv})`
						: 'Odaberi kanton'}
				>
					<MapPin size={16} aria-hidden="true" />
					{izabraniKanton ? izabraniKanton.kratica : 'BiH'}
				</Button>
				<Button
					variant="ghost"
					size="icon"
					onclick={() => primijeniTemu(!$tamnaTema)}
					aria-pressed={$tamnaTema}
					aria-label={$tamnaTema ? 'Prebaci na svijetlu temu' : 'Prebaci na tamnu temu'}
				>
					{#if $tamnaTema}
						<Sun aria-hidden="true" />
					{:else}
						<Moon aria-hidden="true" />
					{/if}
				</Button>
			</div>
		</div>
	</header>

	<nav
		class="navigacija-preglednik border-b border-border bg-background"
		aria-label="Glavna navigacija"
	>
		<div class="mx-auto grid max-w-3xl grid-cols-4 px-2">
			{#each kartice as k}
				{@const Ikona = k.ikona}
				{@const aktivna = k.poklapa(putanja)}
				<a
					href={k.href}
					aria-current={aktivna ? 'page' : undefined}
					class="flex h-14 flex-col items-center justify-center gap-0.5 px-1 text-[13px] font-medium {aktivna
						? 'text-primary'
						: 'text-muted-foreground'}"
				>
					<Ikona size={20} aria-hidden="true" />
					{k.naziv}
				</a>
			{/each}
		</div>
	</nav>

	{#if novaVerzija}
		<div
			role="status"
			aria-live="polite"
			class="border-b border-warning-border bg-warning-bg text-warning"
		>
			<div class="mx-auto flex max-w-5xl flex-wrap items-center gap-x-2 gap-y-1 px-4 py-2">
				<p class="flex min-w-0 flex-1 items-center gap-2 text-sm font-semibold">
					<RefreshCw size={18} class="shrink-0" aria-hidden="true" />
					<span>Nova verzija je dostupna.</span>
				</p>
				<Button size="sm" class="h-11 shrink-0" onclick={osvjezi} disabled={osvjezava}>
					{osvjezava ? 'Osvježavam…' : 'Osvježi'}
				</Button>
				<Button
					variant="ghost"
					class="h-11 shrink-0 text-warning hover:bg-warning/10 hover:text-warning"
					onclick={() => (novaVerzija = false)}
				>
					Kasnije
				</Button>
			</div>
		</div>
	{/if}
	</div>

	<main class="aplikacija-odmak mx-auto w-full max-w-3xl px-4 py-5 pb-6 md:pb-10">
		{@render children()}

		<footer class="mt-10 space-y-2 border-t border-border pt-4 text-xs text-muted-foreground">
			<p>
				Pravna napomena: aplikacija služi kao pomoćno sredstvo za brzo pronalaženje propisa. U
				slučaju neslaganja, mjerodavan je tekst objavljen u „Službenom glasniku Bosne i
				Hercegovine“.
			</p>
			<p>
				Izvor:
				<a
					class="text-primary underline"
					href="https://www.parlament.ba/law/LawDetails?lawId=1218"
					target="_blank"
					rel="noreferrer">Parlamentarna skupština BiH, lawId=1218</a
				>. Posljednja provjerena izmjena: 35/2026.
			</p>
			{#if installEvt}
				<p>
					<Button variant="outline" size="sm" onclick={installApp}>
						<Download aria-hidden="true" />
						Instaliraj aplikaciju (offline)
					</Button>
				</p>
			{/if}
		</footer>
	</main>

	<nav
		id="safari-dolje"
		class="navigacija-aplikacija fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background pb-[env(safe-area-inset-bottom)]"
		aria-label="Glavna navigacija"
	>
		<div class="mx-auto grid max-w-3xl grid-cols-4">
			{#each kartice as k}
				{@const Ikona = k.ikona}
				{@const aktivna = k.poklapa(putanja)}
				<a
					href={k.href}
					aria-current={aktivna ? 'page' : undefined}
					class="flex min-h-14 flex-col items-center justify-center gap-0.5 px-1 py-2 text-[13px] font-medium {aktivna
						? 'text-primary'
						: 'text-muted-foreground'}"
				>
					<Ikona size={22} aria-hidden="true" />
					{k.naziv}
				</a>
			{/each}
		</div>
	</nav>

	<KantonSheet bind:otvoren={kantonOtvoren} />
</div>
