<script lang="ts">
	import { base } from '$app/paths';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';

	let { data } = $props();
	const report = $derived(data.report);
</script>

<div class="space-y-4">
	<div>
		<h1 class="text-2xl font-bold tracking-tight">Pokrivenost zakona</h1>
		<p class="mt-1 text-sm text-muted-foreground">
			Šta je od kaznenih odredaba ZOBS-a u aplikaciji, a šta još čeka provjeru.
		</p>
	</div>

	<Card.Root class="border-0 bg-primary text-primary-foreground">
		<Card.Content class="p-5">
			<p class="text-4xl font-extrabold tracking-tight">{report.ukupno}</p>
			<p class="mt-1 text-sm opacity-80">
				zapisa · {report.potvrdjeno} potvrđeno · {report.nacrti} nacrta
			</p>
		</Card.Content>
	</Card.Root>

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
						<th class="py-2 pr-2">Član</th>
						<th class="py-2 pr-2 text-right">Zapisa</th>
						<th class="py-2"></th>
					</tr>
				</thead>
				<tbody>
					{#each report.rows as r}
						<tr class="border-b last:border-0">
							<td class="py-2 pr-2 font-semibold">
								<a class="underline" href={`${base}/?clan=${r.clan}`}>Član {r.clan}.</a>
							</td>
							<td class="py-2 pr-2 text-right">{r.zapisa}</td>
							<td class="py-2">
								{#if r.nacrti === 0}
									<Badge variant="secondary">potvrđeno</Badge>
								{:else}
									<Badge variant="outline" class="border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-300"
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
					<a class="font-semibold underline" href={`${base}/prekrsaj/${n.id}`}>{n.naziv}</a>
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

	<Button variant="link" href="{base}/" class="h-11 px-0">← Nazad na pretragu</Button>
</div>