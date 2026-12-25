<script lang="ts">
	import { untrack } from 'svelte';
	import { page } from '$app/state';
	import { base } from '$app/paths';
	import { goto } from '$app/navigation';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import { Input } from '$lib/components/ui/input';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import { podijeliTekst, pretraziZakon, zakon, nadjiClan } from '$lib/zakon';
	import { sacuvajZakonStranicu } from '$lib/offline';
	import { ArrowLeft, Search, WifiOff, X } from '@lucide/svelte';

	// The offence search hands a query over as /zakon?q=… when nothing matched.
	// Read on the client (an effect never runs while the page is prerendered).
	let upit = $state('');
	let polje = $state<HTMLInputElement | null>(null);
	let pogoci = $derived(pretraziZakon(upit));

	$effect(() => {
		const uq = page.url.searchParams.get('q');
		untrack(() => {
			if (uq !== null && uq !== upit) upit = uq;
		});
	});

	function ocistiUpit() {
		upit = '';
		polje?.focus();
	}

	let online = $state(true);
	$effect(() => {
		online = navigator.onLine;
		const naVezi = () => (online = true);
		const bezVeze = () => (online = false);
		window.addEventListener('online', naVezi);
		window.addEventListener('offline', bezVeze);
		return () => {
			window.removeEventListener('online', naVezi);
			window.removeEventListener('offline', bezVeze);
		};
	});

	// Cache the section index on its first visit so it opens offline.
	$effect(() => {
		sacuvajZakonStranicu('/zakon');
	});

	function otvori(broj: string, paragraf: number) {
		goto(`${base}/zakon/${broj}?q=${encodeURIComponent(upit.trim())}#p-${paragraf}`);
	}
</script>

<div class="space-y-4">
	<PageHeader
		title={zakon.naslov}
		subtitle={`${zakon.verzija} · ${zakon.clanovi.length} članova u ${zakon.odsjeci.length} odsjeka`}
	/>

	{#if !online}
		<Card.Root class="border border-warning-border bg-warning-bg">
			<Card.Content class="p-4 text-sm text-warning">
				<p class="flex items-center gap-1.5 font-bold">
					<WifiOff size={16} aria-hidden="true" />
					Offline
				</p>
				<p class="mt-1">
					Nema internet veze. Članovi koje ste već otvorili ostaju čitljivi iz sačuvanog
					teksta; članovi koje još niste otvorili dostupni su kad se veza vrati.
				</p>
			</Card.Content>
		</Card.Root>
	{/if}

	<div class="relative">
		<Search
			size={20}
			class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground"
			aria-hidden="true"
		/>
		<Input
			bind:value={upit}
			bind:ref={polje}
			type="search"
			enterkeyhint="search"
			autocapitalize="off"
			autocorrect="off"
			spellcheck={false}
			placeholder="Pretraži tekst zakona… npr. saobracaj, sigurnosni pojas"
			aria-label="Pretraži tekst zakona"
			class="h-12 pr-12 pl-10"
		/>
		{#if upit}
			<Button
				variant="ghost"
				size="icon"
				class="absolute top-1/2 right-1 z-10 -translate-y-1/2 text-muted-foreground"
				onclick={ocistiUpit}
				aria-label="Obriši pretragu zakona"
			>
				<X aria-hidden="true" />
			</Button>
		{/if}
	</div>

	{#if upit.trim()}
		<section class="space-y-2">
			<h2 class="text-lg font-bold tracking-tight">
				{pogoci.length} rezultata u tekstu zakona
			</h2>
			{#if pogoci.length === 0}
				<Card.Root class="border-dashed">
					<Card.Content class="p-4 text-sm">
						Nema rezultata. Pokušajte sa kraćim pojmom ili drugim oblikom riječi.
					</Card.Content>
				</Card.Root>
			{/if}
			<ul class="grid gap-2">
				{#each pogoci as p}
					<li>
						<button
							type="button"
							class="block w-full text-left"
							onclick={() => otvori(p.broj, p.paragraf)}
						>
							<span
								class="block space-y-1 rounded-2xl bg-card p-4 text-sm text-card-foreground ring-1 ring-border transition-colors hover:ring-primary"
							>
								<span class="flex items-center justify-between gap-2">
									<span class="text-base font-semibold">Član {p.broj}.</span>
									{#if p.naziv}
										<span class="truncate text-xs text-muted-foreground">{p.naziv}</span>
									{/if}
								</span>
								<span class="block text-sm text-muted-foreground">
									{#each podijeliTekst(p.isjecak, upit) as dio}{#if dio.pogodak}<mark
												>{dio.tekst}</mark
											>{:else}{dio.tekst}{/if}{/each}
								</span>
							</span>
						</button>
					</li>
				{/each}
			</ul>
		</section>
	{:else}
		<Card.Root class="border-dashed">
			<Card.Content class="space-y-1 p-4 text-xs text-muted-foreground">
				<p>
					Tekst je preuzet iz neslužbenog prečišćenog teksta i služi kao pomoćno sredstvo.
					Mjerodavan je tekst objavljen u „Službenom glasniku Bosne i Hercegovine“.
				</p>
				<p>
					<a class="text-primary underline" href={zakon.izvor} target="_blank" rel="noreferrer"
						>Parlamentarna skupština BiH, lawId=1218</a
					>
					·
					<a
						class="text-primary underline"
						href={zakon.preuzimanje}
						target="_blank"
						rel="noreferrer">Preuzimanje teksta (PDF)</a
					>
				</p>
			</Card.Content>
		</Card.Root>

		<nav class="grid gap-2 sm:grid-cols-2">
			{#each zakon.odsjeci as o}
				<a href={`#${o.id}`} class="block">
					<Card.Root class="transition-colors hover:ring-primary">
						<Card.Content class="flex items-center justify-between gap-2 p-4">
							<span class="text-sm font-semibold">{o.naslov}</span>
							<Badge variant="secondary" class="shrink-0">{o.clanovi.length}</Badge>
						</Card.Content>
					</Card.Root>
				</a>
			{/each}
		</nav>

		{#each zakon.odsjeci as o}
			<section id={o.id} class="scroll-mt-20 space-y-2 pt-2">
				<h2 class="text-lg font-bold tracking-tight">{o.naslov}</h2>
				<ul class="grid grid-cols-2 gap-2 sm:grid-cols-4">
					{#each o.clanovi as broj}
						<li>
							<a href={`${base}/zakon/${broj}`} class="block">
								<Card.Root class="transition-colors hover:ring-primary">
									<Card.Content
										class="flex h-14 items-center justify-between gap-1 p-3 text-sm font-medium"
									>
										<span>Član {broj}.</span>
										{#if nadjiClan(broj)?.izmjena}
											<Badge
												variant="warning"
												class="shrink-0 px-1.5"
												aria-label="Izmijenjeno 35/2026">35/26</Badge
											>
										{/if}
									</Card.Content>
								</Card.Root>
							</a>
						</li>
					{/each}
				</ul>
			</section>
		{/each}
	{/if}

	<Button variant="link" href="{base}/" class="px-0">
		<ArrowLeft aria-hidden="true" />
		Nazad na pretragu
	</Button>
</div>
