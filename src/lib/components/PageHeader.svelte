<script lang="ts">
	import type { Snippet } from 'svelte';
	import { ArrowLeft } from '@lucide/svelte';
	import { Button } from '$lib/components/ui/button';

	let {
		title,
		subtitle,
		back,
		children
	}: {
		title: string;
		subtitle?: string;
		back?: { href: string; label: string };
		children?: Snippet;
	} = $props();
</script>

{#if back}
	<Button variant="ghost" href={back.href} class="-ml-4">
		<ArrowLeft aria-hidden="true" />
		{back.label}
	</Button>
{/if}

<div class="flex flex-col gap-1">
	<h1 class="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
	{#if subtitle}
		<p class="text-sm text-muted-foreground">{subtitle}</p>
	{/if}
	{@render children?.()}
</div>
