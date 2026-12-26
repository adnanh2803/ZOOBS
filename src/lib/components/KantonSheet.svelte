<script lang="ts">
	import { onMount } from 'svelte';
	import { base } from '$app/paths';
	import { Button } from '$lib/components/ui/button';
	import { KANTONI, brojStavki, nadjiKanton } from '$lib/kantoni';
	import { odabraniKanton, postaviKanton } from '$lib/kantonskiIzbor';
	import { Check, MapPin, X } from '@lucide/svelte';

	let { otvoren = $bindable(false) }: { otvoren?: boolean } = $props();

	let dijalog = $state<HTMLDialogElement | null>(null);

	function zatvori() {
		dijalog?.close();
	}

	// Backdrop click closes the sheet (the dialog element itself, outside the panel).
	onMount(() => {
		const d = dijalog;
		if (!d) return;
		const pritisak = (e: PointerEvent) => {
			if (e.target !== d) return;
			const r = d.getBoundingClientRect();
			const unutra =
				e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
			if (!unutra) d.close();
		};
		d.addEventListener('pointerdown', pritisak);
		return () => d.removeEventListener('pointerdown', pritisak);
	});

	$effect(() => {
		const d = dijalog;
		if (!d) return;
		if (otvoren && !d.open) d.showModal();
		else if (!otvoren && d.open) d.close();
	});

	function izaberi(id: string) {
		postaviKanton(id);
		dijalog?.close();
	}
</script>

<dialog
	bind:this={dijalog}
	aria-label="Odaberi kanton"
	class="pitaj-dialog m-auto w-[calc(100%_-_2rem)] max-w-lg rounded-2xl border border-border bg-card p-0 text-foreground shadow-xl max-sm:top-auto max-sm:right-0 max-sm:bottom-0 max-sm:left-0 max-sm:m-0 max-sm:w-full max-sm:max-w-none max-sm:rounded-b-none"
	onclose={() => {
		if (otvoren) otvoren = false;
	}}
>
	<div class="max-h-[80dvh] overflow-y-auto p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-6">
		<div class="flex items-start justify-between gap-2">
			<h2 class="flex items-center gap-2 text-lg font-bold">
				<MapPin size={18} class="text-primary" aria-hidden="true" />
				Kanton
			</h2>
			<Button
				variant="ghost"
				size="icon"
				class="-mr-2 shrink-0 text-muted-foreground"
				onclick={zatvori}
				aria-label="Zatvori"
			>
				<X aria-hidden="true" />
			</Button>
		</div>

		<p class="mt-1 text-sm text-muted-foreground">
			Kantonalni propisi se prikazuju uz ZOBS u posebnom odjeljku „Kantonalno“ i ne mijenjaju ZOBS
			tekst ni kazne.
		</p>

		<ul class="mt-3 grid gap-1.5">
			<li>
				<button
					type="button"
					onclick={() => izaberi('')}
					aria-pressed={$odabraniKanton === ''}
					class="flex min-h-12 w-full items-center gap-2 rounded-xl border px-3 py-1.5 text-left transition-colors {$odabraniKanton ===
					''
						? 'border-primary bg-secondary'
						: 'border-border hover:bg-muted'}"
				>
					<span class="min-w-0 flex-1">
						<span class="block text-sm font-semibold">Bez kantona</span>
						<span class="block text-xs text-muted-foreground">Samo ZOBS BiH</span>
					</span>
					{#if $odabraniKanton === ''}
						<Check size={18} class="shrink-0 text-primary" aria-hidden="true" />
					{/if}
				</button>
			</li>
			{#each KANTONI as k}
				{@const broj = brojStavki(k.id)}
				<li>
					<button
						type="button"
						onclick={() => izaberi(k.id)}
						aria-pressed={$odabraniKanton === k.id}
						class="flex min-h-12 w-full items-center gap-2 rounded-xl border px-3 py-1.5 text-left transition-colors {$odabraniKanton ===
						k.id
							? 'border-primary bg-secondary'
							: 'border-border hover:bg-muted'}"
					>
						<span class="min-w-0 flex-1">
							<span class="block text-sm font-semibold">{k.naziv}</span>
							<span class="block text-xs text-muted-foreground"
								>{broj ? `${broj} ${broj === 1 ? 'stavka' : broj <= 4 ? 'stavke' : 'stavki'}` : 'nema unosa'}</span
							>
						</span>
						{#if $odabraniKanton === k.id}
							<Check size={18} class="shrink-0 text-primary" aria-hidden="true" />
						{/if}
					</button>
				</li>
			{/each}
		</ul>

		{#if $odabraniKanton}
			{@const izabrani = nadjiKanton($odabraniKanton)}
			{#if izabrani}
				<Button
					variant="outline"
					href={`${base}/kantoni/${izabrani.id}`}
					class="mt-3 h-11 w-full"
					onclick={zatvori}
				>
					Priručnik: {izabrani.naziv}
				</Button>
			{/if}
		{/if}
		<Button variant="ghost" href={`${base}/kantoni`} class="mt-1 h-11 w-full" onclick={zatvori}>
			Svi kantonalni priručnici
		</Button>
	</div>
</dialog>
