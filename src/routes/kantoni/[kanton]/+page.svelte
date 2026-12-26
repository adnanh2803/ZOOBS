<script lang="ts">
	import { base } from '$app/paths';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import EmptyState from '$lib/components/EmptyState.svelte';
	import KantonalnaStavka from '$lib/components/KantonalnaStavka.svelte';
	import { odabraniKanton, postaviKanton } from '$lib/kantonskiIzbor';
	import { ArrowLeft, Check, Landmark, MapPin } from '@lucide/svelte';

	let { data } = $props();
	let kanton = $derived(data.kanton);
	let podaci = $derived(data.podaci);
	let stavke = $derived(podaci?.stavke ?? []);
	let izabran = $derived($odabraniKanton === kanton.id);
</script>

<Button variant="ghost" href="{base}/kantoni" class="-ml-4">
	<ArrowLeft aria-hidden="true" />
	Svi kantoni
</Button>

<div class="mt-2 space-y-4">
	<div>
		<div class="flex flex-wrap items-center gap-2">
			<Badge variant="secondary">{kanton.kratica}</Badge>
			{#if izabran}
				<Badge variant="outline">Odabran kanton</Badge>
			{/if}
		</div>
		<h1 class="mt-3 text-2xl font-bold tracking-tight">{kanton.naziv}</h1>
		<p class="mt-1 text-sm text-muted-foreground">
			Kantonalni priručnik — propisi koji važe na području ovog kantona, uz ZOBS BiH.
		</p>
		<Button
			variant={izabran ? 'secondary' : 'default'}
			class="mt-3 h-11"
			aria-pressed={izabran}
			onclick={() => postaviKanton(izabran ? '' : kanton.id)}
		>
			{#if izabran}
				<Check aria-hidden="true" />
				Odabran — poništi
			{:else}
				<MapPin aria-hidden="true" />
				Odaberi kanton
			{/if}
		</Button>
	</div>

	{#if podaci && podaci.izvori.length}
		<Card.Root>
			<Card.Header>
				<Card.Title>Izvori</Card.Title>
			</Card.Header>
			<Card.Content class="space-y-3 text-sm">
				{#each podaci.izvori as izv (izv.id)}
					<div class="space-y-0.5">
						<p class="font-semibold">{izv.naslov}</p>
						<p class="text-xs text-muted-foreground">{izv.vrsta} · {izv.glasnik}</p>
						<a class="text-sm text-primary underline" href={izv.url} target="_blank" rel="noreferrer"
							>Zvanični izvor</a
						>
					</div>
				{/each}
			</Card.Content>
		</Card.Root>
	{/if}

	{#if stavke.length}
		<section class="space-y-2" aria-label="Kantonalni propisi">
			<h2 class="text-lg font-bold tracking-tight">Unosi ({stavke.length})</h2>
			<div class="space-y-3">
				{#each stavke as s (s.id)}
					<KantonalnaStavka stavka={s} kantonId={kanton.id} />
				{/each}
			</div>
		</section>
	{:else}
		<EmptyState
			icon={Landmark}
			title="Nema unesenih propisa"
			text="Za ovaj kanton još nisu uneseni kantonalni propisi. Prikazuju se samo ZOBS BiH propisi."
		/>
	{/if}
</div>
