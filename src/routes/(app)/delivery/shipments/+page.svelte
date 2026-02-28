<script lang="ts">
	import { enhance } from '$app/forms';
	import PageHeader from '$lib/components/page-header.svelte';
	import StatusBadge from '$lib/components/status-badge.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	let filterStatus = $state('');
	const filtered = $derived(
		filterStatus ? data.shipments.filter(s => s.status === filterStatus) : data.shipments
	);
</script>

<PageHeader breadcrumbs={[{ label: 'Delivery' }, { label: 'Shipments' }]} />

<div class="flex flex-1 flex-col gap-4 p-4">
	<div class="flex items-center justify-between">
		<div>
			<h2 class="text-lg font-semibold">Shipments</h2>
			<p class="text-sm text-muted-foreground">{data.shipments.length} total</p>
		</div>
		<form method="POST" action="?/createShipment" use:enhance>
			<button type="submit" class="rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
				New Shipment
			</button>
		</form>
	</div>

	<div class="flex gap-2">
		{#each ['', 'DRAFT', 'CONFIRMED', 'SHIPPED'] as s}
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
					<th class="px-4 py-3 text-left font-medium">Shipment #</th>
					<th class="px-4 py-3 text-left font-medium">Status</th>
					<th class="px-4 py-3 text-left font-medium">Created By</th>
					<th class="px-4 py-3 text-left font-medium">Created</th>
					<th class="px-4 py-3 text-left font-medium">Shipped</th>
					<th class="px-4 py-3 text-right font-medium">Action</th>
				</tr>
			</thead>
			<tbody>
				{#each filtered as s}
					<tr class="border-b last:border-0 hover:bg-muted/30">
						<td class="px-4 py-3 font-mono text-xs">
							<a href="/delivery/shipments/{s.id}" class="hover:underline text-blue-600">{s.shipment_number}</a>
						</td>
						<td class="px-4 py-3"><StatusBadge status={s.status} /></td>
						<td class="px-4 py-3">{s.created_by_name ?? '—'}</td>
						<td class="px-4 py-3 text-muted-foreground">{s.created_at}</td>
						<td class="px-4 py-3 text-muted-foreground">{s.shipped_at ?? '—'}</td>
						<td class="px-4 py-3 text-right">
							<a href="/delivery/shipments/{s.id}" class="text-xs text-blue-600 hover:underline">View</a>
						</td>
					</tr>
				{:else}
					<tr><td colspan="6" class="px-4 py-8 text-center text-muted-foreground">No shipments yet.</td></tr>
				{/each}
			</tbody>
		</table>
	</div>
</div>
