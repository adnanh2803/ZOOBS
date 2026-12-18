<script lang="ts">
	import { base } from '$app/paths';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import { ArrowLeft } from '@lucide/svelte';

	let { data } = $props();
	const report = $derived(data.report);
</script>

<div class="space-y-4">
	<PageHeader
		title="Pokrivenost zakona"
		subtitle="Šta je od kaznenih odredaba ZOBS-a u aplikaciji, a šta još čeka provjeru."
	/>

	<div>
		<p class="text-4xl font-extrabold tracking-tight tabular-nums">{report.ukupno}</p>
		<p class="mt-1 text-sm text-muted-foreground">
			zapisa · {report.potvrdjeno} potvrđeno · {report.nacrti} nacrta
		</p>
	</div>

	<Card.Root>
		<Card.Header>
			<Card.Title>Po članu sankcije</Card.Title>
			<Card.Description
				>Jedan zapis za svaku numerisanu tačku kaznene odredbe. Praznine u numeraciji
				(npr. čl. 232 nema tačku 6) su praznine u samom zakonu.</Card.Description
			>
		</Card.Header>
		<Card.Content>
			<table class="w-full text-sm">
				<thead>
					<tr class="border-b text-left text-xs tracking-wide text-muted-foreground uppercase">
						<th class="py-2 pr-2 font-semibold">Član</th>
						<th class="py-2 pr-2 text-right font-semibold">Zapisa</th>
						<th class="py-2"></th>
					</tr>
				</thead>
				<tbody>
					{#each report.rows as r}
						<tr class="border-b last:border-0">
							<td class="py-2 pr-2 font-semibold">
								<a class="text-primary underline" href={`${base}/?clan=${r.clan}`}
									>Član {r.clan}.</a
								>
							</td>
							<td class="py-2 pr-2 text-right tabular-nums">{r.zapisa}</td>
							<td class="py-2">
								{#if r.nacrti === 0}
									<Badge variant="success">potvrđeno</Badge>
								{:else}
									<Badge variant="warning"
										>{r.nacrti} nacrt{r.nacrti === 1 ? '' : 'a'}</Badge
									>
								{/if}
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</Card.Content>
	</Card.Root>

	<Card.Root>
		<Card.Header>
			<Card.Title>Nacrti koji čekaju provjeru</Card.Title>
			<Card.Description
				>{data.nacrti.length} zapisa su označena kao nacrt jer zakon na tom mjestu nije
				jednoznačan.</Card.Description
			>
		</Card.Header>
		<Card.Content class="space-y-4 text-sm">
			{#each data.nacrti as n}
				<div>
					<a class="font-semibold text-primary underline" href={`${base}/prekrsaj/${n.id}`}
						>{n.naziv}</a
					>
					<p class="mt-1 text-muted-foreground">{n.napomena_zakonodavca}</p>
				</div>
			{/each}
		</Card.Content>
	</Card.Root>

	<Card.Root class="border-dashed">
		<Card.Content class="space-y-2 p-4 text-sm">
			<p class="font-semibold">Kako se provjerava potpunost</p>
			<p class="text-muted-foreground">
				Broj tačaka po članu provjerava skripta koja ih prebrojava direktno iz izvornog teksta
				zakona (<code>scripts/coverage.mjs</code>). Skripta vraća grešku dok god ijedna tačka nije
				mapirana, pa se pokreće u CI-ju pri svakoj izmjeni. Ova stranica prikazuje samo ono što se
				može dokazati iz podataka u aplikaciji.
			</p>
			<p>
				<strong>Izvor:</strong> <code>docs/zobs-2024-02-kaznene.md</code> (Parlamentarna skupština
				BiH, lawId=1218, novembar 2024) uz izmjene 35/2026.
			</p>
			<p class="text-muted-foreground">
				Napomena: izmjene 35/2026 su objavljene na hrvatskom jeziku; aplikacija koristi bosansku
				terminologiju prečišćenog teksta.
			</p>
			<p>
				<a class="text-primary underline" href="{base}/izmjene">Šta je promijenjeno 35/2026?</a>
			</p>
		</Card.Content>
	</Card.Root>

	<Button variant="link" href="{base}/" class="px-0">
		<ArrowLeft aria-hidden="true" />
		Nazad na pretragu
	</Button>
</div>
