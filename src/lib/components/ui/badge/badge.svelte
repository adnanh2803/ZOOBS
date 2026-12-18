<script lang="ts" module>
	import { type VariantProps, tv } from "tailwind-variants";

	export const badgeVariants = tv({
		base: "h-6 gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2 [&>svg]:size-3.5! group/badge inline-flex w-fit shrink-0 items-center justify-center overflow-hidden whitespace-nowrap focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 [&>svg]:pointer-events-none",
		variants: {
			variant: {
				default: "border-transparent bg-primary text-primary-foreground [a]:hover:bg-primary/90",
				secondary: "border-transparent bg-secondary text-secondary-foreground [a]:hover:bg-secondary/80",
				success: "border-success-border bg-success-bg text-success",
				warning: "border-warning-border bg-warning-bg text-warning",
				danger: "border-danger-border bg-danger-bg text-danger",
				destructive: "border-danger-border bg-danger-bg text-danger",
				outline: "border-border text-foreground [a]:hover:bg-muted",
				ghost: "border-transparent hover:bg-muted hover:text-muted-foreground",
				link: "border-transparent text-primary underline-offset-4 hover:underline",
			},
		},
		defaultVariants: {
			variant: "default",
		},
	});

	export type BadgeVariant = VariantProps<typeof badgeVariants>["variant"];
</script>

<script lang="ts">
	import { cn, type WithElementRef } from "$lib/utils.js";
	import type { HTMLAnchorAttributes } from "svelte/elements";

	let {
		ref = $bindable(null),
		href,
		class: className,
		variant = "default",
		children,
		...restProps
	}: WithElementRef<HTMLAnchorAttributes> & {
		variant?: BadgeVariant;
	} = $props();
</script>

<svelte:element
	this={href ? "a" : "span"}
	bind:this={ref}
	data-slot="badge"
	{href}
	class={cn(badgeVariants({ variant }), className)}
	{...restProps}
>
	{@render children?.()}
</svelte:element>
