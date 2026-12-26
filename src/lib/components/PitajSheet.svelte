<script lang="ts">
	import { onMount } from 'svelte';
	import { base } from '$app/paths';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { pitaj } from '$lib/pitaj';
	import { odabraniKanton } from '$lib/kantonskiIzbor';
	import { BookOpen, CircleAlert, LoaderCircle, Search, Sparkles, X } from '@lucide/svelte';

	let {
		otvoren = $bindable(false),
		upitPocetni = '',
		pretrazi
	}: {
		/** Two-way: the page opens the sheet from its own Pitaj buttons. */
		otvoren?: boolean;
		/** Prefilled question — the current search text when there is one. */
		upitPocetni?: string;
		/** Runs the question as a normal search on the page behind the sheet. */
		pretrazi: (upit: string) => void;
	} = $props();

	const PRIMJERI = [
		'Kolika je kazna za vožnju bez pojasa?',
		'Alkohol 1,5 promila',
		'Šta je prekoračenje brzine 25 km/h?'
	];

	let dijalog = $state<HTMLDialogElement | null>(null);
	let upit = $state('');
	let polje = $state<HTMLInputElement | null>(null);
	let stanje = $state<'prazno' | 'cita' | 'gotovo'>('prazno');
	let ishod = $state<Awaited<ReturnType<typeof pitaj>> | null>(null);
	let poslaniUpit = $state('');

	function zatvori() {
		dijalog?.close();
	}

	// A click on the backdrop (the dialog element itself, outside the panel)
	// closes the sheet. Bound in JS so the dialog keeps no click handler.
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

	// Open/close from the page's bound `otvoren`, and start fresh on each open.
	$effect(() => {
		const d = dijalog;
		if (!d) return;
		if (otvoren && !d.open) {
			d.showModal();
			otvoreno();
		} else if (!otvoren && d.open) {
			d.close();
		}
	});

	function otvoreno() {
		upit = upitPocetni.trim();
		poslaniUpit = upit;
		ishod = null;
		stanje = 'prazno';
		window.setTimeout(() => {
			// On a phone the keyboard should come up with the field.
			if (window.matchMedia('(pointer: coarse)').matches) polje?.focus();
		}, 60);
	}

	async function posalji() {
		upit = upit.trim();
		if (stanje === 'cita' || upit.length < 2) return;
		poslaniUpit = upit;
		stanje = 'cita';
		ishod = null;
		ishod = await pitaj(upit, $odabraniKanton);
		stanje = 'gotovo';
	}

	function nadji(t: string) {
		zatvori();
		pretrazi(t);
	}
</script>

<dialog
	bind:this={dijalog}
	aria-label="Pitaj AI"
	class="pitaj-dialog m-auto w-[calc(100%_-_2rem)] max-w-lg rounded-2xl border border-border bg-card p-0 text-foreground shadow-xl max-sm:top-auto max-sm:right-0 max-sm:bottom-0 max-sm:left-0 max-sm:m-0 max-sm:w-full max-sm:max-w-none max-sm:rounded-b-none"
	onclose={() => {
		if (otvoren) otvoren = false;
	}}
>
	<div class="max-h-[80dvh] overflow-y-auto p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-6">
		<div class="flex items-start justify-between gap-2">
			<h2 class="flex items-center gap-2 text-lg font-bold">
				<Sparkles size={18} class="text-primary" aria-hidden="true" />
				Pitaj AI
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
			Pitaj priručnik svojim riječima — odgovor se pravi samo iz zapisa priručnika.
		</p>

		<form
			class="mt-3"
			onsubmit={(e) => {
				e.preventDefault();
				posalji();
			}}
		>
			<Input
				bind:ref={polje}
				bind:value={upit}
				type="text"
				enterkeyhint="send"
				autocapitalize="off"
				autocorrect="off"
				spellcheck={false}
				maxlength={300}
				placeholder="Npr. kazna za vožnju bez pojasa"
				aria-label="Pitanje za AI pomoćnika"
				class="h-12"
				onkeydown={(e) => {
					if (e.key === 'Enter') {
						e.preventDefault();
						posalji();
					}
				}}
			/>
			<Button type="submit" size="lg" class="mt-2 w-full" disabled={stanje === 'cita'}>
				{#if stanje === 'cita'}
					<LoaderCircle class="animate-spin" aria-hidden="true" />
				{/if}
				{stanje === 'cita' ? 'Razmišljam…' : 'Pitaj'}
			</Button>
		</form>

		{#if stanje === 'prazno'}
			<div
				class="mt-4 space-y-1.5 rounded-xl border border-dashed border-border p-3 text-sm text-muted-foreground"
			>
				<p class="font-semibold text-foreground">Primjeri pitanja</p>
				<ul class="list-inside list-disc space-y-0.5">
					{#each PRIMJERI as p}
						<li>{p}</li>
					{/each}
				</ul>
			</div>
		{/if}

		{#if stanje === 'cita'}
			<div
				class="mt-4 flex items-center gap-2 text-sm text-muted-foreground"
				role="status"
				aria-live="polite"
			>
				<LoaderCircle size={18} class="animate-spin" aria-hidden="true" />
				Razmišljam…
			</div>
		{/if}

		{#if stanje === 'gotovo' && ishod}
			{#if ishod.vrsta === 'odgovor'}
				<div class="mt-4 space-y-3" aria-live="polite">
					<div class="rounded-xl bg-secondary p-3 text-sm leading-relaxed whitespace-pre-line">
						{ishod.odgovor}
					</div>

					{#if ishod.izvori.length}
						<div>
							<h3 class="mb-2 text-xs font-bold tracking-wide text-muted-foreground uppercase">
								Izvori iz priručnika
							</h3>
							<ul class="space-y-2">
								{#each ishod.izvori as v (v.id)}
									<li>
										<a
											href="{base}/prekrsaj/{v.id}"
											class="block rounded-xl border border-border bg-card"
											onclick={zatvori}
										>
											<div class="flex min-w-0 flex-1 items-center justify-between gap-3 p-3">
													<div class="min-w-0">
														<p class="truncate text-sm font-semibold">{v.naziv}</p>
														<p class="mt-0.5 truncate text-xs text-muted-foreground">
															{v.clan_sankcije} · {v.kategorija}
															{#if v.status === 'nacrt'}
																<Badge variant="warning" class="ml-1 h-5 px-1.5 text-[11px]">Nacrt</Badge>
															{/if}
														</p>
													</div>
													<span class="shrink-0 text-base font-bold whitespace-nowrap tabular-nums">
														{v.kazna_min === v.kazna_max
															? `${v.kazna_min} KM`
															: `${v.kazna_min}–${v.kazna_max} KM`}
													</span>
												</div>
										</a>
									</li>
								{/each}
							</ul>
						</div>
					{/if}

					{#if ishod.kantonalniIzvori.length && ishod.kantonId}
						<div>
							<h3 class="mb-2 text-xs font-bold tracking-wide text-muted-foreground uppercase">
								Kantonalni izvori
							</h3>
							<ul class="space-y-2">
								{#each ishod.kantonalniIzvori as k (k.id)}
									<li>
										<a
											href="{base}/kantoni/{ishod.kantonId}#{k.id}"
											class="block rounded-xl border border-border bg-card p-3 text-sm font-semibold"
											onclick={zatvori}
										>
											{k.naslov}
										</a>
									</li>
								{/each}
							</ul>
						</div>
					{/if}

					<p class="text-xs text-muted-foreground">
						Odgovor je sastavljen samo iz navedenih zapisa. U slučaju neslaganja mjerodavan je
						tekst objavljen u „Službenom glasniku BiH“{#if ishod.kantonalniIzvori.length}, odnosno
							u službenim novinama kantona{/if} —
						<a
							class="text-primary underline"
							href="https://www.parlament.ba/law/LawDetails?lawId=1218"
							target="_blank"
							rel="noreferrer">izvor</a
						>.
					</p>
				</div>
			{:else if ishod.vrsta === 'nema'}
				<div
					class="mt-4 space-y-3 rounded-xl border border-dashed border-border p-3"
					aria-live="polite"
				>
					<p class="flex items-start gap-2 text-sm">
						<CircleAlert size={18} class="mt-0.5 shrink-0 text-warning" aria-hidden="true" />
						<span>Nema podatka u priručniku za ovo pitanje.</span>
					</p>
					<Button variant="outline" class="h-11 w-full" onclick={() => nadji(poslaniUpit)}>
						<Search aria-hidden="true" />
						Pretraži „{poslaniUpit}“
					</Button>
				</div>
			{:else if ishod.vrsta === 'nedostupno'}
				<div
					class="mt-4 space-y-3 rounded-xl border border-dashed border-border p-3"
					aria-live="polite"
				>
					<p class="flex items-start gap-2 text-sm">
						<CircleAlert size={18} class="mt-0.5 shrink-0 text-warning" aria-hidden="true" />
						<span>
							AI pomoćnik trenutno nije dostupan. Pretraga i tekst zakona rade i bez interneta.
						</span>
					</p>
					<Button variant="outline" class="h-11 w-full" onclick={() => nadji(poslaniUpit)}>
						<BookOpen aria-hidden="true" />
						Pretraži „{poslaniUpit}“
					</Button>
				</div>
			{:else}
				<div
					class="mt-4 space-y-3 rounded-xl border border-dashed border-border p-3"
					aria-live="polite"
				>
					<p class="flex items-start gap-2 text-sm">
						<CircleAlert size={18} class="mt-0.5 shrink-0 text-danger" aria-hidden="true" />
						<span>Došlo je do greške. Pokušajte ponovo ili pretražite ručno.</span>
					</p>
					<Button variant="outline" class="h-11 w-full" onclick={() => nadji(poslaniUpit)}>
						<BookOpen aria-hidden="true" />
						Pretraži „{poslaniUpit}“
					</Button>
				</div>
			{/if}
		{/if}
	</div>
</dialog>
