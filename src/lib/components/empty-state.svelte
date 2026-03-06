<script lang="ts">
	import type { ComponentType } from 'svelte';

	let {
		icon: Icon,
		title,
		description
	}: {
		icon: ComponentType;
		title: string;
		description?: string;
	} = $props();
</script>

<div class="flex flex-col items-center justify-center gap-3 py-12 text-center">
	<div class="rounded-full bg-muted p-4">
		<Icon class="h-8 w-8 text-muted-foreground" />
	</div>
	<div class="space-y-1">
		<p class="text-sm font-medium text-muted-foreground">{title}</p>
		{#if description}
			<p class="text-xs text-muted-foreground/80">{description}</p>
		{/if}
	</div>
</div>
