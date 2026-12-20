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
		Moon,
		Search,
		Siren,
		Sun
	} from '@lucide/svelte';
	import { tamnaTema, primijeniTemu, ucitajTemu } from '$lib/tema';

	let { children } = $props();
	let installEvt = $state<(Event & { prompt: () => Promise<void> }) | null>(null);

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

	onMount(() => {
		ucitajTemu();
		window.addEventListener('beforeinstallprompt', (e) => {
			e.preventDefault();
			installEvt = e as Event & { prompt: () => Promise<void> };
		});
		if ('serviceWorker' in navigator) {
			navigator.serviceWorker.register(`${base}/sw.js`).catch(() => {
				// Offline unavailable (e.g. dev server) — app still works online.
			});
		}
	});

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
	<header
		id="safari-gore"
		class="sticky top-0 z-30 border-b border-border bg-background"
	>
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

			<Button
				variant="ghost"
				size="icon"
				class="ml-auto md:ml-0"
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
	</header>

	<main class="mx-auto w-full max-w-3xl px-4 py-5 pb-24 md:pb-10">
		{@render children()}

		<footer class="mt-10 space-y-2 border-t border-border pt-4 text-xs text-muted-foreground">
			<p>
				Pravna napomena: aplikacija služi kao pomoćno sredstvo za brzo pronalaženje propisa. U
				slučaju neslaganja, mjerodavan je tekst objavljen u „Službenom glasniku Bosne i
				Hercegovine“.
			</p>
			<p>Izvor: Parlamentarna skupština BiH, lawId=1218. Posljednja provjerena izmjena: 35/2026.</p>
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
		class="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background pb-[env(safe-area-inset-bottom)] md:hidden"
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
</div>
