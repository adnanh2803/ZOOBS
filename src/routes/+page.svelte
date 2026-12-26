<script lang="ts">
	import { untrack } from 'svelte';
	import { page } from '$app/state';
	import { base } from '$app/paths';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import { Input } from '$lib/components/ui/input';
	import EmptyState from '$lib/components/EmptyState.svelte';
	import {
		Bookmark,
		History,
		Info,
		Landmark,
		Search,
		SearchX,
		SlidersHorizontal,
		Sparkles,
		X
	} from '@lucide/svelte';
	import { searchViolations, violations } from '$lib/search';
	import { podijeliTekst } from '$lib/tekst';
	import { sacuvani, ukloniSacuvan } from '$lib/sacuvano';
	import { skorePretrage, zapamtiPretragu, obrisiSkorePretrage } from '$lib/pretrage';
	import PitajSheet from '$lib/components/PitajSheet.svelte';
	import KantonalnaStavka from '$lib/components/KantonalnaStavka.svelte';
	import { nadjiKanton, pretraziKanton, stavkeZaPrekrsaj } from '$lib/kantoni';
	import { odabraniKanton } from '$lib/kantonskiIzbor';
	import { KATEGORIJE, type Violation } from '$lib/types';

	const STRANICA = 25;
	const MIN_UPIT = 2;
	const PREDLOZI = ['brzina', 'alkohol', 'pojas', 'kaciga', 'mobitel', 'stop'];

	let q = $state('');
	let kat = $state('');
	let clan = $state('');
	let limit = $state(STRANICA);
	let polje = $state<HTMLInputElement | null>(null);
	let info = $state(false);
	let filteri = $state(false);
	let pitajOtvoren = $state(false);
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
			if (uk || uc) filteri = true;
		});
	});
	let results = $derived(
		searchViolations(q, kat).filter((v) => (clan ? v.clan_broj === clan : true))
	);
	let shown = $derived(results.slice(0, limit));
	let imaFilter = $derived(Boolean(kat || clan));
	let brojFiltera = $derived((kat ? 1 : 0) + (clan ? 1 : 0));
	let upit = $derived(q.trim());
	let kanton = $derived(nadjiKanton($odabraniKanton));
	let kantonPogoci = $derived(
		kanton && upit.length >= MIN_UPIT ? pretraziKanton(kanton.id, upit) : []
	);

	/** Bookmarked offences that still exist in the offence map. */
	let sacuvane = $derived(
		$sacuvani
			.map((id) => violations.find((v) => v.id === id))
			.filter((v): v is Violation => Boolean(v))
	);

	/** Sanction articles present in the data, for the filter panel. */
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

<div class="space-y-3">
	<div class="flex items-center justify-between gap-2">
		<h1 class="text-xl font-bold tracking-tight sm:text-2xl">Brza pretraga prekršaja</h1>
		<Button
			variant="ghost"
			size="icon"
			class="-mr-2 shrink-0 text-muted-foreground"
			onclick={() => (info = !info)}
			aria-expanded={info}
			aria-label="Informacije o pretrazi"
		>
			<Info aria-hidden="true" />
		</Button>
	</div>

	{#if info}
		<Card.Root class="border-dashed">
			<Card.Content class="space-y-2 p-3 text-sm text-muted-foreground">
				<p>
					{violations.length} zapisa iz kaznenih odredaba. Upišite pojam, član ili situaciju — npr.
					„brzina“, „alkohol 1.5“, „pojas“, „235 tačka 6“.
				</p>
				<Button
					variant="outline"
					href="{base}/izmjene"
					size="sm"
					class="h-auto min-h-11 rounded-xl py-2 text-left whitespace-normal"
				>
					<History size={16} aria-hidden="true" />
					Važeća verzija: 35/2026 — šta je promijenjeno?
				</Button>
				<Button
					variant="outline"
					href="{base}/kantoni"
					size="sm"
					class="h-auto min-h-11 rounded-xl py-2 text-left whitespace-normal"
				>
					<Landmark size={16} aria-hidden="true" />
					Kantonalni priručnici (10 kantona FBiH)
				</Button>
			</Card.Content>
		</Card.Root>
	{/if}

	{#if sacuvane.length}
		<section class="space-y-1.5" aria-labelledby="sacuvano-naslov">
			<h2 id="sacuvano-naslov" class="flex items-center gap-1.5 text-sm font-bold">
				<Bookmark size={16} class="text-primary" aria-hidden="true" />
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
				class="absolute inset-y-0 right-1 z-10 my-auto text-muted-foreground"
				onclick={ocistiUpit}
				aria-label="Obriši pretragu"
			>
				<X aria-hidden="true" />
			</Button>
		{/if}
	</div>

	<PitajSheet bind:otvoren={pitajOtvoren} upitPocetni={upit} pretrazi={postaviPretragu} />
	<div class="flex flex-wrap items-center gap-2">
		<Button
			variant="outline"
			class="h-11 rounded-full"
			onclick={() => (pitajOtvoren = true)}
		>
			<Sparkles aria-hidden="true" />
			Pitaj AI
		</Button>
	</div>

	{#if !q.trim() && $skorePretrage.length}
		<section
			class="flex flex-wrap items-center gap-2"
			aria-labelledby="nedavne-pretrage-naslov"
		>
			<h2
				id="nedavne-pretrage-naslov"
				class="flex shrink-0 items-center gap-1 text-xs font-semibold text-muted-foreground"
			>
				<History size={14} aria-hidden="true" />
				Nedavne pretrage
			</h2>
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
			<Button
				variant="ghost"
				size="sm"
				class="h-11 px-3 text-muted-foreground"
				onclick={obrisiSkorePretrage}
				aria-label="Obriši nedavne pretrage"
			>
				Obriši
			</Button>
		</section>
	{/if}

	<div class="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
		<div class="flex flex-wrap items-center gap-2">
			<Button
				variant={imaFilter ? 'secondary' : 'outline'}
				size="sm"
				class="h-11 rounded-xl"
				onclick={() => (filteri = !filteri)}
				aria-expanded={filteri}
			>
				<SlidersHorizontal size={16} aria-hidden="true" />
				Filteri
				{#if brojFiltera}
					<Badge variant="default" class="h-5 px-1.5 text-[11px]">{brojFiltera}</Badge>
				{/if}
			</Button>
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
			{results.length} rezultata{kat ? ` · ${kat}` : ''}{clan ? ` · član ${clan}.` : ''}
		</p>
	</div>

	{#if filteri}
		<Card.Root>
			<Card.Content class="space-y-3 p-3">
				<div
					class="flex flex-wrap gap-2"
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
				<select
					bind:value={clan}
					aria-label="Filter po članu sankcije"
					class="h-12 w-full rounded-xl border border-input bg-card px-3 text-base text-foreground sm:max-w-xs"
				>
					<option value="">Svi članovi</option>
					{#each clanovi as c}
						<option value={c}>Član {c}.</option>
					{/each}
				</select>
			</Card.Content>
		</Card.Root>
	{/if}

	{#if shown.length}
		<ul id="rezultati" class="grid gap-2">
			{#each shown as v}
				<li>
					<a
						href={`${base}/prekrsaj/${v.id}`}
						class="block"
						onclick={() => zapisiPretragu()}
					>
						<Card.Root class="transition-colors hover:ring-primary">
							<Card.Content class="p-3">
								<div class="flex items-start justify-between gap-3">
									<h2 class="min-w-0 flex-1 text-base leading-snug font-semibold">
										{#each podijeliTekst(v.naziv, q) as dio}{#if dio.pogodak}<mark
													>{dio.tekst}</mark
												>{:else}{dio.tekst}{/if}{/each}
									</h2>
									<span
										class="shrink-0 text-lg leading-tight font-bold whitespace-nowrap tabular-nums sm:text-xl"
										>{v.kazna_min === v.kazna_max
											? `${v.kazna_min} KM`
											: `${v.kazna_min}–${v.kazna_max} KM`}</span
									>
								</div>
								<div
									class="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[13px] leading-snug text-muted-foreground sm:text-sm"
								>
									{#if v.status === 'nacrt'}
										<Badge variant="warning" class="h-5 px-2 text-[11px]">Nacrt</Badge>
									{/if}
									{#if kanton && stavkeZaPrekrsaj(kanton.id, v.id).length}
										<Badge variant="outline" class="h-5 px-2 text-[11px]">Kantonalno</Badge>
									{/if}
									<span>{v.kategorija} · {v.clan_sankcije} · {v.ucinilac}</span>
								</div>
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

	{#if kanton && kantonPogoci.length}
		<section class="space-y-2" aria-labelledby="kantonalni-rezultati">
			<div class="flex flex-wrap items-center gap-2">
				<h2 id="kantonalni-rezultati" class="flex items-center gap-1.5 text-sm font-bold">
					<Landmark size={16} class="text-primary" aria-hidden="true" />
					Kantonalno — {kanton.naziv}
				</h2>
				<Badge variant="secondary" class="h-5 px-1.5 text-[11px]">{kanton.kratica}</Badge>
				<a class="ml-auto text-xs text-primary underline" href={`${base}/kantoni/${kanton.id}`}
					>Priručnik kantona</a
				>
			</div>
			<div class="space-y-2">
				{#each kantonPogoci as s (s.id)}
					<KantonalnaStavka stavka={s} kantonId={kanton.id} />
				{/each}
			</div>
		</section>
	{/if}

	{#if results.length === 0 && kantonPogoci.length === 0}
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
					<Button
						variant="outline"
						class="h-auto min-h-11 rounded-full py-2 whitespace-normal"
						onclick={() => (pitajOtvoren = true)}
					>
						<Sparkles aria-hidden="true" />
						Pitaj AI o „{upit}“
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
