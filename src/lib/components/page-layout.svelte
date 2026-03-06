<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		children
	}: {
		children: Snippet;
	} = $props();
</script>

<div class="flex flex-1 flex-col gap-6 p-4 md:p-6">
	{@render children()}
</div>
