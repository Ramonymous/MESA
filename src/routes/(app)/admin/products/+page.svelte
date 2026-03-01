<script lang="ts">
	import { enhance } from '$app/forms';
	import PageHeader from '$lib/components/page-header.svelte';
	import StatusBadge from '$lib/components/status-badge.svelte';
	import * as Sheet from '$lib/components/ui/sheet';
	import * as Table from '$lib/components/ui/table';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Combobox } from '$lib/components/ui/combobox';
	import { Plus, Pencil, Trash2 } from '@lucide/svelte';
	import type { PageData, ActionData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	let sheetOpen = $state(false);
	let editProduct: any = $state(null);
	let selectedCategory = $state('');
	let selectedGroupId = $state('');
	let selectedSource = $state('');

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

	const categoryOptions = CATEGORIES.map((c) => ({ value: c, label: c.replace(/_/g, ' ') }));
	const groupOptions = $derived(
		data.groups.map((g: any) => ({ value: String(g.id), label: g.name }))
	);
	const sourceOptions = [
		{ value: 'PURCHASE', label: 'PURCHASE' },
		{ value: 'PRODUCTION', label: 'PRODUCTION' }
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
		selectedGroupId = '';
		selectedSource = '';
		sheetOpen = true;
	}

	function openEdit(p: any) {
		editProduct = { ...p };
		selectedCategory = p.category;
		selectedGroupId = p.group_id ? String(p.group_id) : '';
		selectedSource = p.meta_data?.source ?? '';
		sheetOpen = true;
	}
</script>

<svelte:head>
	<title>Products - MESA</title>
</svelte:head>

<PageHeader breadcrumbs={[{ label: 'Admin' }, { label: 'Products' }]} />

<div class="flex flex-1 flex-col gap-4 p-4 md:p-6">
	<div class="flex items-center justify-between gap-4">
		<div>
			<h2 class="text-lg font-semibold tracking-tight">Products</h2>
			<p class="text-sm text-muted-foreground">{data.products.length} products total</p>
		</div>
		<Button onclick={openCreate}>
			<Plus class="mr-2 h-4 w-4" />
			Add Product
		</Button>
	</div>

	{#if form?.error}
		<div class="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{form.error}</div>
	{/if}

	<div class="rounded-lg border bg-card">
		<Table.Root>
			<Table.Header>
				<Table.Row>
					<Table.Head class="font-medium">Code</Table.Head>
					<Table.Head class="font-medium">Category</Table.Head>
					<Table.Head class="font-medium">Group</Table.Head>
					<Table.Head class="text-right font-medium">Actions</Table.Head>
				</Table.Row>
			</Table.Header>
			<Table.Body>
				{#each data.products as product}
					<Table.Row>
						<Table.Cell class="font-mono font-medium">
							<a href="/admin/products/{product.id}" class="text-primary hover:underline"
								>{product.code}</a
							>
						</Table.Cell>
						<Table.Cell>
							<div class="flex items-center gap-1.5">
								<StatusBadge status={product.category} />
								{#if product.category === 'FINISH_GOODS' && product.meta_data?.is_assembly}
									<span
										class="rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-medium text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-400"
										>ASM</span
									>
								{/if}
							</div>
						</Table.Cell>
						<Table.Cell class="text-muted-foreground">{product.group_name ?? '—'}</Table.Cell>
						<Table.Cell class="text-right">
							<div class="flex items-center justify-end gap-2">
								<Button variant="ghost" size="icon" onclick={() => openEdit(product)}>
									<Pencil class="h-4 w-4" />
								</Button>
								<form method="POST" action="?/delete" use:enhance>
									<input type="hidden" name="id" value={product.id} />
									<Button
										variant="ghost"
										size="icon"
										onclick={(e) => {
											if (!confirm('Delete this product?')) e.preventDefault();
										}}
									>
										<Trash2 class="h-4 w-4 text-destructive" />
									</Button>
								</form>
							</div>
						</Table.Cell>
					</Table.Row>
				{:else}
					<Table.Row>
						<Table.Cell colspan={4} class="h-24 text-center text-muted-foreground"
							>No products yet.</Table.Cell
						>
					</Table.Row>
				{/each}
			</Table.Body>
		</Table.Root>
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

			<div class="space-y-2">
				<label class="text-sm font-medium" for="code">Code</label>
				<Input
					id="code"
					name="code"
					type="text"
					required
					value={editProduct?.code ?? ''}
					placeholder="e.g. FG-001-A"
				/>
			</div>

			<div class="space-y-2">
				<label class="text-sm font-medium" for="category">Category</label>
				<Combobox
					id="category"
					options={categoryOptions}
					bind:value={selectedCategory}
					name="category"
					placeholder="Select category..."
					searchPlaceholder="Search categories..."
				/>
			</div>

			{#if showGroupSelect}
				<div class="space-y-2">
					<label class="text-sm font-medium" for="group_id">Product Group</label>
					<Combobox
						id="group_id"
						options={groupOptions}
						bind:value={selectedGroupId}
						name="group_id"
						placeholder="None"
						searchPlaceholder="Search groups..."
					/>
				</div>
			{/if}

			{#if isFinishGoods}
				<div class="space-y-2">
					<label class="text-sm font-medium" for="model">Model</label>
					<Input id="model" name="model" type="text" value={editProduct?.meta_data?.model ?? ''} />
				</div>
				<div class="space-y-2">
					<label class="text-sm font-medium" for="variant">Variant</label>
					<Input
						id="variant"
						name="variant"
						type="text"
						value={editProduct?.meta_data?.variant ?? ''}
					/>
				</div>
				<div class="space-y-2">
					<label class="text-sm font-medium" for="standard_packing">Standard Packing</label>
					<Input
						id="standard_packing"
						name="standard_packing"
						type="number"
						value={editProduct?.meta_data?.standard_packing ?? ''}
					/>
				</div>
				<div class="flex items-center gap-3">
					<input
						id="is_assembly"
						name="is_assembly"
						type="checkbox"
						value="1"
						checked={!!editProduct?.meta_data?.is_assembly}
						class="h-4 w-4 rounded border-input accent-primary"
					/>
					<label class="text-sm font-medium" for="is_assembly">Is Assembly (Welding)</label>
				</div>
			{:else if isSingleParts}
				<div class="space-y-2">
					<label class="text-sm font-medium" for="model">Model</label>
					<Input id="model" name="model" type="text" value={editProduct?.meta_data?.model ?? ''} />
				</div>
				<div class="space-y-2">
					<label class="text-sm font-medium" for="variant">Variant</label>
					<Input
						id="variant"
						name="variant"
						type="text"
						value={editProduct?.meta_data?.variant ?? ''}
					/>
				</div>
			{:else if isRawMaterial}
				<div class="space-y-3">
					<div class="grid grid-cols-2 gap-3">
						<div class="space-y-2">
							<label class="text-sm font-medium" for="spec">Spec</label>
							<Input id="spec" name="spec" type="text" value={editProduct?.meta_data?.spec ?? ''} />
						</div>
						<div class="space-y-2">
							<label class="text-sm font-medium" for="thickness">Thickness</label>
							<Input
								id="thickness"
								name="thickness"
								type="text"
								value={editProduct?.meta_data?.thickness ?? ''}
							/>
						</div>
						<div class="space-y-2">
							<label class="text-sm font-medium" for="width">Width</label>
							<Input
								id="width"
								name="width"
								type="text"
								value={editProduct?.meta_data?.width ?? ''}
							/>
						</div>
						<div class="space-y-2">
							<label class="text-sm font-medium" for="length">Length</label>
							<Input
								id="length"
								name="length"
								type="text"
								value={editProduct?.meta_data?.length ?? ''}
							/>
						</div>
						<div class="space-y-2">
							<label class="text-sm font-medium" for="pitch">Pitch</label>
							<Input
								id="pitch"
								name="pitch"
								type="text"
								value={editProduct?.meta_data?.pitch ?? ''}
							/>
						</div>
						<div class="space-y-2">
							<label class="text-sm font-medium" for="weight_per_sheet">Weight/Sheet (kg)</label>
							<Input
								id="weight_per_sheet"
								name="weight_per_sheet"
								type="number"
								step="0.01"
								value={editProduct?.meta_data?.weight_per_sheet ?? ''}
							/>
						</div>
						<div class="space-y-2">
							<label class="text-sm font-medium" for="qty_per_sheet">Qty/Sheet</label>
							<Input
								id="qty_per_sheet"
								name="qty_per_sheet"
								type="number"
								step="0.01"
								value={editProduct?.meta_data?.qty_per_sheet ?? ''}
							/>
						</div>
						<div class="space-y-2">
							<label class="text-sm font-medium" for="source">Source</label>
							<Combobox
								id="source"
								options={sourceOptions}
								bind:value={selectedSource}
								name="source"
								placeholder="Select..."
							/>
						</div>
					</div>
				</div>
			{/if}

			<Sheet.Footer class="pt-2">
				<Button type="button" variant="outline" onclick={() => (sheetOpen = false)}>Cancel</Button>
				<Button type="submit">
					{editProduct ? 'Update' : 'Create'}
				</Button>
			</Sheet.Footer>
		</form>
	</Sheet.Content>
</Sheet.Root>
