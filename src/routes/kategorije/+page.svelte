<script lang="ts">
	import { base } from '$app/paths';
	import { Badge } from '$lib/components/ui/badge';
	import * as Card from '$lib/components/ui/card';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import { violations } from '$lib/search';
	import { KATEGORIJE } from '$lib/types';
	import type { Component } from 'svelte';
	import {
		ArrowLeftRight,
		Building2,
		ClipboardList,
		Flame,
		Footprints,
		Gauge,
		IdCard,
		Lightbulb,
		Signpost,
		Smartphone,
		Truck,
		Wine
	} from '@lucide/svelte';

	const IKONE: Record<string, Component<any>> = {
		Brzina: Gauge,
		Alkohol: Wine,
		'Obijesna vožnja': Flame,
		'Dokumenti i registracija': IdCard,
		'Signalizacija i parkiranje': Signpost,
		'Pojas, kaciga i mobilni': Smartphone,
		'Preticanje i mimoilaženje': ArrowLeftRight,
		'Pješaci i bicikli': Footprints,
		'Svjetla i oprema': Lightbulb,
		'Teret i vuča': Truck,
		'Pravna lica': Building2,
		'Nezgoda i postupanje': ClipboardList
	};
</script>

<div class="space-y-4">
	<PageHeader title="Kategorije" subtitle="Prekršaji po vrsti propisa." />

	<ul class="grid gap-3">
		{#each KATEGORIJE as k}
			{@const n = violations.filter((v) => v.kategorija === k).length}
			{@const Ikona = IKONE[k] ?? ClipboardList}
			<li>
				<a href={`${base}/?kat=${encodeURIComponent(k)}`} class="block">
					<Card.Root class="transition-colors hover:ring-primary">
						<Card.Content class="flex items-center gap-3 p-4">
							<span
								class="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground"
							>
								<Ikona size={20} aria-hidden="true" />
							</span>
							<span class="min-w-0 flex-1 text-base font-semibold">{k}</span>
							<Badge variant="secondary" class="shrink-0">{n} zapisa</Badge>
						</Card.Content>
					</Card.Root>
				</a>
			</li>
		{/each}
	</ul>
</div>
