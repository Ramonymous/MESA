<script lang="ts">
	import PageHeader from '$lib/components/page-header.svelte';
	import StatusBadge from '$lib/components/status-badge.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	let filterStatus = $state('IN_PROGRESS');
	const filtered = $derived(
		filterStatus ? data.workOrders.filter((w) => w.status === filterStatus) : data.workOrders
	);
</script>

<PageHeader breadcrumbs={[{ label: 'Stamping' }, { label: 'Work Orders' }]} />

<div class="flex flex-1 flex-col gap-4 p-4">
	<div>
		<h2 class="text-lg font-semibold">Work Orders</h2>
	</div>

	<div class="flex gap-2 flex-wrap">
		{#each ['', 'DRAFT', 'IN_PROGRESS', 'COMPLETED'] as s}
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
					<th class="px-4 py-3 text-left font-medium">WO Number</th>
					<th class="px-4 py-3 text-left font-medium">Type</th>
					<th class="px-4 py-3 text-left font-medium">Product/Group</th>
					<th class="px-4 py-3 text-left font-medium">Qty</th>
					<th class="px-4 py-3 text-left font-medium">Scheduled</th>
					<th class="px-4 py-3 text-left font-medium">Status</th>
					<th class="px-4 py-3 text-right font-medium">Action</th>
				</tr>
			</thead>
			<tbody>
				{#each filtered as wo}
					<tr class="border-b last:border-0 hover:bg-muted/30">
						<td class="px-4 py-3 font-mono text-xs">{wo.wo_number}</td>
						<td class="px-4 py-3">{wo.type}</td>
						<td class="px-4 py-3 font-mono text-xs">{wo.product_code ?? wo.group_name ?? '—'}</td>
						<td class="px-4 py-3">{wo.quantity}</td>
						<td class="px-4 py-3 text-muted-foreground">{wo.scheduled_date}</td>
						<td class="px-4 py-3"><StatusBadge status={wo.status} /></td>
						<td class="px-4 py-3 text-right">
							<a href="/stamping/work-orders/{wo.id}" class="text-xs text-blue-600 hover:underline">Record Output</a>
						</td>
					</tr>
				{:else}
					<tr><td colspan="7" class="px-4 py-8 text-center text-muted-foreground">No work orders found.</td></tr>
				{/each}
			</tbody>
		</table>
	</div>
</div>
