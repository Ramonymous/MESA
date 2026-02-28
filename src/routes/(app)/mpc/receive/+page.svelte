<script lang="ts">
	import { enhance } from '$app/forms';
	import PageHeader from '$lib/components/page-header.svelte';
	import StatusBadge from '$lib/components/status-badge.svelte';
	import type { PageData, ActionData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	let rows = $state([{ product_id: '', qty: 1, supplier_lot_number: '' }]);

	function addRow() {
		rows = [...rows, { product_id: '', qty: 1, supplier_lot_number: '' }];
	}

	function deleteRow(index: number) {
		if (rows.length > 1) {
			rows = rows.filter((_, i) => i !== index);
		}
	}

	const today = new Date().toISOString().slice(0, 10);

	function getProductCategory(productId: string) {
		const p = data.rawMaterialProducts.find((p) => String(p.id) === productId);
		return p?.category;
	}
</script>

<PageHeader breadcrumbs={[{ label: 'MPC' }, { label: 'Receive Material' }]} />

<div class="flex flex-1 flex-col gap-6 p-4">
	<form
		method="POST"
		action="?/receive"
		use:enhance={() => {
			return async ({ result, update }) => {
				if (result.type === 'success' && form?.success) {
					rows = [{ product_id: '', qty: 1, supplier_lot_number: '' }];
				}
				await update();
			};
		}}
		class="rounded-lg border bg-card p-6"
	>
		<h3 class="mb-4 text-lg font-semibold">Receipt Header</h3>
		<div class="mb-6 grid grid-cols-2 gap-4">
			<div class="space-y-1">
				<label class="text-sm font-medium" for="date">Date</label>
				<input
					id="date"
					name="date"
					type="date"
					required
					value={today}
					class="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
				/>
			</div>
			<div class="space-y-1">
				<label class="text-sm font-medium" for="supplier">Supplier</label>
				<input
					id="supplier"
					name="supplier"
					type="text"
					required
					placeholder="Enter supplier name"
					class="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
				/>
			</div>
		</div>

		<h3 class="mb-4 text-lg font-semibold">Items</h3>
		<div class="mb-4 overflow-x-auto rounded-lg border">
			<table class="w-full text-sm">
				<thead>
					<tr class="border-b bg-muted/50">
						<th class="px-4 py-3 text-left font-medium">Product</th>
						<th class="px-4 py-3 text-left font-medium">Category</th>
						<th class="px-4 py-3 text-left font-medium">Qty</th>
						<th class="px-4 py-3 text-left font-medium">Supplier Lot No.</th>
						<th class="w-10"></th>
					</tr>
				</thead>
				<tbody>
					{#each rows as row, i}
						<tr class="border-b">
							<td class="p-2">
								<select
									name="items[{i}][product_id]"
									bind:value={row.product_id}
									required
									class="w-full rounded-md border bg-background px-2 py-1.5 text-sm"
								>
									<option value="">Select...</option>
									{#each data.rawMaterialProducts as p}
										<option value={p.id}>{p.code}</option>
									{/each}
								</select>
							</td>
							<td class="p-2">
								<StatusBadge status={getProductCategory(row.product_id) ?? ''} />
							</td>
							<td class="p-2">
								<input
									name="items[{i}][qty]"
									type="number"
									min="1"
									bind:value={row.qty}
									required
									class="w-24 rounded-md border bg-background px-2 py-1.5 text-sm"
								/>
							</td>
							<td class="p-2">
								<input
									name="items[{i}][supplier_lot_number]"
									type="text"
									bind:value={row.supplier_lot_number}
									required
									class="w-full rounded-md border bg-background px-2 py-1.5 font-mono text-sm"
								/>
							</td>
							<td class="p-2">
								<button
									type="button"
									onclick={() => deleteRow(i)}
									disabled={rows.length === 1}
									class="rounded p-1 text-muted-foreground hover:bg-muted hover:text-destructive disabled:opacity-50"
									aria-label="Delete row"
									title="Delete row"
								>
									<svg
										xmlns="http://www.w3.org/2000/svg"
										width="16"
										height="16"
										viewBox="0 0 24 24"
										fill="none"
										stroke="currentColor"
										stroke-width="2"
										stroke-linecap="round"
										stroke-linejoin="round"
										><path d="M3 6h18" /><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" /><path
											d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"
										/></svg
									>
								</button>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>

		<button
			type="button"
			onclick={addRow}
			class="mb-4 rounded-md border px-3 py-1.5 text-sm hover:bg-muted"
		>
			+ Add Item
		</button>

		{#if form?.error}
			<div class="mb-4 rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
				{form.error}
			</div>
		{/if}

		<button
			type="submit"
			class="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
		>
			Submit Receipt
		</button>
	</form>

	<div>
		<h2 class="mb-4 text-lg font-semibold">Received Lots History</h2>
		<div class="overflow-x-auto rounded-lg border">
			<table class="w-full text-sm">
				<thead>
					<tr class="border-b bg-muted/50">
						<th class="px-4 py-3 text-left font-medium">Lot Number</th>
						<th class="px-4 py-3 text-left font-medium">Product</th>
						<th class="px-4 py-3 text-left font-medium">Category</th>
						<th class="px-4 py-3 text-left font-medium">Supplier</th>
						<th class="px-4 py-3 text-left font-medium">Supplier Lot</th>
						<th class="px-4 py-3 text-right font-medium">Qty</th>
						<th class="px-4 py-3 text-left font-medium">Received</th>
					</tr>
				</thead>
				<tbody>
					{#each data.lots as lot}
						<tr class="border-b last:border-0 hover:bg-muted/30">
							<td class="px-4 py-3 font-mono text-xs">{lot.lot_number}</td>
							<td class="px-4 py-3 font-mono text-xs">{lot.product_code}</td>
							<td class="px-4 py-3"><StatusBadge status={lot.product_category} /></td>
							<td class="px-4 py-3 text-muted-foreground">{lot.supplier ?? '—'}</td>
							<td class="px-4 py-3 text-muted-foreground">{lot.supplier_lot_number ?? '—'}</td>
							<td class="px-4 py-3 text-right">{lot.quantity.toLocaleString()}</td>
							<td class="px-4 py-3 text-muted-foreground">{lot.received_date}</td>
						</tr>
					{:else}
						<tr
							><td colspan="7" class="px-4 py-8 text-center text-muted-foreground"
								>No received lots yet.</td
							></tr
						>
					{/each}
				</tbody>
			</table>
		</div>
	</div>
</div>
