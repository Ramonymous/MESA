<script lang="ts">
	import { cn } from '$lib/utils.js';
	import type { HTMLAttributes } from 'svelte/elements';
	import type { Snippet } from 'svelte';

	type Props = HTMLAttributes<HTMLDivElement> & {
		children?: Snippet;
	};

	let { class: className, children, ...restProps }: Props = $props();
</script>

<div
	class={cn(
		'rounded-xl border bg-card text-card-foreground shadow transition-all dark:bg-card/80 dark:backdrop-blur-sm dark:hover:border-indigo-500/20 dark:hover:shadow-[0_0_20px_-5px_rgba(99,102,241,0.1)]',
		className
	)}
	{...restProps}
>
	{#if children}
		{@render children()}
	{/if}
</div>
