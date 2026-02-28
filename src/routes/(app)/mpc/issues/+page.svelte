<script lang="ts">
	import PageHeader from '$lib/components/page-header.svelte';
	import StatusBadge from '$lib/components/status-badge.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	let filterStatus = $state('');
	const filtered = $derived(
		filterStatus ? data.workOrders.filter((w) => w.status === filterStatus) : data.workOrders
	);
</script>

<PageHeader breadcrumbs={[{ label: 'MPC' }, { label: 'Issue Material' }]} />

<div class="flex flex-1 flex-col gap-4 p-4">
	<div>
		<h2 class="text-lg font-semibold">Issue Material to Work Orders</h2>
		<p class="text-sm text-muted-foreground">
			Select a BLANKING or STAMPING work order to issue materials.
		</p>
	</div>

	<div class="flex gap-2">
		{#each ['', 'DRAFT', 'IN_PROGRESS'] as s}
			<button
				onclick={() => (filterStatus = s)}
				class="rounded-full border px-3 py-1 text-xs {filterStatus === s
					? 'bg-primary text-primary-foreground'
					: 'hover:bg-muted'}">{s === '' ? 'All' : s}</button
			>
		{/each}
	</div>

	<div class="overflow-x-auto rounded-lg border">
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
							{#if wo.status === 'DRAFT'}
								<a href="/mpc/issues/{wo.id}" class="text-xs text-blue-600 hover:underline"
									>Manage Issues</a
								>
							{:else if wo.status === 'IN_PROGRESS' || wo.status === 'COMPLETED'}
								<a href="/mpc/issues/{wo.id}" class="text-xs text-green-600 hover:underline"
									>View Issues</a
								>
							{/if}
						</td>
					</tr>
				{:else}
					<tr
						><td colspan="7" class="px-4 py-8 text-center text-muted-foreground"
							>No work orders found.</td
						></tr
					>
				{/each}
			</tbody>
		</table>
	</div>
</div>
