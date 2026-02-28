<script lang="ts">
	import { enhance } from '$app/forms';
	import PageHeader from '$lib/components/page-header.svelte';
	import StatusBadge from '$lib/components/status-badge.svelte';
	import type { PageData, ActionData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	const s = $derived(data.shipment);
	const canEdit = $derived(s.status === 'DRAFT');
</script>

<PageHeader breadcrumbs={[
	{ label: 'Delivery' },
	{ label: 'Shipments', href: '/delivery/shipments' },
	{ label: s.shipment_number }
]} />

<div class="flex flex-1 flex-col gap-6 p-4">
	<!-- Shipment Header -->
	<div class="rounded-lg border p-4">
		<div class="flex items-center justify-between">
			<div class="flex items-center gap-3">
				<h2 class="font-semibold">{s.shipment_number}</h2>
				<StatusBadge status={s.status} />
			</div>
			<div class="flex gap-2">
				{#if s.status === 'DRAFT'}
					<form method="POST" action="?/confirmShipment" use:enhance>
						<button type="submit" class="rounded-md bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700">
							Confirm
						</button>
					</form>
				{/if}
				{#if s.status === 'CONFIRMED'}
					<form method="POST" action="?/shipShipment" use:enhance>
						<button
							type="submit"
							onclick={(e) => { if (!confirm('Mark as shipped?')) e.preventDefault(); }}
							class="rounded-md bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-700"
						>
							Ship
						</button>
					</form>
				{/if}
			</div>
		</div>
		<dl class="mt-3 grid grid-cols-2 gap-2 text-sm md:grid-cols-4">
			<div><dt class="text-muted-foreground">Created</dt><dd>{s.created_at}</dd></div>
			{#if s.shipped_at}
				<div><dt class="text-muted-foreground">Shipped</dt><dd>{s.shipped_at}</dd></div>
			{/if}
		</dl>
	</div>

	{#if form?.error}
		<div class="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{form.error}</div>
	{/if}

	{#if canEdit}
		<!-- Add item form -->
		<div class="rounded-lg border p-4">
			<h3 class="font-semibold mb-3">Add Items</h3>
			<form method="POST" action="?/addItem" use:enhance class="flex gap-2 items-end">
				<div class="flex-1 space-y-1">
					<label class="text-xs font-medium text-muted-foreground">Lot (PC_STORE Active)
					<select name="product_lot_id" required class="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring">
						<option value="">Select lot...</option>
						{#each data.availableLots as lot}
							<option value={lot.id}>{lot.lot_number} ({lot.product_code}) — {lot.quantity}</option>
						{/each}
					</select>
					</label>
				</div>
				<div class="w-24 space-y-1">
					<label class="text-xs font-medium text-muted-foreground">Qty
					<input name="quantity" type="number" min="1" required value="1" class="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring" />
					</label>
				</div>
				<button type="submit" class="rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">Add</button>
			</form>
		</div>
	{/if}

	<!-- Items table -->
	<div>
		<h3 class="font-semibold mb-2">Items ({data.items.length})</h3>
		<div class="rounded-lg border overflow-x-auto">
			<table class="w-full text-sm">
				<thead>
					<tr class="border-b bg-muted/50">
						<th class="px-4 py-3 text-left font-medium">Lot Number</th>
						<th class="px-4 py-3 text-left font-medium">Product</th>
						<th class="px-4 py-3 text-left font-medium">Quantity</th>
						{#if canEdit}
							<th class="px-4 py-3 text-right font-medium">Action</th>
						{/if}
					</tr>
				</thead>
				<tbody>
					{#each data.items as item}
						<tr class="border-b last:border-0">
							<td class="px-4 py-3 font-mono text-xs">{item.lot_number}</td>
							<td class="px-4 py-3 font-mono text-xs">{item.product_code}</td>
							<td class="px-4 py-3">{item.quantity}</td>
							{#if canEdit}
								<td class="px-4 py-3 text-right">
									<form method="POST" action="?/removeItem" use:enhance class="inline">
										<input type="hidden" name="id" value={item.id} />
										<button type="submit" class="text-xs text-red-600 hover:underline">Remove</button>
									</form>
								</td>
							{/if}
						</tr>
					{:else}
						<tr><td colspan="4" class="px-4 py-8 text-center text-muted-foreground">No items yet.</td></tr>
					{/each}
				</tbody>
			</table>
		</div>
	</div>
</div>
