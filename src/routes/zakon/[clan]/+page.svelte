<script lang="ts">
	import { base } from '$app/paths';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import KantonalnaStavka from '$lib/components/KantonalnaStavka.svelte';
	import { podijeliTekst } from '$lib/zakon';
	import { sacuvajZakonStranicu } from '$lib/offline';
	import { nadjiKanton, stavkeZaClan } from '$lib/kantoni';
	import { odabraniKanton } from '$lib/kantonskiIzbor';
	import { ArrowLeft, ArrowRight, WifiOff } from '@lucide/svelte';

	let { data } = $props();
	let clan = $derived(data.clan);
	let prethodni = $derived(data.prethodni);
	let sljedeci = $derived(data.sljedeci);
	let dijelovi = $derived(clan.paragrafi.map((p) => podijeliTekst(p, data.q)));
	let izmjena = $derived(clan.izmjena);
	let stavkePoIndeksu = $derived(
		new Map((izmjena?.stavke ?? []).map((s) => [s.indeks, s]))
	);
	let kanton = $derived(nadjiKanton($odabraniKanton));
	let kantonStavke = $derived(kanton ? stavkeZaClan(kanton.id, clan.broj) : []);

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

	// Cache this article on its first visit so it opens offline later.
	$effect(() => {
		sacuvajZakonStranicu(`/zakon/${clan.broj}`);
	});
</script>

<Button variant="ghost" href="{base}/zakon" class="-ml-4">
	<ArrowLeft aria-hidden="true" />
	Svi članovi zakona
</Button>

<article class="mt-2 space-y-4">
	<div>
		<div class="flex flex-wrap items-center gap-2">
			{#if data.odsjek}
				<Badge variant="secondary">{data.odsjek.naslov}</Badge>
			{/if}
			{#if izmjena}
				<Badge variant="warning">Izmijenjeno 35/2026</Badge>
			{/if}
			{#if !online}
				<Badge variant="warning">
					<WifiOff size={14} aria-hidden="true" />
					Offline
				</Badge>
			{/if}
		</div>
		{#if !online}
			<p class="mt-2 text-sm text-muted-foreground">
				Nema internet veze — prikazan je sačuvani tekst ovog člana.
			</p>
		{/if}
		{#if clan.podnaslov}
			<p class="mt-2 text-sm text-muted-foreground">{clan.podnaslov}</p>
		{/if}
		<h1 class="mt-1 text-2xl font-bold tracking-tight">Član {clan.broj}.</h1>
		{#if izmjena}
			<p class="mt-1 text-sm text-muted-foreground">
				{#if izmjena.nov}
					Novi član — {izmjena.clanIzmjene} Zakona o izmjenama i dopunama (Službeni glasnik BiH
					35/2026, na snazi 27.5.2026).
				{:else}
					{izmjena.clanIzmjene} Zakona o izmjenama i dopunama (Službeni glasnik BiH 35/2026, na
					snazi 27.5.2026).
				{/if}
			</p>
		{/if}
	</div>

	<Card.Root>
		<Card.Content class="space-y-4 p-5 text-base leading-relaxed">
			{#each dijelovi as paragrafDijelovi, i}
				{@const stavka = stavkePoIndeksu.get(i)}
				{#if stavka?.vrsta === 'obrisano'}
					<div class="space-y-1">
						<p id={`p-${i}`} class="scroll-mt-24 text-muted-foreground line-through">
							{clan.paragrafi[i]}
						</p>
						<p class="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
							<Badge variant="danger">Brisano 35/2026</Badge>
							<span>{izmjena?.clanIzmjene} Zakona o izmjenama i dopunama.</span>
							{#if izmjena?.zamjena?.length}
								<span>Novi tekst:</span>
								{#each izmjena.zamjena as z, j}
									{#if j > 0}
										<span>·</span>
									{/if}
									<a class="text-primary underline" href={`${base}/zakon/${z}`}
										>član {z}.</a
									>
								{/each}
							{/if}
						</p>
					</div>
				{:else}
					<div class="space-y-1">
						{#if stavka}
							<p>
								<Badge variant="warning">
									{stavka.vrsta === 'dodano' ? 'Dodano 35/2026' : 'Izmijenjeno 35/2026'}
								</Badge>
							</p>
						{/if}
						<p id={`p-${i}`} class="scroll-mt-24">
							{#each paragrafDijelovi as dio}{#if dio.pogodak}<mark>{dio.tekst}</mark
									>{:else}{dio.tekst}{/if}{/each}
						</p>
						{#if stavka?.vrsta === 'zamjena' && stavka.stari}
							<p class="text-sm text-muted-foreground">
								<span class="font-semibold">Prije 35/2026:</span> {stavka.stari}
							</p>
						{/if}
					</div>
				{/if}
			{/each}
		</Card.Content>
	</Card.Root>

	{#if kanton && kantonStavke.length}
		<Card.Root class="border-primary/40">
			<Card.Header>
				<div class="flex flex-wrap items-center gap-2">
					<Card.Title>Kantonalno — {kanton.naziv}</Card.Title>
					<Badge variant="secondary">{kanton.kratica}</Badge>
				</div>
				<Card.Description>
					Kantonalni propisi uz ovaj član važe na području ovog kantona i prikazani su odvojeno od
					ZOBS-a. Tekst ZOBS-a se ne mijenja.
				</Card.Description>
			</Card.Header>
			<Card.Content class="space-y-3">
				{#each kantonStavke as s (s.id)}
					<KantonalnaStavka stavka={s} kantonId={kanton.id} />
				{/each}
				<Button variant="ghost" size="sm" href={`${base}/kantoni/${kanton.id}`}>
					Priručnik: {kanton.naziv}
				</Button>
			</Card.Content>
		</Card.Root>
	{/if}

	{#if data.djela.length}
		<Card.Root>
			<Card.Header>
				<Card.Title>Djela koja citiraju ovaj član ({data.djela.length})</Card.Title>
			</Card.Header>
			<Card.Content>
				<ul class="space-y-2">
					{#each data.djela as d}
						<li>
							<a href={`${base}/prekrsaj/${d.id}`} class="block">
								<span
									class="block space-y-1 rounded-2xl bg-card p-4 text-sm text-card-foreground ring-1 ring-border transition-colors hover:ring-primary"
								>
									<span class="flex items-center justify-between gap-2">
										<span class="text-sm font-semibold">{d.naziv}</span>
										<span class="shrink-0 font-bold whitespace-nowrap tabular-nums"
											>{d.kazna_min === d.kazna_max
												? `${d.kazna_min} KM`
												: `${d.kazna_min}–${d.kazna_max} KM`}</span
										>
									</span>
									<span class="block text-xs text-muted-foreground"
										>{d.clan_sankcije} · {d.ucinilac}</span
									>
								</span>
							</a>
						</li>
					{/each}
				</ul>
			</Card.Content>
		</Card.Root>
	{/if}

	<nav class="grid grid-cols-2 gap-2">
		{#if prethodni}
			<Button variant="outline" href={`${base}/zakon/${prethodni.broj}`} class="w-full">
				<ArrowLeft aria-hidden="true" />
				Član {prethodni.broj}.
			</Button>
		{:else}
			<span></span>
		{/if}
		{#if sljedeci}
			<Button variant="outline" href={`${base}/zakon/${sljedeci.broj}`} class="w-full">
				Član {sljedeci.broj}.
				<ArrowRight aria-hidden="true" />
			</Button>
		{/if}
	</nav>

	<Card.Root class="border-dashed">
		<Card.Content class="space-y-1 p-4 text-xs text-muted-foreground">
			<p>
				<a
					class="text-primary underline"
					href={data.zakon.preuzimanje}
					target="_blank"
					rel="noreferrer">Preuzimanje teksta (PDF)</a
				>
			</p>
		</Card.Content>
	</Card.Root>
</article>
