<script lang="ts">
	import { Info } from '@lucide/svelte';

	let { sourceHref = 'https://www.parlament.ba/law/LawDetails?lawId=1218' }: {
		sourceHref?: string;
	} = $props();
</script>

<p class="flex items-start gap-1.5 text-xs text-muted-foreground">
	<Info size={15} class="mt-0.5 shrink-0" aria-hidden="true" />
	<span>
		Aplikacija služi kao pomoćno sredstvo za brzo pronalaženje propisa. U slučaju neslaganja,
		mjerodavan je tekst objavljen u „Službenom glasniku Bosne i Hercegovine“.
		<a class="text-primary underline" href={sourceHref} target="_blank" rel="noreferrer"
			>Izvor: Parlamentarna skupština BiH, lawId=1218</a
		>.
	</span>
</p>
