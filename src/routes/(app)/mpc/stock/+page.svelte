<script lang="ts">
	import PageHeader from '$lib/components/page-header.svelte';
	import StatusBadge from '$lib/components/status-badge.svelte';
	import * as Dialog from '$lib/components/ui/dialog';
	import { printLot, printLots } from '$lib/utils/print';

	let { data } = $props();

	let openDialog: number | null = $state(null);
	let selectedLots: number[] = $state([]);
</script>

<PageHeader breadcrumbs={[{ label: 'MPC' }, { label: 'Raw Material Stock' }]} />

<div class="flex flex-1 flex-col gap-6 p-4">
	<div class="flex items-center justify-between">
		<div>
			<h2 class="text-lg font-semibold">Raw Material Stock</h2>
			<p class="text-sm text-muted-foreground">{data.stock.length} materials in stock</p>
		</div>
	</div>

	<div class="overflow-x-auto rounded-lg border">
		<table class="w-full text-sm">
			<thead>
				<tr class="border-b bg-muted/50">
					<th class="px-4 py-3 text-left font-medium">Code</th>
					<th class="px-4 py-3 text-left font-medium">Specifications</th>
					<th class="px-4 py-3 text-left font-medium">Category</th>
					<th class="px-4 py-3 text-right font-medium">Available Qty</th>
					<th class="px-4 py-3 text-center font-medium">Total Lots</th>
				</tr>
			</thead>
			<tbody>
				{#each data.stock as item}
					<tr class="border-b last:border-0 hover:bg-muted/30">
						<td class="px-4 py-3 font-mono font-medium">{item.product_code}</td>
						<td class="px-4 py-3 text-muted-foreground">{item.specs.trim()}</td>
						<td class="px-4 py-3"><StatusBadge status={item.product_category} /></td>
						<td class="px-4 py-3 text-right font-medium">{item.total_quantity.toLocaleString()}</td>
						<td class="px-4 py-3 text-center">
							<button
								onclick={() => (openDialog = item.product_id)}
								class="inline-flex items-center justify-center rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary hover:bg-primary/20"
							>
								{item.lot_count} lot{item.lot_count > 1 ? 's' : ''}
							</button>
						</td>
					</tr>
				{:else}
					<tr>
						<td colspan="5" class="px-4 py-8 text-center text-muted-foreground"
							>No raw materials in stock.</td
						>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</div>

{#each data.stock as item}
	<Dialog.Root
		open={openDialog === item.product_id}
		onOpenChange={(open) => (open ? (openDialog = item.product_id) : (openDialog = null))}
	>
		<Dialog.Content class="max-w-2xl">
			<Dialog.Header>
				<Dialog.Title>Lots for {item.product_code}</Dialog.Title>
				<Dialog.Description>
					{item.specs.trim()} - Total: {item.total_quantity.toLocaleString()}
				</Dialog.Description>
			</Dialog.Header>
			<div class="max-h-[60vh] overflow-y-auto">
				<table class="w-full text-sm">
					<thead>
						<tr class="border-b bg-muted/50">
							<th class="px-3 py-2 text-left font-medium">Lot Number</th>
							<th class="px-3 py-2 text-left font-medium">Source</th>
							<th class="px-3 py-2 text-left font-medium">Supplier</th>
							<th class="px-3 py-2 text-right font-medium">Original</th>
							<th class="px-3 py-2 text-right font-medium">Available</th>
							<th class="px-3 py-2 text-left font-medium">Received</th>
							<th class="px-3 py-2 text-center font-medium">Print</th>
						</tr>
					</thead>
					<tbody>
						{#each data.lotsByProduct[item.product_id] ?? [] as lot}
							<tr class="border-b">
								<td class="px-3 py-2 font-mono text-xs">{lot.lot_number}</td>
								<td class="px-3 py-2">
									<span
										class:text-amber-600={lot.source === 'PRODUCED'}
										class:text-blue-600={lot.source === 'PURCHASED'}
									>
										{lot.source}
									</span>
								</td>
								<td class="px-3 py-2 text-muted-foreground">{lot.supplier ?? '—'}</td>
								<td class="px-3 py-2 text-right text-muted-foreground"
									>{lot.quantity.toLocaleString()}</td
								>
								<td class="px-3 py-2 text-right font-medium"
									>{lot.available_qty.toLocaleString()}</td
								>
								<td class="px-3 py-2 text-muted-foreground">{lot.received_date}</td>
								<td class="px-3 py-2 text-center">
									<button class="text-blue-600 hover:underline" onclick={() => printLot(lot.id)}>
										Print
									</button>
								</td>
							</tr>
						{:else}
							<tr>
								<td colspan="7" class="px-3 py-4 text-center text-muted-foreground"
									>No lots found.</td
								>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
			<Dialog.Footer>
				<Dialog.Close class="rounded-md border px-4 py-2 text-sm hover:bg-muted">Close</Dialog.Close
				>
			</Dialog.Footer>
		</Dialog.Content>
	</Dialog.Root>
{/each}
