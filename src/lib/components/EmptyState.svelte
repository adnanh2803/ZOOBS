<script lang="ts">
	import type { Component, Snippet } from 'svelte';
	import * as Card from '$lib/components/ui/card';

	let {
		icon: Ikona,
		title,
		text,
		children
	}: {
		icon: Component<any>;
		title: string;
		text: string;
		children?: Snippet;
	} = $props();
</script>

<Card.Root class="border-dashed">
	<Card.Content class="flex flex-col items-center gap-1.5 p-6 text-center">
		<Ikona size={28} class="text-muted-foreground" aria-hidden="true" />
		<p class="font-semibold">{title}</p>
		<p class="text-sm text-muted-foreground">{text}</p>
		{@render children?.()}
	</Card.Content>
</Card.Root>
