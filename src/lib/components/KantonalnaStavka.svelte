<script lang="ts">
	import { base } from '$app/paths';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import { findViolation } from '$lib/data';
	import { izvorKantona, type KantonalnaStavka } from '$lib/kantoni';
	import type { Violation } from '$lib/types';

	let { stavka, kantonId }: { stavka: KantonalnaStavka; kantonId: string } = $props();

	let izvor = $derived(izvorKantona(kantonId, stavka.izvor));
	let prekrsaji = $derived(stavka.prekrsaji ?? []);
	let clanovi = $derived(stavka.clanovi ?? []);
	let povezani = $derived(
		prekrsaji
			.map((pid) => ({ pid, v: findViolation(pid) }))
			.filter((x): x is { pid: string; v: Violation } => Boolean(x.v))
	);
	const iznos = (min: number, max: number) => (min === max ? `${min} KM` : `${min}–${max} KM`);
</script>

<article
	id={stavka.id}
	class="scroll-mt-28 space-y-2 rounded-xl border border-border bg-card p-3"
	aria-label={stavka.naslov}
>
	<div class="flex flex-wrap items-center gap-2">
		{#if stavka.status === 'nacrt'}
			<Badge variant="warning">Nacrt</Badge>
		{/if}
		<h3 class="min-w-0 text-sm leading-snug font-semibold sm:text-base">{stavka.naslov}</h3>
	</div>

	{#if stavka.opis}
		<p class="text-sm text-muted-foreground">{stavka.opis}</p>
	{/if}

	<blockquote class="border-l-2 border-primary/50 pl-3 text-sm leading-relaxed italic">
		„{stavka.citat}“
	</blockquote>

	{#if stavka.kazna}
		<p class="text-sm font-bold tabular-nums">
			Kantonalna kazna: {iznos(stavka.kazna.min, stavka.kazna.max)}
			<span class="text-xs font-normal text-muted-foreground">({stavka.kazna.odredba})</span>
		</p>
	{/if}

	<div class="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
		<span>{stavka.odredba}{izvor ? ` · ${izvor.naslov}` : ''}</span>
		{#if izvor}
			<a
				class="text-primary underline"
				href={izvor.url}
				target="_blank"
				rel="noreferrer">zvanični izvor</a
			>
		{/if}
	</div>

	{#if povezani.length || clanovi.length}
		<div class="flex flex-wrap items-center gap-2 pt-1">
			{#each povezani as p (p.pid)}
				<Button
					variant="outline"
					size="sm"
					href={`${base}/prekrsaj/${p.pid}`}
					class="h-11 max-w-full rounded-full"
				>
					<span class="min-w-0 truncate">{p.v.naziv}</span>
					<span class="shrink-0 text-xs text-muted-foreground tabular-nums"
						>{iznos(p.v.kazna_min, p.v.kazna_max)}</span
					>
				</Button>
			{/each}
			{#each clanovi as c}
				<Button variant="secondary" size="sm" href={`${base}/zakon/${c}`} class="h-11 rounded-full">
					Član {c}. ZOBS-a
				</Button>
			{/each}
		</div>
	{/if}

	{#if stavka.napomena_zakonodavca}
		<p class="text-xs text-warning">{stavka.napomena_zakonodavca}</p>
	{/if}
</article>
