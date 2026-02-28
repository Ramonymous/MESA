<script lang="ts">
	import { enhance } from '$app/forms';
	import PageHeader from '$lib/components/page-header.svelte';
	import StatusBadge from '$lib/components/status-badge.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	let filterStatus = $state('');
	const filtered = $derived(
		filterStatus ? data.repairs.filter((r) => r.status === filterStatus) : data.repairs
	);
</script>

<PageHeader breadcrumbs={[{ label: 'Stamping' }, { label: 'Repairs' }]} />

<div class="flex flex-1 flex-col gap-4 p-4">
	<div>
		<h2 class="text-lg font-semibold">Repairs</h2>
	</div>

	<div class="flex gap-2">
		{#each ['', 'PENDING', 'IN_REPAIR', 'COMPLETED'] as s}
			<button
				onclick={() => (filterStatus = s)}
				class="rounded-full px-3 py-1 text-xs border {filterStatus === s ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'}"
			>{s === '' ? 'All' : s}</button>
		{/each}
	</div>

	<div class="rounded-lg border overflow-x-auto">
		<table class="w-full text-sm">
			<thead>
				<tr class="border-b bg-muted/50">
					<th class="px-4 py-3 text-left font-medium">Work Order</th>
					<th class="px-4 py-3 text-left font-medium">Product</th>
					<th class="px-4 py-3 text-left font-medium">Shift</th>
					<th class="px-4 py-3 text-left font-medium">Qty In</th>
					<th class="px-4 py-3 text-left font-medium">Date</th>
					<th class="px-4 py-3 text-left font-medium">Status</th>
					<th class="px-4 py-3 text-right font-medium">Actions</th>
				</tr>
			</thead>
			<tbody>
				{#each filtered as r}
					<tr class="border-b last:border-0 hover:bg-muted/30">
						<td class="px-4 py-3 font-mono text-xs">{r.wo_number}</td>
						<td class="px-4 py-3 font-mono text-xs">{r.product_code ?? '—'}</td>
						<td class="px-4 py-3">{r.shift}</td>
						<td class="px-4 py-3">{r.quantity_in}</td>
						<td class="px-4 py-3 text-muted-foreground">{r.recorded_at ?? '—'}</td>
						<td class="px-4 py-3"><StatusBadge status={r.status} /></td>
						<td class="px-4 py-3 text-right flex gap-2 justify-end">
							{#if r.status === 'PENDING'}
								<form method="POST" action="?/startRepair" use:enhance class="inline">
									<input type="hidden" name="id" value={r.id} />
									<button type="submit" class="text-xs text-blue-600 hover:underline">Start</button>
								</form>
							{/if}
							{#if r.status === 'IN_REPAIR'}
								<a href="/stamping/repairs/{r.id}" class="text-xs text-green-600 hover:underline">Complete</a>
							{/if}
						</td>
					</tr>
				{:else}
					<tr><td colspan="7" class="px-4 py-8 text-center text-muted-foreground">No repairs found.</td></tr>
				{/each}
			</tbody>
		</table>
	</div>
</div>
