<script lang="ts">
	import { base } from '$app/paths';
	import { page } from '$app/state';
	import { Button } from '$lib/components/ui/button';
	import { ArrowLeft } from '@lucide/svelte';

	const naslov = $derived(page.status === 404 ? 'Stranica nije pronađena' : 'Došlo je do greške');
	const opis = $derived(
		page.status === 404
			? 'Tražena stranica ne postoji ili je adresa pogrešno upisana.'
			: (page.error?.message ?? 'Pokušajte ponovo.')
	);
</script>

<div class="space-y-4">
	<h1 class="text-2xl font-bold tracking-tight sm:text-3xl">{naslov}</h1>
	<p class="text-sm text-muted-foreground">{opis}</p>
	<Button href="{base}/" class="rounded-full">
		<ArrowLeft aria-hidden="true" />
		Nazad na pretragu
	</Button>
</div>
