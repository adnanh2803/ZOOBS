<script lang="ts">
	let {
		label,
		value,
		tone = 'default'
	}: {
		label: string;
		value: string;
		tone?: 'default' | 'warning' | 'danger';
	} = $props();

	const ton: Record<string, string> = {
		default: 'bg-card',
		warning: 'border-warning-border bg-warning-bg',
		danger: 'border-danger-border bg-danger-bg'
	};
	const boja: Record<string, string> = {
		default: 'text-foreground',
		warning: 'text-warning',
		danger: 'text-danger'
	};
</script>

<div class="rounded-xl border p-3 text-center {ton[tone]}">
	<p class="text-xs text-muted-foreground">{label}</p>
	<p class="mt-0.5 text-lg font-bold tabular-nums {boja[tone]}">{value}</p>
</div>
