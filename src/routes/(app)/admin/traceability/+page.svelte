<script lang="ts">
	import PageHeader from '$lib/components/page-header.svelte';
	import StatusBadge from '$lib/components/status-badge.svelte';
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

<div class="flex flex-1 flex-col gap-6 p-4">
	<div class="rounded-lg border bg-card p-6">
		<h3 class="mb-4 text-lg font-semibold">Traceability Report</h3>

		<div class="grid grid-cols-1 gap-6 md:grid-cols-2">
			<form
				onsubmit={(e) => {
					e.preventDefault();
					submitByLot();
				}}
				class="space-y-3"
			>
				<label class="text-sm font-medium">By Lot Number</label>
				<div class="flex gap-2">
					<input
						type="text"
						bind:value={lotInput}
						placeholder="Enter lot number (e.g. LOT-767RM-010326-001)"
						class="flex-1 rounded-md border bg-background px-3 py-2 font-mono text-sm"
					/>
					<button
						type="submit"
						class="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
					>
						Trace
					</button>
				</div>
			</form>

			<form
				onsubmit={(e) => {
					e.preventDefault();
					submitByShipment();
				}}
				class="space-y-3"
			>
				<label class="text-sm font-medium">By Shipment</label>
				<div class="flex gap-2">
					<select
						bind:value={selectedShipment}
						class="flex-1 rounded-md border bg-background px-3 py-2 text-sm"
					>
						<option value="">Select shipment...</option>
						{#each data.allShipments as s}
							<option value={s.id}>{s.shipment_number} ({s.status})</option>
						{/each}
					</select>
					<button
						type="submit"
						class="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
					>
						Trace All
					</button>
				</div>
			</form>
		</div>
	</div>

	{#if data.error}
		<div class="rounded-lg border border-destructive bg-destructive/10 p-4 text-destructive">
			{data.error}
		</div>
	{/if}

	{#if data.traces.length > 0}
		{#each data.traces as trace, idx}
			<div class="rounded-lg border bg-card">
				<div class="border-b bg-muted/50 px-4 py-3">
					<h4 class="font-semibold">Trace {idx + 1}: {trace.lot_number}</h4>
					<p class="text-sm text-muted-foreground">
						{trace.product_code} • <StatusBadge status={trace.product_category} /> • Qty: {trace.quantity}
					</p>
				</div>
				<div class="p-4">
					{#snippet traceNode(node: typeof trace, depth?: number)}
						{@const d = depth ?? 0}
						<div class="relative {d > 0 ? 'ml-6 border-l border-muted pl-4' : ''}">
							<div class="flex flex-wrap items-center gap-2 rounded-md border bg-muted/30 p-3">
								<span class="font-mono text-sm font-medium">{node.lot_number}</span>
								<span class="text-muted-foreground">→</span>
								<StatusBadge status={node.product_category} />
								<span class="text-muted-foreground">×</span>
								<span class="text-sm">{node.quantity}</span>

								{#if node.is_split_child && node.parent_lot_number}
									<span class="ml-2 rounded bg-amber-100 px-2 py-0.5 text-xs text-amber-800">
										Split from: {node.parent_lot_number}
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
								{/if}

								{#if node.is_leaf}
									<span class="ml-2 rounded bg-red-100 px-2 py-0.5 text-xs text-red-800">
										◆ Purchased from supplier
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
				</div>
			</div>
		{/each}
	{/if}
</div>
