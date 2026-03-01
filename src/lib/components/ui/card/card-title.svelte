<script lang="ts">
	import { cn } from '$lib/utils.js';
	import type { HTMLAttributes } from 'svelte/elements';
	import type { Snippet } from 'svelte';

	type Props = HTMLAttributes<HTMLHeadingElement> & {
		children?: Snippet;
	};

	let { class: className, children, ...restProps }: Props = $props();
</script>

<h3 class={cn('leading-none font-semibold tracking-tight', className)} {...restProps}>
	{#if children}
		{@render children()}
	{/if}
</h3>
