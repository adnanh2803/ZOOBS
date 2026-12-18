<script lang="ts">
	import { base } from '$app/paths';
	import { goto } from '$app/navigation';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import { Input } from '$lib/components/ui/input';
	import { podijeliTekst, pretraziZakon, zakon, nadjiClan } from '$lib/zakon';
	import { sacuvajZakonStranicu } from '$lib/offline';

	let upit = $state('');
	let pogoci = $derived(pretraziZakon(upit));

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
	<div>
		<h1 class="text-2xl font-bold tracking-tight">{zakon.naslov}</h1>
		<p class="mt-1 text-sm text-muted-foreground">
			{zakon.verzija} · {zakon.clanovi.length} članova u {zakon.odsjeci.length} odsjeka
		</p>
	</div>

	{#if !online}
		<Card.Root class="border-amber-500 bg-amber-50 dark:border-amber-400 dark:bg-amber-950/40">
			<Card.Content class="p-4 text-sm text-amber-950 dark:text-amber-100">
				<p class="font-bold">📴 Offline</p>
				<p class="mt-1">
					Nema internet veze. Članovi koje ste već otvorili ostaju čitljivi iz sačuvanog
					teksta; članovi koje još niste otvorili dostupni su kad se veza vrati.
				</p>
			</Card.Content>
		</Card.Root>
	{/if}

	<Input
		bind:value={upit}
		type="search"
		placeholder="Pretraži tekst zakona… npr. saobracaj, sigurnosni pojas"
		aria-label="Pretraži tekst zakona"
		class="h-12 text-base"
	/>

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
								class="block space-y-1 rounded-xl bg-card p-4 text-sm text-card-foreground ring-1 ring-foreground/10 transition-colors hover:ring-primary"
							>
								<span class="flex items-center justify-between gap-2">
									<span class="text-base font-semibold">Član {p.broj}.</span>
									{#if p.naziv}
										<span class="truncate text-xs text-muted-foreground">{p.naziv}</span>
									{/if}
								</span>
								<span class="block text-sm text-muted-foreground">
									{#each podijeliTekst(p.isjecak, upit) as dio}{#if dio.pogodak}<mark
												class="rounded bg-amber-200 px-0.5 text-slate-900 dark:bg-amber-300 dark:text-slate-950">{dio.tekst}</mark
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
					⚠️ Tekst je preuzet iz neslužbenog prečišćenog teksta i služi kao pomoćno
					sredstvo. Mjerodavan je tekst objavljen u „Službenom glasniku Bosne i
					Hercegovine“.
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
					<Card.Root class="transition-colors hover:border-primary">
						<Card.Content class="flex items-center justify-between gap-2 p-3">
							<span class="text-sm font-semibold">{o.naslov}</span>
							<Badge variant="secondary" class="shrink-0">{o.clanovi.length}</Badge>
						</Card.Content>
					</Card.Root>
				</a>
			{/each}
		</nav>

		{#each zakon.odsjeci as o}
			<section id={o.id} class="space-y-2 pt-2">
				<h2 class="text-lg font-bold tracking-tight">{o.naslov}</h2>
				<ul class="grid grid-cols-2 gap-2 sm:grid-cols-4">
					{#each o.clanovi as broj}
						<li>
							<a href={`${base}/zakon/${broj}`} class="block">
								<Card.Root class="transition-colors hover:border-primary">
									<Card.Content
										class="flex h-12 items-center justify-between gap-1 p-3 text-sm font-medium"
									>
										<span>Član {broj}.</span>
										{#if nadjiClan(broj)?.izmjena}
											<span
												class="shrink-0 rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-900/60 dark:text-amber-200"
												aria-label="Izmijenjeno 35/2026">35/26</span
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

	<Button variant="link" href="{base}/" class="h-11 px-0">← Nazad na pretragu</Button>
</div>
