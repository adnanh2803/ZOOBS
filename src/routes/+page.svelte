<script lang="ts">
	import { page } from '$app/state';
	import { base } from '$app/paths';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import { Input } from '$lib/components/ui/input';
	import { searchViolations, violations } from '$lib/search';
	import { KATEGORIJE } from '$lib/types';

	const STRANICA = 25;

	let q = $state('');
	let kat = $state('');
	let clan = $state('');
	let limit = $state(STRANICA);
	// Deep links: detail "Povezano" chips and kategorije cards navigate to /?q= / ?kat=.
	// Sync on URL change (same-route client nav reuses the component instance).
	$effect(() => {
		const uq = page.url.searchParams.get('q');
		if (uq !== null && uq !== q) {
			q = uq;
			limit = STRANICA;
		}
		const uk = page.url.searchParams.get('kat');
		if (uk !== null && uk !== kat) kat = uk;
		const uc = page.url.searchParams.get('clan');
		if (uc !== null && uc !== clan) clan = uc;
	});
	let results = $derived(
		searchViolations(q, kat).filter((v) => (clan ? v.clan_broj === clan : true))
	);
	let shown = $derived(results.slice(0, limit));

	/** Sanction articles present in the data, for the filter row. */
	const clanovi = [...new Set(violations.map((v) => v.clan_broj))];
</script>

<div class="space-y-4">
	<div>
		<h1 class="text-2xl font-bold tracking-tight">Brza pretraga prekršaja</h1>
		<p class="text-sm text-muted-foreground">
			{violations.length} zapisa iz kaznenih odredaba. Upišite pojam, član ili situaciju — npr.
			“brzina”, “alkohol 1.5”, “pojas”, “235 tačka 6”.
		</p>
		<p>
			<a href="{base}/izmjene">
				<Badge variant="outline" class="h-9 px-3 text-sm"
					>📚 Važeća verzija: 35/2026 — šta je promijenjeno?</Badge
				>
			</a>
			<a href="{base}/pokrivenost" class="ml-2 inline-block">
				<Badge variant="outline" class="h-9 px-3 text-sm">📊 Pokrivenost zakona</Badge>
			</a>
		</p>
	</div>

	<div class="flex flex-col gap-3 sm:flex-row">
		<Input
			bind:value={q}
			placeholder="Pretraga… npr. brzina, alkohol, pojas"
			aria-label="Pretraga prekršaja"
			class="h-12 text-base"
		/>
		<select
			bind:value={kat}
			aria-label="Filter po kategoriji"
			class="h-12 rounded-lg border border-input bg-background px-3 text-base"
		>
			<option value="">Sve kategorije</option>
			{#each KATEGORIJE as k}
				<option value={k}>{k}</option>
			{/each}
		</select>
		<select
			bind:value={clan}
			aria-label="Filter po članu sankcije"
			class="h-12 rounded-lg border border-input bg-background px-3 text-base"
		>
			<option value="">Svi članovi</option>
			{#each clanovi as c}
				<option value={c}>Član {c}.</option>
			{/each}
		</select>
	</div>

	<div class="flex gap-2 overflow-x-auto pb-1">
		<Button size="sm" variant={kat === '' ? 'default' : 'outline'} onclick={() => (kat = '')}>
			Sve
		</Button>
		{#each KATEGORIJE as k}
			<Button
				size="sm"
				variant={kat === k ? 'default' : 'outline'}
				onclick={() => (kat = kat === k ? '' : k)}
			>
				{k}
			</Button>
		{/each}
	</div>

	<p class="text-sm text-muted-foreground">
		{results.length} rezultata{clan ? ` u članu ${clan}.` : ''}
	</p>

	<ul class="grid gap-3">
		{#each shown as v}
			<li>
				<a href={`${base}/prekrsaj/${v.id}`} class="block">
					<Card.Root class="transition-colors hover:border-primary">
						<Card.Content class="p-4">
							<div class="flex items-center justify-between gap-2">
								<Badge variant="secondary" class="min-w-0 max-w-[60%] truncate"
									>{v.kategorija}</Badge
								>
								<span class="shrink-0 text-lg font-bold whitespace-nowrap"
									>{v.kazna_min === v.kazna_max
										? `${v.kazna_min} KM`
										: `${v.kazna_min}–${v.kazna_max} KM`}</span
								>
							</div>
							<h2 class="mt-2 text-lg font-semibold">{v.naziv}</h2>
							<p class="text-sm text-muted-foreground">
								{v.clan_norme} → {v.clan_sankcije} · {v.ucinilac}
							</p>
							{#if v.status === 'nacrt'}
								<Badge variant="outline" class="mt-2 border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-300"
									>Nacrt</Badge
								>
							{/if}
						</Card.Content>
					</Card.Root>
				</a>
			</li>
		{/each}
	</ul>

	{#if results.length > shown.length}
		<Button
			variant="outline"
			class="h-12 w-full text-base"
			onclick={() => (limit = results.length)}
		>
			Prikaži još ({results.length - shown.length})
		</Button>
	{/if}

	{#if results.length === 0}
		<Card.Root class="border-dashed">
			<Card.Content class="p-4 text-sm">
				Nema rezultata. Pokušajte sa kraćim pojmom, npr. “brzina”, “174” ili “235 tačka 6”.
			</Card.Content>
		</Card.Root>
	{/if}
</div>