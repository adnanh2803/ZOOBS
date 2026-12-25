<script lang="ts">
	import { untrack } from 'svelte';
	import { page } from '$app/state';
	import { base } from '$app/paths';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import { Input } from '$lib/components/ui/input';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import EmptyState from '$lib/components/EmptyState.svelte';
	import { Bookmark, History, Search, SearchX, X } from '@lucide/svelte';
	import { searchViolations, violations } from '$lib/search';
	import { podijeliTekst } from '$lib/tekst';
	import { sacuvani, ukloniSacuvan } from '$lib/sacuvano';
	import { skorePretrage, zapamtiPretragu, obrisiSkorePretrage } from '$lib/pretrage';
	import { KATEGORIJE, type Violation } from '$lib/types';

	const STRANICA = 25;
	const MIN_UPIT = 2;
	const PREDLOZI = ['brzina', 'alkohol', 'pojas', 'kaciga', 'mobitel', 'stop'];

	let q = $state('');
	let kat = $state('');
	let clan = $state('');
	let limit = $state(STRANICA);
	let polje = $state<HTMLInputElement | null>(null);
	// Deep links: detail "Povezano" chips and kategorije cards navigate to /?q= / ?kat=.
	// Sync on URL change only (untrack keeps typing from being overwritten by the
	// old URL value, and the same-route client nav reuses the component instance).
	$effect(() => {
		const uq = page.url.searchParams.get('q');
		const uk = page.url.searchParams.get('kat');
		const uc = page.url.searchParams.get('clan');
		untrack(() => {
			if (uq !== null && uq !== q) {
				q = uq;
				limit = STRANICA;
			}
			if (uk !== null && uk !== kat) kat = uk;
			if (uc !== null && uc !== clan) clan = uc;
		});
	});
	let results = $derived(
		searchViolations(q, kat).filter((v) => (clan ? v.clan_broj === clan : true))
	);
	let shown = $derived(results.slice(0, limit));
	let imaFilter = $derived(Boolean(kat || clan));
	let upit = $derived(q.trim());

	/** Bookmarked offences that still exist in the offence map. */
	let sacuvane = $derived(
		$sacuvani
			.map((id) => violations.find((v) => v.id === id))
			.filter((v): v is Violation => Boolean(v))
	);

	/** Sanction articles present in the data, for the filter row. */
	const clanovi = [...new Set(violations.map((v) => v.clan_broj))];

	/** Queries offered when nothing matched, minus the one already tried. */
	let predlozi = $derived(PREDLOZI.filter((p) => p !== upit.toLowerCase()));

	function zapisiPretragu(vrijednost = q) {
		const upit = vrijednost.trim().replace(/\s+/g, ' ');
		if (upit.length < MIN_UPIT) return;
		zapamtiPretragu(upit);
	}

	function postaviPretragu(upit: string) {
		q = upit;
		limit = STRANICA;
		zapamtiPretragu(upit);
	}

	function ocistiUpit() {
		q = '';
		limit = STRANICA;
		polje?.focus();
	}

	function ocistiFiltere() {
		kat = '';
		clan = '';
	}

	// Remember a query after typing pauses, and immediately on Enter, blur or
	// opening a result.
	$effect(() => {
		const upit = q.trim();
		if (upit.length < MIN_UPIT) return;
		const id = setTimeout(() => zapamtiPretragu(upit), 1200);
		return () => clearTimeout(id);
	});
</script>

<div class="space-y-4">
	<PageHeader
		title="Brza pretraga prekršaja"
		subtitle={`${violations.length} zapisa iz kaznenih odredaba. Upišite pojam, član ili situaciju — npr. „brzina“, „alkohol 1.5“, „pojas“, „235 tačka 6“.`}
	>
		<div class="mt-2">
			<Button
				variant="outline"
				href="{base}/izmjene"
				class="h-auto min-h-11 rounded-2xl py-2 text-left whitespace-normal"
			>
				<History size={16} aria-hidden="true" />
				Važeća verzija: 35/2026 — šta je promijenjeno?
			</Button>
		</div>
	</PageHeader>

	{#if sacuvane.length}
		<section class="space-y-2" aria-labelledby="sacuvano-naslov">
			<h2 id="sacuvano-naslov" class="flex items-center gap-1.5 text-base font-bold">
				<Bookmark size={18} class="text-primary" aria-hidden="true" />
				Sačuvano
			</h2>
			<ul class="grid grid-cols-1 gap-2">
				{#each sacuvane as v}
					<li class="min-w-0">
						<Card.Root class="min-w-0 transition-colors hover:ring-primary">
							<Card.Content class="flex items-center gap-1 p-1 pl-3">
								<a
									href={`${base}/prekrsaj/${v.id}`}
									class="flex min-h-12 min-w-0 flex-1 items-center justify-between gap-2 py-1.5"
								>
									<span class="min-w-0">
										<span class="block truncate text-sm font-semibold">{v.naziv}</span>
										<span class="block truncate text-xs text-muted-foreground"
											>{v.clan_sankcije} · {v.kategorija}</span
										>
									</span>
									<span class="shrink-0 text-base font-bold whitespace-nowrap tabular-nums"
										>{v.kazna_min === v.kazna_max
											? `${v.kazna_min} KM`
											: `${v.kazna_min}–${v.kazna_max} KM`}</span
									>
								</a>
								<Button
									variant="ghost"
									size="icon"
									onclick={() => ukloniSacuvan(v.id)}
									aria-label={`Ukloni ${v.naziv} iz sačuvanih`}
								>
									<X aria-hidden="true" />
								</Button>
							</Card.Content>
						</Card.Root>
					</li>
				{/each}
			</ul>
		</section>
	{/if}

	<div class="relative">
		<Search
			size={20}
			class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground"
			aria-hidden="true"
		/>
		<Input
			bind:value={q}
			bind:ref={polje}
			type="search"
			enterkeyhint="search"
			autocapitalize="off"
			autocorrect="off"
			spellcheck={false}
			placeholder="Pretraga… npr. brzina, alkohol, pojas"
			aria-label="Pretraga prekršaja"
			class="pretraga-polje h-12 pr-12 pl-10"
			onkeydown={(e) => {
				if (e.key === 'Enter') zapisiPretragu();
			}}
			onblur={() => zapisiPretragu()}
		/>
		{#if q}
			<Button
				variant="ghost"
				size="icon"
				class="absolute top-1/2 right-1 z-10 -translate-y-1/2 text-muted-foreground"
				onclick={ocistiUpit}
				aria-label="Obriši pretragu"
			>
				<X aria-hidden="true" />
			</Button>
		{/if}
	</div>

	{#if !q.trim() && $skorePretrage.length}
		<section class="space-y-2" aria-labelledby="nedavne-pretrage-naslov">
			<div class="flex items-center justify-between gap-2">
				<h2
					id="nedavne-pretrage-naslov"
					class="flex items-center gap-1.5 text-sm font-semibold text-muted-foreground"
				>
					<History size={16} aria-hidden="true" />
					Nedavne pretrage
				</h2>
				<Button
					variant="ghost"
					size="sm"
					class="h-11 px-3 text-muted-foreground"
					onclick={obrisiSkorePretrage}
					aria-label="Obriši nedavne pretrage"
				>
					Obriši
				</Button>
			</div>
			<div class="flex flex-wrap gap-2">
				{#each $skorePretrage as p}
					<Button
						variant="outline"
						size="sm"
						class="h-11 min-w-0 max-w-full rounded-full"
						onclick={() => postaviPretragu(p)}
					>
						<span class="min-w-0 truncate">{p}</span>
					</Button>
				{/each}
			</div>
		</section>
	{/if}

	<div
		class="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1"
		role="group"
		aria-label="Filter po kategoriji"
	>
		<Button
			size="sm"
			variant={kat === '' ? 'default' : 'outline'}
			class="h-11 shrink-0 rounded-full"
			aria-pressed={kat === ''}
			onclick={() => (kat = '')}
		>
			Sve
		</Button>
		{#each KATEGORIJE as k}
			<Button
				size="sm"
				variant={kat === k ? 'default' : 'outline'}
				class="h-11 shrink-0 rounded-full"
				aria-pressed={kat === k}
				onclick={() => (kat = kat === k ? '' : k)}
			>
				{k}
			</Button>
		{/each}
	</div>

	<div class="flex flex-wrap items-center gap-2">
		<select
			bind:value={clan}
			aria-label="Filter po članu sankcije"
			class="h-12 min-w-0 flex-1 rounded-xl border border-input bg-card px-3 text-base text-foreground sm:max-w-xs"
		>
			<option value="">Svi članovi</option>
			{#each clanovi as c}
				<option value={c}>Član {c}.</option>
			{/each}
		</select>
		{#if imaFilter}
			<Button
				variant="ghost"
				size="sm"
				class="h-11 px-3 text-muted-foreground"
				onclick={ocistiFiltere}
			>
				<X aria-hidden="true" />
				Očisti filtere
			</Button>
		{/if}
	</div>

	<p class="text-sm text-muted-foreground">
		{results.length} rezultata{clan ? ` u članu ${clan}.` : ''}
	</p>

	{#if shown.length}
		<ul class="grid gap-3">
			{#each shown as v}
				<li>
					<a
						href={`${base}/prekrsaj/${v.id}`}
						class="block"
						onclick={() => zapisiPretragu()}
					>
						<Card.Root class="transition-colors hover:ring-primary">
							<Card.Content class="p-4">
								<div class="flex items-center justify-between gap-2">
									<Badge variant="secondary" class="min-w-0 max-w-[60%] truncate"
										>{v.kategorija}</Badge
									>
									<span class="shrink-0 text-xl font-bold whitespace-nowrap tabular-nums"
										>{v.kazna_min === v.kazna_max
											? `${v.kazna_min} KM`
											: `${v.kazna_min}–${v.kazna_max} KM`}</span
									>
								</div>
								<h2 class="mt-2 text-base font-semibold sm:text-lg">
									{#each podijeliTekst(v.naziv, q) as dio}{#if dio.pogodak}<mark
												>{dio.tekst}</mark
											>{:else}{dio.tekst}{/if}{/each}
								</h2>
								<p class="mt-0.5 text-sm text-muted-foreground">
									{v.clan_norme} → {v.clan_sankcije} · {v.ucinilac}
								</p>
								{#if v.status === 'nacrt'}
									<Badge variant="warning" class="mt-2">Nacrt</Badge>
								{/if}
							</Card.Content>
						</Card.Root>
					</a>
				</li>
			{/each}
		</ul>
	{/if}

	{#if results.length > shown.length}
		<Button
			variant="outline"
			size="lg"
			class="w-full"
			onclick={() => (limit = results.length)}
		>
			Prikaži još ({results.length - shown.length})
		</Button>
	{/if}

	{#if results.length === 0}
		<EmptyState
			icon={SearchX}
			title="Nema rezultata"
			text={upit
				? `Nema zapisa za „${upit}“. Pokušajte kraći pojam, drugi oblik riječi ili pretražite tekst zakona.`
				: 'Nema zapisa uz ove filtere. Očistite filtere ili odaberite drugu kategoriju.'}
		>
			<div class="mt-3 flex flex-col items-center gap-2">
				{#if imaFilter}
					<Button variant="outline" class="h-11 rounded-full" onclick={ocistiFiltere}>
						<X aria-hidden="true" />
						Očisti filtere
					</Button>
				{/if}
				{#if upit.length >= MIN_UPIT}
					<Button
						variant="outline"
						href={`${base}/zakon?q=${encodeURIComponent(upit)}`}
						class="h-auto min-h-11 rounded-full py-2 whitespace-normal"
					>
						<Search size={16} aria-hidden="true" />
						Pretraži tekst zakona za „{upit}“
					</Button>
				{/if}
				{#if predlozi.length}
					<p class="mt-1 text-xs text-muted-foreground">Česte pretrage</p>
					<div class="flex flex-wrap justify-center gap-2">
						{#each predlozi as p}
							<Button
								variant="secondary"
								size="sm"
								class="h-11 rounded-full"
								onclick={() => postaviPretragu(p)}
							>
								{p}
							</Button>
						{/each}
					</div>
				{/if}
			</div>
		</EmptyState>
	{/if}
</div>
