<script lang="ts">
	import { base } from '$app/paths';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import { zakon } from '$lib/zakon';
</script>

<div class="space-y-4">
	<div>
		<h1 class="text-2xl font-bold tracking-tight">{zakon.naslov}</h1>
		<p class="mt-1 text-sm text-muted-foreground">
			{zakon.verzija} · {zakon.clanovi.length} članova u {zakon.odsjeci.length} odsjeka
		</p>
	</div>

	<Card.Root class="border-dashed">
		<Card.Content class="space-y-1 p-4 text-xs text-muted-foreground">
			<p>
				⚠️ Tekst je preuzet iz neslužbenog prečišćenog teksta i služi kao pomoćno sredstvo.
				Mjerodavan je tekst objavljen u „Službenom glasniku Bosne i Hercegovine“.
			</p>
			<p>
				<a class="text-primary underline" href={zakon.izvor} target="_blank" rel="noreferrer"
					>Parlamentarna skupština BiH, lawId=1218</a
				>
				·
				<a class="text-primary underline" href={zakon.preuzimanje} target="_blank" rel="noreferrer"
					>Preuzimanje teksta (PDF)</a
				>
			</p>
		</Card.Content>
	</Card.Root>

	<nav class="grid gap-2 sm:grid-cols-2">
		{#each zakon.odsjeci as o}
			<a href={`#${o.id}`} class="block">
				<Card.Root class="transition-colors hover:border-primary">
					<Card.Content class="flex items-center justify-between gap-2 p-3">
						<span class="text-sm font-semibold">{o.naslov}</span>
						<Badge variant="secondary" class="shrink-0">{o.clanovi.length}</Badge>
					</Card.Content>
				</Card.Root>
			</a>
		{/each}
	</nav>

	{#each zakon.odsjeci as o}
		<section id={o.id} class="space-y-2 pt-2">
			<h2 class="text-lg font-bold tracking-tight">{o.naslov}</h2>
			<ul class="grid grid-cols-2 gap-2 sm:grid-cols-4">
				{#each o.clanovi as broj}
					<li>
						<a href={`${base}/zakon/${broj}`} class="block">
							<Card.Root class="transition-colors hover:border-primary">
								<Card.Content class="flex h-12 items-center p-3 text-sm font-medium">
									Član {broj}.
								</Card.Content>
							</Card.Root>
						</a>
					</li>
				{/each}
			</ul>
		</section>
	{/each}

	<Button variant="link" href="{base}/" class="h-11 px-0">← Nazad na pretragu</Button>
</div>
