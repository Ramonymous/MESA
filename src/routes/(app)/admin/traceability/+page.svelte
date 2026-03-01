<script lang="ts">
	import PageHeader from '$lib/components/page-header.svelte';
	import StatusBadge from '$lib/components/status-badge.svelte';
	import * as Card from '$lib/components/ui/card';
	import * as Table from '$lib/components/ui/table';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Search, Package, ArrowRight, Scissors, Wrench } from 'lucide-svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	let lotInput = $state('');
	let selectedShipment = $state('');

	function submitByLot() {
		if (!lotInput.trim()) return;
		window.location.href = `?lot=${encodeURIComponent(lotInput.trim())}`;
	}

	function submitByShipment() {
		if (!selectedShipment) return;
		window.location.href = `?shipment=${selectedShipment}`;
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
			<div class="grid grid-cols-1 gap-6 md:grid-cols-2">
				<form
					onsubmit={(e) => {
						e.preventDefault();
						submitByLot();
					}}
					class="space-y-3"
				>
					<label class="text-sm font-medium" for="lot-input">By Lot Number</label>
					<div class="flex gap-2">
						<Input
							id="lot-input"
							type="text"
							bind:value={lotInput}
							placeholder="Enter lot number (e.g. LOT-767RM-010326-001)"
							class="font-mono"
						/>
						<Button type="submit">
							<Search class="mr-2 h-4 w-4" />
							Trace
						</Button>
					</div>
				</form>

				<form
					onsubmit={(e) => {
						e.preventDefault();
						submitByShipment();
					}}
					class="space-y-3"
				>
					<label class="text-sm font-medium" for="shipment-select">By Shipment</label>
					<div class="flex gap-2">
						<select
							id="shipment-select"
							bind:value={selectedShipment}
							class="flex-1 rounded-md border bg-background px-3 py-2 text-sm"
						>
							<option value="">Select shipment...</option>
							{#each data.allShipments as s}
								<option value={s.id}>{s.shipment_number} ({s.status})</option>
							{/each}
						</select>
						<Button type="submit" variant="secondary">Trace All</Button>
					</div>
				</form>
			</div>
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
		{#each data.traces as trace, idx}
			<Card.Root>
				<Card.Header class="bg-muted/50">
					<Card.Title class="flex items-center gap-2 font-mono text-lg">
						<Package class="h-5 w-5" />
						{trace.lot_number}
					</Card.Title>
					<Card.Description>
						{trace.product_code} • <StatusBadge status={trace.product_category} /> • Qty: {trace.quantity}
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
								<span class="text-muted-foreground">×</span>
								<span class="font-medium">{node.quantity}</span>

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
</div>
