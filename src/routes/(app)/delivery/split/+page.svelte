<script lang="ts">
	import PageHeader from '$lib/components/page-header.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
</script>

<PageHeader breadcrumbs={[{ label: 'Delivery' }, { label: 'Split Labels' }]} />

<div class="flex flex-1 flex-col gap-4 p-4">
	<div>
		<h2 class="text-lg font-semibold">Lots Needing Split</h2>
		<p class="text-sm text-muted-foreground">{data.lots.length} lots exceed standard packing quantity</p>
	</div>

	<div class="rounded-lg border overflow-x-auto">
		<table class="w-full text-sm">
			<thead>
				<tr class="border-b bg-muted/50">
					<th class="px-4 py-3 text-left font-medium">Lot Number</th>
					<th class="px-4 py-3 text-left font-medium">Product</th>
					<th class="px-4 py-3 text-left font-medium">Qty</th>
					<th class="px-4 py-3 text-left font-medium">Standard Packing</th>
					<th class="px-4 py-3 text-right font-medium">Action</th>
				</tr>
			</thead>
			<tbody>
				{#each data.lots as lot}
					{@const meta = lot.meta_data}
					<tr class="border-b last:border-0 hover:bg-muted/30">
						<td class="px-4 py-3 font-mono text-xs">{lot.lot_number}</td>
						<td class="px-4 py-3 font-mono text-xs">{lot.product_code}</td>
						<td class="px-4 py-3">{lot.quantity}</td>
						<td class="px-4 py-3">{meta?.standard_packing ?? '—'}</td>
						<td class="px-4 py-3 text-right">
							<a href="/delivery/split/{lot.id}" class="text-xs text-blue-600 hover:underline">Split</a>
						</td>
					</tr>
				{:else}
					<tr><td colspan="5" class="px-4 py-8 text-center text-muted-foreground">No lots need splitting.</td></tr>
				{/each}
			</tbody>
		</table>
	</div>
</div>
