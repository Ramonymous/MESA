<script lang="ts">
	import { enhance } from '$app/forms';
	import PageHeader from '$lib/components/page-header.svelte';
	import StatusBadge from '$lib/components/status-badge.svelte';
	import * as Sheet from '$lib/components/ui/sheet';
	import type { PageData, ActionData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	let sheetOpen = $state(false);
	let editProduct: any = $state(null);
	let selectedCategory = $state('');

	const CATEGORIES = [
		'RAW_MATERIALS_COIL',
		'RAW_MATERIALS_BLANKING',
		'RAW_MATERIALS_BLANKING_SEPARATING',
		'RAW_MATERIALS_SHEET',
		'RAW_MATERIALS_SHEET_SEPARATING',
		'STANDARD_PARTS',
		'SINGLE_PARTS',
		'FINISH_GOODS'
	];

	const GROUP_CATEGORIES = [
		'RAW_MATERIALS_BLANKING_SEPARATING',
		'RAW_MATERIALS_SHEET_SEPARATING',
		'SINGLE_PARTS',
		'FINISH_GOODS'
	];
	const showGroupSelect = $derived(GROUP_CATEGORIES.includes(selectedCategory));
	const isFinishGoods = $derived(selectedCategory === 'FINISH_GOODS');
	const isSingleParts = $derived(selectedCategory === 'SINGLE_PARTS');
	const isRawMaterial = $derived(
		selectedCategory.startsWith('RAW_MATERIALS') || selectedCategory === 'STANDARD_PARTS'
	);

	function openCreate() {
		editProduct = null;
		selectedCategory = '';
		sheetOpen = true;
	}

	function openEdit(p: any) {
		editProduct = { ...p };
		selectedCategory = p.category;
		sheetOpen = true;
	}
</script>

<PageHeader breadcrumbs={[{ label: 'Admin' }, { label: 'Products' }]} />

<div class="flex flex-1 flex-col gap-4 p-4">
	<div class="flex items-center justify-between">
		<div>
			<h2 class="text-lg font-semibold">Products</h2>
			<p class="text-sm text-muted-foreground">{data.products.length} products total</p>
		</div>
		<button
			onclick={openCreate}
			class="rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
		>
			Add Product
		</button>
	</div>

	{#if form?.error}
		<div class="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{form.error}</div>
	{/if}

	<div class="overflow-x-auto rounded-lg border">
		<table class="w-full text-sm">
			<thead>
				<tr class="border-b bg-muted/50">
					<th class="px-4 py-3 text-left font-medium">Code</th>
					<th class="px-4 py-3 text-left font-medium">Category</th>
					<th class="px-4 py-3 text-left font-medium">Group</th>
					<th class="px-4 py-3 text-right font-medium">Actions</th>
				</tr>
			</thead>
			<tbody>
				{#each data.products as product}
					<tr class="border-b last:border-0 hover:bg-muted/30">
						<td class="px-4 py-3 font-mono font-medium">
							<a href="/admin/products/{product.id}" class="text-blue-600 hover:underline"
								>{product.code}</a
							>
						</td>
						<td class="px-4 py-3">
							<StatusBadge status={product.category} />
						</td>
						<td class="px-4 py-3 text-muted-foreground">{product.group_name ?? '—'}</td>
						<td class="px-4 py-3 text-right">
							<button
								onclick={() => openEdit(product)}
								class="mr-2 text-xs text-blue-600 hover:underline">Edit</button
							>
							<form method="POST" action="?/delete" use:enhance class="inline">
								<input type="hidden" name="id" value={product.id} />
								<button
									type="submit"
									onclick={(e) => {
										if (!confirm('Delete this product?')) e.preventDefault();
									}}
									class="text-xs text-red-600 hover:underline">Delete</button
								>
							</form>
						</td>
					</tr>
				{:else}
					<tr>
						<td colspan="4" class="px-4 py-8 text-center text-muted-foreground">No products yet.</td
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
			<Sheet.Title>{editProduct ? 'Edit Product' : 'New Product'}</Sheet.Title>
		</Sheet.Header>
		<form
			method="POST"
			action={editProduct ? '?/update' : '?/create'}
			use:enhance={() => {
				return async ({ result, update }) => {
					if (result.type === 'success') sheetOpen = false;
					await update();
				};
			}}
			class="mt-4 space-y-4 px-6"
		>
			{#if editProduct}
				<input type="hidden" name="id" value={editProduct.id} />
			{/if}

			<div class="space-y-1">
				<label class="text-sm font-medium"
					>Code
					<input
						name="code"
						type="text"
						required
						value={editProduct?.code ?? ''}
						class="w-full rounded-md border bg-background px-3 py-2 font-mono text-sm outline-none focus:ring-2 focus:ring-ring"
						placeholder="e.g. FG-001-A"
					/>
				</label>
			</div>

			<div class="space-y-1">
				<label class="text-sm font-medium"
					>Category
					<select
						name="category"
						required
						bind:value={selectedCategory}
						class="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
					>
						<option value="">Select category...</option>
						{#each CATEGORIES as cat}
							<option value={cat}>{cat.replace(/_/g, ' ')}</option>
						{/each}
					</select>
				</label>
			</div>

			{#if showGroupSelect}
				<div class="space-y-1">
					<label class="text-sm font-medium"
						>Product Group
						<select
							name="group_id"
							class="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
						>
							<option value="">None</option>
							{#each data.groups as g}
								<option value={g.id} selected={editProduct?.group_id === g.id}>{g.name}</option>
							{/each}
						</select>
					</label>
				</div>
			{/if}

			{#if isFinishGoods}
				<div class="space-y-1">
					<label class="text-sm font-medium"
						>Model
						<input
							name="model"
							type="text"
							value={editProduct?.meta_data?.model ?? ''}
							class="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
						/>
					</label>
				</div>
				<div class="space-y-1">
					<label class="text-sm font-medium"
						>Variant
						<input
							name="variant"
							type="text"
							value={editProduct?.meta_data?.variant ?? ''}
							class="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
						/>
					</label>
				</div>
				<div class="space-y-1">
					<label class="text-sm font-medium"
						>Standard Packing
						<input
							name="standard_packing"
							type="number"
							value={editProduct?.meta_data?.standard_packing ?? ''}
							class="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
						/>
					</label>
				</div>
			{:else if isSingleParts}
				<div class="space-y-1">
					<label class="text-sm font-medium"
						>Model
						<input
							name="model"
							type="text"
							value={editProduct?.meta_data?.model ?? ''}
							class="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
						/>
					</label>
				</div>
				<div class="space-y-1">
					<label class="text-sm font-medium"
						>Variant
						<input
							name="variant"
							type="text"
							value={editProduct?.meta_data?.variant ?? ''}
							class="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
						/>
					</label>
				</div>
			{:else if isRawMaterial}
				<div class="space-y-3">
					<div class="grid grid-cols-2 gap-3">
						<div class="space-y-1">
							<label class="text-sm font-medium"
								>Spec
								<input
									name="spec"
									type="text"
									value={editProduct?.meta_data?.spec ?? ''}
									class="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
								/>
							</label>
						</div>
						<div class="space-y-1">
							<label class="text-sm font-medium"
								>Thickness
								<input
									name="thickness"
									type="text"
									value={editProduct?.meta_data?.thickness ?? ''}
									class="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
								/>
							</label>
						</div>
						<div class="space-y-1">
							<label class="text-sm font-medium"
								>Width
								<input
									name="width"
									type="text"
									value={editProduct?.meta_data?.width ?? ''}
									class="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
								/>
							</label>
						</div>
						<div class="space-y-1">
							<label class="text-sm font-medium"
								>Length
								<input
									name="length"
									type="text"
									value={editProduct?.meta_data?.length ?? ''}
									class="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
								/>
							</label>
						</div>
						<div class="space-y-1">
							<label class="text-sm font-medium"
								>Pitch
								<input
									name="pitch"
									type="text"
									value={editProduct?.meta_data?.pitch ?? ''}
									class="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
								/>
							</label>
						</div>
						<div class="space-y-1">
							<label class="text-sm font-medium"
								>Weight/Sheet (kg)
								<input
									name="weight_per_sheet"
									type="number"
									step="0.01"
									value={editProduct?.meta_data?.weight_per_sheet ?? ''}
									class="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
								/>
							</label>
						</div>
						<div class="space-y-1">
							<label class="text-sm font-medium"
								>Qty/Sheet
								<input
									name="qty_per_sheet"
									type="number"
									step="0.01"
									value={editProduct?.meta_data?.qty_per_sheet ?? ''}
									class="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
								/>
							</label>
						</div>
						<div class="space-y-1">
							<label class="text-sm font-medium"
								>Source
								<select
									name="source"
									class="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
								>
									<option value="">Select...</option>
									<option value="PURCHASE" selected={editProduct?.meta_data?.source === 'PURCHASE'}
										>PURCHASE</option
									>
									<option
										value="PRODUCTION"
										selected={editProduct?.meta_data?.source === 'PRODUCTION'}>PRODUCTION</option
									>
								</select>
							</label>
						</div>
					</div>
				</div>
			{/if}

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
					{editProduct ? 'Update' : 'Create'}
				</button>
			</Sheet.Footer>
		</form>
	</Sheet.Content>
</Sheet.Root>
