<script lang="ts">
	import * as Card from '$lib/components/ui/card';
	import type { ComponentType } from 'svelte';

	let {
		label,
		value,
		icon: Icon,
		color = 'text-slate-600',
		bg = 'bg-slate-100 dark:bg-slate-900',
		href
	}: {
		label: string;
		value: number | string;
		icon: ComponentType;
		color?: string;
		bg?: string;
		href?: string;
	} = $props();
</script>

{#if href}
	<a {href}>
		<Card.Root
			class="transition-all hover:border-primary/50 hover:shadow-md dark:hover:border-indigo-500/30 dark:hover:shadow-[0_0_20px_-5px_rgba(99,102,241,0.2)]"
		>
			<Card.Content class="flex items-center gap-4 p-6">
				<div class="rounded-lg {bg} p-3">
					<Icon class="h-5 w-5 {color}" />
				</div>
				<div>
					<p class="text-2xl font-bold tracking-tight">{value}</p>
					<p class="text-sm text-muted-foreground">{label}</p>
				</div>
			</Card.Content>
		</Card.Root>
	</a>
{:else}
	<Card.Root>
		<Card.Content class="flex items-center gap-4 p-6">
			<div class="rounded-lg {bg} p-3">
				<Icon class="h-5 w-5 {color}" />
			</div>
			<div>
				<p class="text-2xl font-bold tracking-tight">{value}</p>
				<p class="text-sm text-muted-foreground">{label}</p>
			</div>
		</Card.Content>
	</Card.Root>
{/if}
