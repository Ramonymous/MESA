<script lang="ts">
	import { enhance } from '$app/forms';
	import PageHeader from '$lib/components/page-header.svelte';
	import { Input } from '$lib/components/ui/input';
	import * as Sheet from '$lib/components/ui/sheet';
	import { Combobox } from '$lib/components/ui/combobox';
	import type { PageData, ActionData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	let sheetOpen = $state(false);
	let editEntry: any = $state(null);
	let filterText = $state('');
	let selectedProductId = $state('');
	let selectedComponentId = $state('');

	const filteredEntries = $derived(
		data.bomEntries.filter(
			(e) =>
				e.product_code.toLowerCase().includes(filterText.toLowerCase()) ||
				e.component_code.toLowerCase().includes(filterText.toLowerCase())
		)
	);

	const productOptions = $derived(
		data.allProducts.map((p: any) => ({ value: String(p.id), label: `${p.code} (${p.category})` }))
	);

	const componentOptions = $derived(
		data.allProducts
			.filter((p: any) => String(p.id) !== selectedProductId)
			.map((p: any) => ({ value: String(p.id), label: `${p.code} (${p.category})` }))
	);

	function openCreate() {
		editEntry = null;
		selectedProductId = '';
		selectedComponentId = '';
		sheetOpen = true;
	}

	function openEdit(entry: any) {
		editEntry = { ...entry };
		selectedProductId = String(entry.product_id);
		selectedComponentId = String(entry.component_product_id);
		sheetOpen = true;
	}
</script>

<svelte:head>
	<title>Bill of Materials - MESA</title>
</svelte:head>

<PageHeader breadcrumbs={[{ label: 'Admin' }, { label: 'Bill of Materials' }]} />

<div class="flex flex-1 flex-col gap-4 p-4">
	<div class="flex items-center justify-between">
		<div>
			<h2 class="text-lg font-semibold">Bill of Materials</h2>
			<p class="text-sm text-muted-foreground">{filteredEntries.length} entries</p>
		</div>
		<button
			onclick={openCreate}
			class="rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
		>
			Add BOM Entry
		</button>
	</div>

	{#if form?.error}
		<div class="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{form.error}</div>
	{/if}

	<div>
		<Input
			type="text"
			placeholder="Filter by product or component code..."
			bind:value={filterText}
			class="max-w-sm"
		/>
	</div>

	<div class="overflow-x-auto rounded-lg border">
		<table class="w-full text-sm">
			<thead>
				<tr class="border-b bg-muted/50">
					<th class="px-4 py-3 text-left font-medium">Product</th>
					<th class="px-4 py-3 text-left font-medium">Component</th>
					<th class="px-4 py-3 text-right font-medium">Qty</th>
					<th class="px-4 py-3 text-right font-medium">Actions</th>
				</tr>
			</thead>
			<tbody>
				{#each filteredEntries as entry}
					<tr class="border-b last:border-0 hover:bg-muted/30">
						<td class="px-4 py-3 font-mono font-medium">{entry.product_code}</td>
						<td class="px-4 py-3 font-mono">{entry.component_code}</td>
						<td class="px-4 py-3 text-right">{entry.quantity}</td>
						<td class="px-4 py-3 text-right">
							<button
								onclick={() => openEdit(entry)}
								class="mr-2 text-xs text-blue-600 hover:underline">Edit</button
							>
							<form method="POST" action="?/delete" use:enhance class="inline">
								<input type="hidden" name="id" value={entry.id} />
								<button
									type="submit"
									onclick={(e) => {
										if (!confirm('Delete this BOM entry?')) e.preventDefault();
									}}
									class="text-xs text-red-600 hover:underline">Delete</button
								>
							</form>
						</td>
					</tr>
				{:else}
					<tr>
						<td colspan="4" class="px-4 py-8 text-center text-muted-foreground"
							>No BOM entries found.</td
						>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</div>

<Sheet.Root bind:open={sheetOpen}>
	<Sheet.Content side="right" class="w-[480px] overflow-y-auto">
		<Sheet.Header>
			<Sheet.Title>{editEntry ? 'Edit BOM Entry' : 'New BOM Entry'}</Sheet.Title>
		</Sheet.Header>
		<form
			method="POST"
			action={editEntry ? '?/update' : '?/create'}
			use:enhance={() => {
				return async ({ result, update }) => {
					if (result.type === 'success') sheetOpen = false;
					await update();
				};
			}}
			class="mt-4 space-y-4 px-6"
		>
			{#if editEntry}
				<input type="hidden" name="id" value={editEntry.id} />
			{/if}

			<div class="space-y-1">
				<label class="text-sm font-medium" for="product_id">Product</label>
				{#if editEntry}
					<div class="rounded-md border bg-muted/50 px-3 py-2 text-sm opacity-60">
						{editEntry.product_code}
					</div>
					<input type="hidden" name="product_id" value={editEntry.product_id} />
				{:else}
					<Combobox
						id="product_id"
						options={productOptions}
						bind:value={selectedProductId}
						name="product_id"
						placeholder="Select product..."
						searchPlaceholder="Search products..."
					/>
				{/if}
			</div>

			<div class="space-y-1">
				<label class="text-sm font-medium" for="component_product_id">Component</label>
				{#if editEntry}
					<div class="rounded-md border bg-muted/50 px-3 py-2 text-sm opacity-60">
						{editEntry.component_code}
					</div>
					<input type="hidden" name="component_product_id" value={editEntry.component_product_id} />
				{:else}
					<Combobox
						id="component_product_id"
						options={componentOptions}
						bind:value={selectedComponentId}
						name="component_product_id"
						placeholder="Select component..."
						searchPlaceholder="Search components..."
					/>
				{/if}
			</div>

			<div class="space-y-1">
				<label class="text-sm font-medium"
					>Quantity
					<input
						name="quantity"
						type="number"
						required
						min="1"
						value={editEntry?.quantity ?? 1}
						class="w-full rounded-md border border-input bg-background px-3 py-2 text-sm transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30 dark:focus-visible:border-indigo-500/40 dark:focus-visible:shadow-[0_0_15px_-3px_rgba(99,102,241,0.3)] dark:focus-visible:ring-indigo-500/20"
					/>
				</label>
			</div>

			<Sheet.Footer class="pt-2">
				<button
					type="button"
					onclick={() => (sheetOpen = false)}
					class="rounded-md border px-3 py-2 text-sm hover:bg-muted">Cancel</button
				>
				<button
					type="submit"
					class="rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
				>
					{editEntry ? 'Update' : 'Create'}
				</button>
			</Sheet.Footer>
		</form>
	</Sheet.Content>
</Sheet.Root>
