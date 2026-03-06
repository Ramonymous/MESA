<script lang="ts">
	import type { ComponentType } from 'svelte';
	import type { Snippet } from 'svelte';

	let {
		title,
		description,
		icon: Icon,
		actions
	}: {
		title: string;
		description?: string;
		icon?: ComponentType;
		actions?: Snippet;
	} = $props();
</script>

<div class="flex items-center justify-between gap-4">
	<div class="space-y-1">
		<h2 class="flex items-center gap-2 text-base font-semibold">
			{#if Icon}
				<Icon class="h-4 w-4" />
			{/if}
			{title}
		</h2>
		{#if description}
			<p class="text-sm text-muted-foreground">{description}</p>
		{/if}
	</div>
	{#if actions}
		<div class="flex items-center gap-2">
			{@render actions()}
		</div>
	{/if}
</div>
