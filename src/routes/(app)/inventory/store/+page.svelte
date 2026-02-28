<script lang="ts">
	import PageHeader from '$lib/components/page-header.svelte';
	import StatusBadge from '$lib/components/status-badge.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
</script>

<PageHeader breadcrumbs={[{ label: 'Inventory' }, { label: 'LINE Store' }]} />

<div class="flex flex-1 flex-col gap-4 p-4">
	<div>
		<h2 class="text-lg font-semibold">LINE Store</h2>
		<p class="text-sm text-muted-foreground">{data.store.length} active lots</p>
	</div>

	<div class="rounded-lg border overflow-x-auto">
		<table class="w-full text-sm">
			<thead>
				<tr class="border-b bg-muted/50">
					<th class="px-4 py-3 text-left font-medium">Lot Number</th>
					<th class="px-4 py-3 text-left font-medium">Product</th>
					<th class="px-4 py-3 text-left font-medium">Category</th>
					<th class="px-4 py-3 text-left font-medium">Quantity</th>
					<th class="px-4 py-3 text-left font-medium">Confirmed</th>
				</tr>
			</thead>
			<tbody>
				{#each data.store as item}
					<tr class="border-b last:border-0 hover:bg-muted/30">
						<td class="px-4 py-3 font-mono text-xs">{item.lot_number}</td>
						<td class="px-4 py-3 font-mono text-xs">{item.product_code}</td>
						<td class="px-4 py-3"><StatusBadge status={item.product_category} /></td>
						<td class="px-4 py-3">{item.quantity}</td>
						<td class="px-4 py-3 text-muted-foreground">{item.confirmed_at ?? '—'}</td>
					</tr>
				{:else}
					<tr><td colspan="5" class="px-4 py-8 text-center text-muted-foreground">LINE Store is empty.</td></tr>
				{/each}
			</tbody>
		</table>
	</div>
</div>
