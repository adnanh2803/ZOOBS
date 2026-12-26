<script lang="ts">
	import { base } from '$app/paths';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import StatTile from '$lib/components/StatTile.svelte';
	import KantonalnaStavka from '$lib/components/KantonalnaStavka.svelte';
	import { podijeliCitat } from '$lib/zakon';
	import { promijeniSacuvan, sacuvani } from '$lib/sacuvano';
	import { nadjiKanton, stavkeZaPrekrsaj } from '$lib/kantoni';
	import { odabraniKanton } from '$lib/kantonskiIzbor';
	import {
		ArrowLeft,
		Bookmark,
		BookmarkCheck,
		Check,
		CircleCheck,
		Copy,
		Scale,
		TriangleAlert
	} from '@lucide/svelte';

	let { data } = $props();
	let v = $derived(data.v);
	let sacuvan = $derived($sacuvani.includes(v.id));
	let kanton = $derived(nadjiKanton($odabraniKanton));
	let kantonStavke = $derived(kanton ? stavkeZaPrekrsaj(kanton.id, v.id) : []);
	let copied = $state(false);
	let copiedOsnov = $state(false);

	const iznos = (min: number, max: number) => (min === max ? `${min} KM` : `${min}–${max} KM`);

	async function copyReport() {
		const lines = [
			v.naziv,
			`${v.clan_norme} -> ${v.clan_sankcije}`,
			`Učinilac: ${v.ucinilac}`,
			`Kazna: ${v.kazna_min}-${v.kazna_max} KM`,
			`Bodovi: ${v.bodovi}`,
			`Zabrana: ${v.zabrana}`
		];
		if (v.posljedica_nesrece) {
			lines.push(
				`Uz nezgodu (${v.posljedica_nesrece.clan}): ${v.posljedica_nesrece.kazna_min}-${v.posljedica_nesrece.kazna_max} KM, ${v.posljedica_nesrece.bodovi} boda, zabrana ${v.posljedica_nesrece.zabrana}`
			);
		}
		await navigator.clipboard.writeText(lines.join('\n'));
		copied = true;
		setTimeout(() => (copied = false), 2000);
	}

	async function copyOsnov() {
		const txt = `${v.clan_sankcije} Zakona o osnovama sigurnosti saobraćaja na putevima u Bosni i Hercegovini\nU vezi s ${v.clan_norme} istog Zakona.`;
		await navigator.clipboard.writeText(txt);
		copiedOsnov = true;
		setTimeout(() => (copiedOsnov = false), 2000);
	}
</script>

<div class="flex items-center justify-between gap-2">
	<Button variant="ghost" href="{base}/" class="-ml-4">
		<ArrowLeft aria-hidden="true" />
		Pretraga
	</Button>
	<Button
		variant={sacuvan ? 'secondary' : 'outline'}
		onclick={() => promijeniSacuvan(v.id)}
		aria-pressed={sacuvan}
		aria-label={sacuvan ? 'Ukloni prekršaj iz sačuvanih' : 'Sačuvaj prekršaj'}
	>
		{#if sacuvan}
			<BookmarkCheck aria-hidden="true" />
			Sačuvano
		{:else}
			<Bookmark aria-hidden="true" />
			Sačuvaj
		{/if}
	</Button>
</div>

<article class="mt-2 space-y-4">
	<div>
		<div class="flex flex-wrap items-center gap-2">
			<Badge variant="secondary">{v.kategorija}</Badge>
			<Badge variant="outline">Učinilac: {v.ucinilac}</Badge>
			{#if v.izmjena}
				<Badge variant="warning">
					<CircleCheck size={14} aria-hidden="true" />
					Važeće · Izmijenjeno: {v.izmjena}
				</Badge>
			{/if}
		</div>
		<h1 class="mt-3 text-xl font-bold tracking-tight sm:text-2xl">{v.naziv}</h1>
		<p class="mt-1 text-sm text-muted-foreground">{v.clan_sankcije}</p>
		<p class="mt-4 text-4xl font-extrabold tracking-tight tabular-nums">
			{iznos(v.kazna_min, v.kazna_max)}
		</p>
		{#if v.kazna_min !== v.kazna_max}
			<p class="mt-1 text-sm text-muted-foreground">
				Tačan iznos u rasponu određuje policijski službenik prekršajnim nalogom ili sud za
				prekršaje.
			</p>
		{/if}
		{#if v.maksimalna_kazna}
			<p class="mt-2 flex items-start gap-1.5 text-sm font-semibold text-warning">
				<TriangleAlert size={16} class="mt-0.5 shrink-0" aria-hidden="true" />
				<span>{v.maksimalna_kazna}</span>
			</p>
		{/if}
	</div>

	<div class="grid grid-cols-3 gap-2">
		<StatTile label="Bodovi" value={v.bodovi} />
		<StatTile label="Zabrana" value={v.zabrana} />
		<StatTile label="Zatvor" value={v.zatvor} />
	</div>

	<div class="grid gap-2 sm:grid-cols-2">
		<Button size="lg" onclick={copyReport} class="w-full">
			{#if copied}
				<Check aria-hidden="true" />
				Kopirano
			{:else}
				<Copy aria-hidden="true" />
				Kopiraj za zapisnik
			{/if}
		</Button>
		<Button variant="outline" size="lg" onclick={copyOsnov} class="w-full">
			{#if copiedOsnov}
				<Check aria-hidden="true" />
				Kopirano
			{:else}
				<Scale aria-hidden="true" />
				Kopiraj pravni osnov
			{/if}
		</Button>
	</div>

	{#if v.status === 'nacrt'}
		<Card.Root class="border border-warning-border bg-warning-bg">
			<Card.Content class="p-4 text-sm text-warning">
				<p class="flex items-center gap-1.5 font-bold">
					<TriangleAlert size={16} aria-hidden="true" />
					Nacrt — provjeri prije primjene
				</p>
				<p class="mt-1">{v.napomena_zakonodavca}</p>
			</Card.Content>
		</Card.Root>
	{/if}

	{#if v.kazne?.length}
		<Card.Root>
			<Card.Header>
				<Card.Title>Kazne po učiniocu</Card.Title>
				<Card.Description
					>Ista tačka propisuje različite iznose za različite učinioce.</Card.Description
				>
			</Card.Header>
			<Card.Content>
				<table class="w-full text-sm">
					<thead>
						<tr class="border-b text-left text-xs tracking-wide text-muted-foreground uppercase">
							<th class="py-2 pr-2 font-semibold">Učinilac</th>
							<th class="py-2 pr-2 font-semibold">Kazna</th>
							<th class="py-2 font-semibold">Osnov</th>
						</tr>
					</thead>
					<tbody>
						{#each v.kazne as k}
							<tr class="border-b last:border-0">
								<td class="py-2 pr-2">{k.ucinilac}</td>
								<td class="py-2 pr-2 font-semibold whitespace-nowrap tabular-nums"
									>{iznos(k.min, k.max)}</td
								>
								<td class="py-2 text-muted-foreground">{k.osnov}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</Card.Content>
		</Card.Root>
	{/if}

	{#if v.posljedica_nesrece}
		<Card.Root>
			<Card.Header>
				<Card.Title>Uz saobraćajnu nezgodu</Card.Title>
				<Card.Description>{v.posljedica_nesrece.clan}</Card.Description>
			</Card.Header>
			<Card.Content class="text-sm">
				<p class="text-2xl font-bold tabular-nums">
					{iznos(v.posljedica_nesrece.kazna_min, v.posljedica_nesrece.kazna_max)}
				</p>
				<p class="mt-1 text-muted-foreground">
					Bodovi: {v.posljedica_nesrece.bodovi} · Zabrana: {v.posljedica_nesrece.zabrana}
				</p>
			</Card.Content>
		</Card.Root>
	{/if}

	{#if v.trajno_oduzimanje}
		<Card.Root class="border-dashed">
			<Card.Content class="p-4 text-sm">
				<p class="font-semibold">Moguće trajno oduzimanje vozila</p>
				<p class="mt-1 text-muted-foreground">{v.trajno_oduzimanje}</p>
			</Card.Content>
		</Card.Root>
	{/if}

	{#if v.postupanje?.length}
		<Card.Root>
			<Card.Header>
				<Card.Title>Šta da radim?</Card.Title>
				<Card.Description
					>Pomoćni podsjetnik — provjeri prema važećem službenom postupku.</Card.Description
				>
			</Card.Header>
			<Card.Content>
				<ol class="list-decimal space-y-2 pl-5 text-sm">
					{#each v.postupanje as korak}
						<li>{korak}</li>
					{/each}
				</ol>
			</Card.Content>
		</Card.Root>
	{/if}

	<Card.Root>
		<Card.Header>
			<Card.Title>Pravna osnova</Card.Title>
		</Card.Header>
		<Card.Content class="space-y-5 text-sm">
			<section>
				<h3 class="text-xs font-bold tracking-wide text-muted-foreground uppercase">
					Šta je zabranjeno?
				</h3>
				<p class="mt-1">
					<strong>Norma:</strong>
					{#each podijeliCitat(v.clan_norme) as dio}{#if dio.clan}<a
								class="text-primary underline"
								href={`${base}/zakon/${dio.clan}${dio.paragraf != null ? `#p-${dio.paragraf}` : ''}`}>{dio.tekst}</a
							>{:else}{dio.tekst}{/if}{/each}
				</p>
				<p class="text-muted-foreground italic">“{v.citat_norme}”</p>
			</section>
			<section>
				<h3 class="text-xs font-bold tracking-wide text-muted-foreground uppercase">
					Kolika je kazna?
				</h3>
				<p class="mt-1"><strong>Sankcija:</strong> {v.clan_sankcije}</p>
				{#if v.uvod_sankcije}
					<p class="text-muted-foreground italic">“{v.uvod_sankcije}”</p>
				{/if}
				<p class="mt-1 text-muted-foreground italic">“{v.citat_sankcije}”</p>
			</section>
			<section>
				<h3 class="text-xs font-bold tracking-wide text-muted-foreground uppercase">
					Dodatne mjere
				</h3>
				<p class="mt-1 text-muted-foreground">{v.opis}</p>
			</section>
			{#if v.povezano?.length}
				<section>
					<h3 class="text-xs font-bold tracking-wide text-muted-foreground uppercase">
						Povezani članovi
					</h3>
					<div class="mt-2 flex flex-wrap gap-2">
						{#each v.povezano as p}
							<Button
								variant="outline"
								href={`${base}/?q=${encodeURIComponent(p)}`}
								class="rounded-full"
							>
								{p}
							</Button>
						{/each}
					</div>
				</section>
			{/if}
			<div class="space-y-1 border-t border-border pt-4 text-xs text-muted-foreground">
				<p>Status: {v.status} · Izvor: {v.source_md}</p>
			</div>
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
					Kantonalni propisi važe na području ovog kantona. Prikazani su odvojeno od ZOBS-a — ZOBS
					tekst i kazna se ne mijenjaju.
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
</article>
