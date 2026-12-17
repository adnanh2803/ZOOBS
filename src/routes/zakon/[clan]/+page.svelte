<script lang="ts">
	import { base } from '$app/paths';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import { podijeliTekst } from '$lib/zakon';

	let { data } = $props();
	let clan = $derived(data.clan);
	let prethodni = $derived(data.prethodni);
	let sljedeci = $derived(data.sljedeci);
	let dijelovi = $derived(clan.paragrafi.map((p) => podijeliTekst(p, data.q)));
</script>

<Button variant="link" href="{base}/zakon" class="h-11 px-0">← Svi članovi zakona</Button>

<article class="mt-1 space-y-4">
	<Card.Root class="border-0 bg-primary text-primary-foreground">
		<Card.Content class="p-5">
			{#if data.odsjek || clan.podnaslov}
				<div class="flex flex-wrap items-center gap-2">
					{#if data.odsjek}
						<Badge variant="secondary">{data.odsjek.naslov}</Badge>
					{/if}
				</div>
				{#if clan.podnaslov}
					<p class="mt-2 text-sm opacity-80">{clan.podnaslov}</p>
				{/if}
			{/if}
			<h1 class="mt-1 text-2xl font-bold tracking-tight">Član {clan.broj}.</h1>
		</Card.Content>
	</Card.Root>

	<Card.Root>
		<Card.Content class="space-y-3 p-5 text-base leading-relaxed">
			{#each dijelovi as paragrafDijelovi, i}
				<p id={`p-${i}`} class="scroll-mt-28">
					{#each paragrafDijelovi as dio}{#if dio.pogodak}<mark
								class="rounded bg-amber-200 px-0.5 text-slate-900">{dio.tekst}</mark
							>{:else}{dio.tekst}{/if}{/each}
				</p>
			{/each}
		</Card.Content>
	</Card.Root>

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
									class="block space-y-1 rounded-xl bg-card p-4 text-sm text-card-foreground ring-1 ring-foreground/10 transition-colors hover:ring-primary"
								>
									<span class="flex items-center justify-between gap-2">
										<span class="text-sm font-semibold">{d.naziv}</span>
										<span class="shrink-0 font-bold whitespace-nowrap"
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
			<Button variant="outline" href={`${base}/zakon/${prethodni.broj}`} class="h-12 text-base">
				← Član {prethodni.broj}.
			</Button>
		{:else}
			<span></span>
		{/if}
		{#if sljedeci}
			<Button variant="outline" href={`${base}/zakon/${sljedeci.broj}`} class="h-12 text-base">
				Član {sljedeci.broj}. →
			</Button>
		{/if}
	</nav>

	<Card.Root class="border-dashed">
		<Card.Content class="space-y-1 p-4 text-xs text-muted-foreground">
			<p>
				⚠️ Pravna napomena: aplikacija služi kao pomoćno sredstvo za brzo pronalaženje propisa.
				U slučaju neslaganja, mjerodavan je tekst objavljen u „Službenom glasniku Bosne i
				Hercegovine“.
			</p>
			<p>
				<a class="text-primary underline" href={data.zakon.izvor} target="_blank" rel="noreferrer"
					>Izvor: Parlamentarna skupština BiH, lawId=1218</a
				>
				·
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
