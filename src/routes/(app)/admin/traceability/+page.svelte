<script lang="ts">
	import PageHeader from '$lib/components/page-header.svelte';
	import StatusBadge from '$lib/components/status-badge.svelte';
	import * as Card from '$lib/components/ui/card';
	import * as Table from '$lib/components/ui/table';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Search, Package, ArrowRight, Scissors, Wrench, Box, Truck } from 'lucide-svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	let lotInput = $state('');
	let selectedShipment = $state('');
	let activeTab = $state<'raw' | 'line' | 'pc' | 'shipped'>('raw');

	function submitByLot() {
		if (!lotInput.trim()) return;
		window.location.href = `?lot=${encodeURIComponent(lotInput.trim())}`;
	}

	function submitByShipment() {
		if (!selectedShipment) return;
		window.location.href = `?shipment=${selectedShipment}`;
	}

	function traceLot(lotNumber: string) {
		window.location.href = `?lot=${encodeURIComponent(lotNumber)}`;
	}
</script>

<PageHeader breadcrumbs={[{ label: 'Admin' }, { label: 'Traceability' }]} />

<div class="flex flex-1 flex-col gap-6 p-4 md:p-6">
	<Card.Root>
		<Card.Header>
			<Card.Title class="flex items-center gap-2">
				<Search class="h-5 w-5" />
				Traceability Report
			</Card.Title>
			<Card.Description
				>Track materials and products from source to final destination</Card.Description
			>
		</Card.Header>
		<Card.Content>
			<form
				onsubmit={(e) => {
					e.preventDefault();
					submitByLot();
				}}
				class="flex gap-2"
			>
				<Input
					type="text"
					bind:value={lotInput}
					placeholder="Enter lot number (e.g. LOT-767RM-010326-001)"
					class="max-w-md font-mono"
				/>
				<Button type="submit">
					<Search class="mr-2 h-4 w-4" />
					Trace
				</Button>
			</form>
		</Card.Content>
	</Card.Root>

	{#if data.error}
		<Card.Root class="border-destructive">
			<Card.Content class="pt-6">
				<p class="text-destructive">{data.error}</p>
			</Card.Content>
		</Card.Root>
	{/if}

	{#if data.traces.length > 0}
		{#each data.traces as trace}
			<Card.Root>
				<Card.Header class="bg-muted/50">
					<Card.Title class="flex items-center gap-2 font-mono text-lg">
						<Package class="h-5 w-5" />
						{trace.lot_number}
					</Card.Title>
					<Card.Description>
						{trace.product_code} • <StatusBadge status={trace.product_category} />
						{#if trace.repair_quantity}
							<span class="text-amber-600">
								• Qty: {trace.quantity} + {trace.repair_quantity} (repaired)</span
							>
						{:else}
							<span> • Qty: {trace.quantity}</span>
						{/if}
					</Card.Description>
				</Card.Header>
				<Card.Content class="pt-4">
					{#snippet traceNode(node: typeof trace, depth?: number)}
						{@const d = depth ?? 0}
						<div class="relative {d > 0 ? 'ml-6 border-l-2 border-muted pl-4' : ''}">
							<div
								class="flex flex-wrap items-center gap-2 rounded-lg border p-3 {node.is_repair
									? 'border-amber-200 bg-amber-50'
									: node.source === 'REPAIR'
										? 'border-orange-200 bg-orange-50'
										: 'bg-muted/30'}"
							>
								<span class="font-mono text-sm font-semibold">{node.lot_number}</span>
								<ArrowRight class="h-4 w-4 text-muted-foreground" />
								<StatusBadge status={node.product_category} />

								{#if node.is_repair && node.repair_quantity}
									<span class="font-medium text-amber-600">× {node.repair_quantity} (repaired)</span
									>
								{:else}
									<span class="text-muted-foreground">×</span>
									<span class="font-medium">{node.quantity}</span>
								{/if}

								{#if node.specs && node.specs !== '-' && node.product_category.startsWith('RAW_MATERIALS')}
									<span class="ml-2 rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-700">
										{node.specs}
									</span>
								{/if}

								{#if node.weight_per_sheet && node.qty_per_sheet}
									<span class="ml-2 rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
										{node.weight_per_sheet}kg/sheet × {node.qty_per_sheet}pcs
									</span>
								{/if}

								{#if node.is_split_child && node.parent_lot_number}
									<span
										class="ml-2 flex items-center gap-1 rounded bg-purple-100 px-2 py-0.5 text-xs text-purple-800"
									>
										<Scissors class="h-3 w-3" />
										Split from: {node.parent_lot_number}
									</span>
								{/if}

								{#if node.is_repair && node.original_output_lot}
									<span
										class="ml-2 flex items-center gap-1 rounded bg-amber-100 px-2 py-0.5 text-xs text-amber-800"
									>
										<Wrench class="h-3 w-3" />
										Repair from: {node.original_output_lot}
									</span>
								{/if}

								{#if node.source === 'PURCHASED'}
									<span class="ml-2 rounded bg-green-100 px-2 py-0.5 text-xs text-green-800">
										Purchased
									</span>
									{#if node.supplier}
										<span class="text-sm text-muted-foreground">
											Supplier: {node.supplier}
										</span>
									{/if}
									{#if node.supplier_lot_number}
										<span class="text-sm text-muted-foreground">
											Supplier Lot: {node.supplier_lot_number}
										</span>
									{/if}
									{#if node.received_date}
										<span class="text-sm text-muted-foreground">
											Received: {node.received_date}
										</span>
									{/if}
								{:else if node.source === 'PRODUCED'}
									<span class="ml-2 rounded bg-blue-100 px-2 py-0.5 text-xs text-blue-800">
										Produced
									</span>
									{#if node.work_order_number}
										<span class="text-sm">
											WO: <span class="font-mono">{node.work_order_number}</span>
											(<StatusBadge status={node.work_order_type ?? ''} />)
										</span>
									{/if}
								{:else if node.source === 'REPAIR'}
									<span class="ml-2 rounded bg-amber-100 px-2 py-0.5 text-xs text-amber-800">
										Repaired
									</span>
									{#if node.work_order_number}
										<span class="text-sm">
											WO: <span class="font-mono">{node.work_order_number}</span>
										</span>
									{/if}
								{/if}

								{#if node.is_leaf && node.source !== 'REPAIR'}
									<span class="ml-2 rounded bg-red-100 px-2 py-0.5 text-xs text-red-800">
										◆ Raw Material
									</span>
								{/if}
							</div>

							{#if node.children.length > 0}
								<div class="mt-2 space-y-2">
									{#each node.children as child}
										{@render traceNode(child, d + 1)}
									{/each}
								</div>
							{/if}
						</div>
					{/snippet}

					{@render traceNode(trace)}
				</Card.Content>
			</Card.Root>
		{/each}
	{/if}

	<!-- Store Inventory Tabs -->
	<Card.Root>
		<Card.Header>
			<Card.Title class="flex items-center gap-2">
				<Box class="h-5 w-5" />
				Store Inventory
			</Card.Title>
			<Card.Description>Click on any lot to trace its journey</Card.Description>
		</Card.Header>
		<Card.Content>
			<div class="mb-4 flex gap-2 border-b">
				<button
					class="px-4 py-2 text-sm font-medium {activeTab === 'raw'
						? 'border-b-2 border-primary text-primary'
						: 'text-muted-foreground'}"
					onclick={() => (activeTab = 'raw')}
				>
					Raw Materials ({data.rawMaterials.length})
				</button>
				<button
					class="px-4 py-2 text-sm font-medium {activeTab === 'line'
						? 'border-b-2 border-primary text-primary'
						: 'text-muted-foreground'}"
					onclick={() => (activeTab = 'line')}
				>
					Line Store ({data.lineStoreLots.length})
				</button>
				<button
					class="px-4 py-2 text-sm font-medium {activeTab === 'pc'
						? 'border-b-2 border-primary text-primary'
						: 'text-muted-foreground'}"
					onclick={() => (activeTab = 'pc')}
				>
					PC Store ({data.pcStoreLots.length})
				</button>
				<button
					class="px-4 py-2 text-sm font-medium {activeTab === 'shipped'
						? 'border-b-2 border-primary text-primary'
						: 'text-muted-foreground'}"
					onclick={() => (activeTab = 'shipped')}
				>
					<Truck class="mr-1 inline h-4 w-4" />
					Shipped ({data.shippedLots.length})
				</button>
			</div>

			{#if activeTab === 'raw'}
				<div class="overflow-x-auto">
					<table class="w-full text-sm">
						<thead>
							<tr class="border-b bg-muted/50">
								<th class="px-3 py-2 text-left font-medium">Lot Number</th>
								<th class="px-3 py-2 text-left font-medium">Product</th>
								<th class="px-3 py-2 text-left font-medium">Category</th>
								<th class="px-3 py-2 text-left font-medium">Supplier</th>
								<th class="px-3 py-2 text-right font-medium">Qty</th>
								<th class="px-3 py-2 text-left font-medium">Received</th>
								<th class="px-3 py-2 text-center font-medium">Action</th>
							</tr>
						</thead>
						<tbody>
							{#each data.rawMaterials as lot}
								<tr class="border-b hover:bg-muted/30">
									<td class="px-3 py-2 font-mono text-xs">{lot.lot_number}</td>
									<td class="px-3 py-2 font-mono text-xs">{lot.product_code}</td>
									<td class="px-3 py-2"><StatusBadge status={lot.product_category} /></td>
									<td class="px-3 py-2 text-muted-foreground">{lot.supplier ?? '—'}</td>
									<td class="px-3 py-2 text-right font-medium">{lot.quantity}</td>
									<td class="px-3 py-2 text-muted-foreground">{lot.received_date ?? '—'}</td>
									<td class="px-3 py-2 text-center">
										<button
											class="text-blue-600 hover:underline"
											onclick={() => traceLot(lot.lot_number)}
										>
											Trace
										</button>
									</td>
								</tr>
							{:else}
								<tr
									><td colspan="7" class="px-3 py-6 text-center text-muted-foreground"
										>No raw materials found.</td
									></tr
								>
							{/each}
						</tbody>
					</table>
				</div>
			{:else if activeTab === 'line'}
				<div class="overflow-x-auto">
					<table class="w-full text-sm">
						<thead>
							<tr class="border-b bg-muted/50">
								<th class="px-3 py-2 text-left font-medium">Lot Number</th>
								<th class="px-3 py-2 text-left font-medium">Product</th>
								<th class="px-3 py-2 text-left font-medium">Source</th>
								<th class="px-3 py-2 text-right font-medium">Qty</th>
								<th class="px-3 py-2 text-left font-medium">Received</th>
								<th class="px-3 py-2 text-center font-medium">Action</th>
							</tr>
						</thead>
						<tbody>
							{#each data.lineStoreLots as lot}
								<tr class="border-b hover:bg-muted/30">
									<td class="px-3 py-2 font-mono text-xs">{lot.lot_number}</td>
									<td class="px-3 py-2 font-mono text-xs">{lot.product_code}</td>
									<td class="px-3 py-2">
										<span
											class:text-amber-600={lot.source === 'PRODUCED'}
											class:text-blue-600={lot.source === 'PURCHASED'}
										>
											{lot.source}
										</span>
									</td>
									<td class="px-3 py-2 text-right font-medium">{lot.quantity}</td>
									<td class="px-3 py-2 text-muted-foreground">{lot.received_date ?? '—'}</td>
									<td class="px-3 py-2 text-center">
										<button
											class="text-blue-600 hover:underline"
											onclick={() => traceLot(lot.lot_number)}
										>
											Trace
										</button>
									</td>
								</tr>
							{:else}
								<tr
									><td colspan="6" class="px-3 py-6 text-center text-muted-foreground"
										>No lots in Line Store.</td
									></tr
								>
							{/each}
						</tbody>
					</table>
				</div>
			{:else if activeTab === 'pc'}
				<div class="overflow-x-auto">
					<table class="w-full text-sm">
						<thead>
							<tr class="border-b bg-muted/50">
								<th class="px-3 py-2 text-left font-medium">Lot Number</th>
								<th class="px-3 py-2 text-left font-medium">Product</th>
								<th class="px-3 py-2 text-left font-medium">Source</th>
								<th class="px-3 py-2 text-left font-medium">Status</th>
								<th class="px-3 py-2 text-right font-medium">Qty</th>
								<th class="px-3 py-2 text-left font-medium">Received</th>
								<th class="px-3 py-2 text-center font-medium">Action</th>
							</tr>
						</thead>
						<tbody>
							{#each data.pcStoreLots as lot}
								<tr class="border-b hover:bg-muted/30">
									<td class="px-3 py-2 font-mono text-xs">{lot.lot_number}</td>
									<td class="px-3 py-2 font-mono text-xs">{lot.product_code}</td>
									<td class="px-3 py-2">
										<span
											class:text-amber-600={lot.source === 'PRODUCED'}
											class:text-blue-600={lot.source === 'PURCHASED'}
										>
											{lot.source}
										</span>
									</td>
									<td class="px-3 py-2">
										<StatusBadge status={lot.inventory_status ?? ''} />
									</td>
									<td class="px-3 py-2 text-right font-medium">{lot.quantity}</td>
									<td class="px-3 py-2 text-muted-foreground">{lot.received_date ?? '—'}</td>
									<td class="px-3 py-2 text-center">
										<button
											class="text-blue-600 hover:underline"
											onclick={() => traceLot(lot.lot_number)}
										>
											Trace
										</button>
									</td>
								</tr>
							{:else}
								<tr
									><td colspan="7" class="px-3 py-6 text-center text-muted-foreground"
										>No lots in PC Store.</td
									></tr
								>
							{/each}
						</tbody>
					</table>
				</div>
			{:else if activeTab === 'shipped'}
				<div class="overflow-x-auto">
					<table class="w-full text-sm">
						<thead>
							<tr class="border-b bg-muted/50">
								<th class="px-3 py-2 text-left font-medium">Lot Number</th>
								<th class="px-3 py-2 text-left font-medium">Product</th>
								<th class="px-3 py-2 text-left font-medium">Shipment</th>
								<th class="px-3 py-2 text-right font-medium">Qty</th>
								<th class="px-3 py-2 text-left font-medium">Shipped</th>
								<th class="px-3 py-2 text-center font-medium">Action</th>
							</tr>
						</thead>
						<tbody>
							{#each data.shippedLots as lot}
								<tr class="border-b hover:bg-muted/30">
									<td class="px-3 py-2 font-mono text-xs">{lot.lot_number}</td>
									<td class="px-3 py-2 font-mono text-xs">{lot.product_code}</td>
									<td class="px-3 py-2 font-mono text-xs">{lot.shipment_number}</td>
									<td class="px-3 py-2 text-right font-medium">{lot.quantity}</td>
									<td class="px-3 py-2 text-muted-foreground">{lot.shipped_at ?? '—'}</td>
									<td class="px-3 py-2 text-center">
										<button
											class="text-blue-600 hover:underline"
											onclick={() => traceLot(lot.lot_number)}
										>
											Trace
										</button>
									</td>
								</tr>
							{:else}
								<tr
									><td colspan="6" class="px-3 py-6 text-center text-muted-foreground"
										>No shipped lots.</td
									></tr
								>
							{/each}
						</tbody>
					</table>
				</div>
			{/if}
		</Card.Content>
	</Card.Root>
</div>
