<script lang="ts">
	import { base } from '$app/paths';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import { KANTONI, brojStavki } from '$lib/kantoni';
	import { odabraniKanton, postaviKanton } from '$lib/kantonskiIzbor';
	import { Check, ChevronRight } from '@lucide/svelte';

	function brojTekst(broj: number): string {
		if (broj === 0) return 'Nema unesenih propisa';
		return `${broj} ${broj === 1 ? 'stavka' : broj <= 4 ? 'stavke' : 'stavki'}`;
	}
</script>

<div class="space-y-4">
	<PageHeader
		title="Kantonalni priručnici"
		subtitle="10 kantona Federacije BiH — kantonalni propisi uz ZOBS BiH"
		back={{ href: `${base}/`, label: 'Pretraga' }}
	/>

	<Card.Root class="border-dashed">
		<Card.Content class="space-y-2 p-4 text-sm text-muted-foreground">
			<p>
				Kantonalni propisi važe samo na području svog kantona. Odaberite kanton da se njegovi unosi
				prikažu uz ZOBS prekršaje i članove zakona, uvijek odvojeno u odjeljku „Kantonalno“. ZOBS
				tekst i kazne se ne mijenjaju.
			</p>
			{#if $odabraniKanton}
				{@const izabrani = KANTONI.find((k) => k.id === $odabraniKanton)}
				<div class="flex flex-wrap items-center gap-2 text-foreground">
					<span>Odabran kanton: <strong>{izabrani?.naziv}</strong></span>
					<Button variant="ghost" size="sm" class="h-11" onclick={() => postaviKanton('')}>
						Poništi
					</Button>
				</div>
			{/if}
		</Card.Content>
	</Card.Root>

	<ul class="grid gap-2">
		{#each KANTONI as k}
			{@const broj = brojStavki(k.id)}
			{@const izabran = $odabraniKanton === k.id}
			<li>
				<Card.Root class="min-w-0 transition-colors hover:ring-primary">
					<Card.Content class="flex items-center gap-1 p-1 pl-3">
						<a
							href={`${base}/kantoni/${k.id}`}
							class="flex min-h-12 min-w-0 flex-1 items-center gap-2 py-1.5"
						>
							<span class="min-w-0 flex-1">
								<span class="flex flex-wrap items-center gap-1.5">
									<span class="truncate text-sm font-semibold">{k.naziv}</span>
									<Badge variant="outline" class="h-5 px-1.5 text-[11px]">{k.kratica}</Badge>
									{#if izabran}
										<Badge variant="secondary" class="h-5 px-1.5 text-[11px]">Odabran</Badge>
									{/if}
								</span>
								<span class="block text-xs text-muted-foreground">{brojTekst(broj)}</span>
							</span>
							<ChevronRight size={18} class="shrink-0 text-muted-foreground" aria-hidden="true" />
						</a>
						<Button
							variant={izabran ? 'secondary' : 'outline'}
							size="sm"
							class="h-11 shrink-0 rounded-full"
							aria-pressed={izabran}
							aria-label={izabran ? `Poništi odabir kantona ${k.naziv}` : `Odaberi kanton ${k.naziv}`}
							onclick={() => postaviKanton(izabran ? '' : k.id)}
						>
							{#if izabran}<Check size={16} aria-hidden="true" />{/if}
							{izabran ? 'Odabran' : 'Odaberi'}
						</Button>
					</Card.Content>
				</Card.Root>
			</li>
		{/each}
	</ul>
</div>
