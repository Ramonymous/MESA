<script lang="ts">
	import { enhance } from '$app/forms';
	import PageHeader from '$lib/components/page-header.svelte';
	import StatusBadge from '$lib/components/status-badge.svelte';

	type BlankingProduct = {
		id: number;
		code: string;
		category: string;
		meta_data: Record<string, any>;
		bom_components: {
			component_code: string;
			component_category: string;
			quantity: number;
		}[];
	};

	let { data, form }: { data: { blankingProducts: BlankingProduct[] }; form: any } = $props();

	const today = new Date().toISOString().slice(0, 10);
	let rows = $state([{ product_id: '', quantity: 1 }]);

	function addRow() {
		rows = [...rows, { product_id: '', quantity: 1 }];
	}

	function deleteRow(index: number) {
		if (rows.length > 1) {
			rows = rows.filter((_, i) => i !== index);
		}
	}

	const totalQty = $derived(rows.reduce((s, r) => s + (Number(r.quantity) || 0), 0));

	const selectedProducts = $derived(() => {
		return rows
			.filter((r) => r.product_id)
			.map((r) => {
				const product = data.blankingProducts.find((p) => String(p.id) === r.product_id);
				return { ...product, qty: Number(r.quantity) || 0 };
			})
			.filter((p) => p.id);
	});
</script>

<PageHeader
	breadcrumbs={[
		{ label: 'Planner' },
		{ label: 'Work Orders', href: '/planner/work-orders' },
		{ label: 'New Blanking WO' }
	]}
/>

<div class="flex flex-1 flex-col gap-6 p-4">
	<div class="w-full">
		<h2 class="mb-2 text-xl font-semibold">Create Blanking Work Order</h2>
		<p class="mb-4 text-sm text-muted-foreground">
			Select BLANKING output product. Required input material will be determined by BOM.
		</p>

		{#if form?.error}
			<div
				class="mb-4 rounded-md border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive"
			>
				{form.error}
			</div>
		{/if}

		<form
			method="POST"
			action="?/create"
			use:enhance={() => {
				return async ({ result, update }) => {
					if (result.type === 'success') {
						rows = [{ product_id: '', quantity: 1 }];
					}
					await update();
				};
			}}
			class="space-y-6 rounded-lg border bg-card p-6"
		>
			<div>
				<label class="mb-2 block text-sm font-medium" for="scheduled_date">Scheduled Date</label>
				<input
					id="scheduled_date"
					name="scheduled_date"
					type="date"
					required
					value={today}
					class="w-full max-w-xs rounded-md border bg-background px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring"
				/>
			</div>

			<div>
				<h3 class="mb-4 text-sm font-semibold tracking-wide text-muted-foreground uppercase">
					Output Products (BLANKING)
				</h3>
				<div class="mb-4 overflow-x-auto">
					<table class="w-full text-sm">
						<thead>
							<tr class="border-b bg-muted/50">
								<th class="w-64 px-3 py-2 text-left font-medium">Output Product</th>
								<th class="w-32 px-3 py-2 text-left font-medium">Target Qty</th>
								<th class="w-10"></th>
							</tr>
						</thead>
						<tbody>
							{#each rows as row, i}
								{@const product = data.blankingProducts.find(
									(p) => String(p.id) === row.product_id
								)}
								<tr class="border-b">
									<td class="p-2">
										<select
											name="items[{i}][product_id]"
											bind:value={row.product_id}
											required
											class="w-full rounded-md border bg-background px-2 py-1.5 text-sm"
										>
											<option value="">Select output...</option>
											{#each data.blankingProducts as p}
												<option value={p.id}>{p.code}</option>
											{/each}
										</select>
									</td>
									<td class="p-2">
										<input
											name="items[{i}][quantity]"
											type="number"
											min="1"
											bind:value={row.quantity}
											required
											class="w-full rounded-md border bg-background px-2 py-1.5 text-sm"
										/>
									</td>
									<td class="p-2">
										<button
											type="button"
											onclick={() => deleteRow(i)}
											disabled={rows.length === 1}
											class="rounded p-1 text-muted-foreground hover:bg-muted hover:text-destructive disabled:opacity-50"
										>
											<svg
												xmlns="http://www.w3.org/2000/svg"
												width="16"
												height="16"
												viewBox="0 0 24 24"
												fill="none"
												stroke="currentColor"
												stroke-width="2"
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
			</div>

			{#if selectedProducts().length > 0}
				<div class="rounded-lg border border-blue-200 bg-blue-50 p-4">
					<h4 class="mb-2 font-semibold text-blue-900">Summary</h4>
					<div class="space-y-2 text-sm text-blue-800">
						{#each selectedProducts() as sp}
							<div class="flex items-center gap-4">
								<span class="font-mono font-medium">{sp.code}</span>
								<span>→ requires:</span>
								{#if sp.bom_components && sp.bom_components.length > 0}
									{#each sp.bom_components as bom}
										<span class="font-mono">{bom.component_code} × {bom.quantity * sp.qty}</span>
									{/each}
								{:else}
									<span class="text-amber-600">No BOM</span>
								{/if}
								<span class="text-muted-foreground">(qty: {sp.qty})</span>
							</div>
						{/each}
					</div>
				</div>
			{/if}

			<div class="flex items-center justify-between border-t pt-4">
				<p class="text-sm text-muted-foreground">
					Total: <span class="font-medium">{totalQty.toLocaleString()}</span> items
				</p>
				<div class="flex gap-3">
					<a
						href="/planner/work-orders"
						class="rounded-md border px-4 py-2.5 text-sm font-medium hover:bg-muted"
					>
						Cancel
					</a>
					<button
						type="submit"
						class="rounded-md bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
					>
						Create Work Order{totalQty > 1 ? 's' : ''}
					</button>
				</div>
			</div>
		</form>
	</div>
</div>
