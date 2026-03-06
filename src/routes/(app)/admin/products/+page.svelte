<script lang="ts">
	import { enhance } from '$app/forms';
	import PageHeader from '$lib/components/page-header.svelte';
	import StatusBadge from '$lib/components/status-badge.svelte';
	import * as Sheet from '$lib/components/ui/sheet';
	import * as Table from '$lib/components/ui/table';
	import * as Tabs from '$lib/components/ui/tabs';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import * as Dialog from '$lib/components/ui/dialog';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Combobox } from '$lib/components/ui/combobox';
	import {
		Plus,
		Pencil,
		Trash2,
		Download,
		Upload,
		FileSpreadsheet,
		CircleCheck,
		CircleAlert
	} from '@lucide/svelte';
	import type { PageData, ActionData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	let sheetOpen = $state(false);
	let editProduct: any = $state(null);
	let selectedCode = $state('');
	let selectedCategory = $state('');
	let selectedGroupId = $state('');
	let selectedSource = $state('');
	let importDialogOpen = $state(false);
	let importing = $state(false);
	let importResult = $state<{ imported: number; skipped: number; errors: string[] } | null>(null);
	let activeTab = $state('all');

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

	const EXPORT_OPTIONS = [
		{ label: 'Raw Materials', value: 'RAW_MATERIALS', template: 'RAW_MATERIALS' },
		{ label: 'Standard Parts', value: 'STANDARD_PARTS', template: 'STANDARD_PARTS' },
		{ label: 'Single Parts', value: 'SINGLE_PARTS', template: 'SINGLE_PARTS' },
		{ label: 'Finish Goods', value: 'FINISH_GOODS', template: 'FINISH_GOODS' }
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

	const filteredProducts = $derived(
		activeTab === 'all'
			? data.products
			: data.products.filter((p: any) => {
					switch (activeTab) {
						case 'raw_material':
							return p.category.startsWith('RAW_MATERIALS');
						case 'single_parts':
							return p.category === 'SINGLE_PARTS';
						case 'standard_parts':
							return p.category === 'STANDARD_PARTS';
						case 'finish_goods':
							return p.category === 'FINISH_GOODS';
						default:
							return true;
					}
				})
	);

	const tabCounts = $derived({
		all: data.products.length,
		raw_material: data.products.filter((p: any) => p.category.startsWith('RAW_MATERIALS')).length,
		single_parts: data.products.filter((p: any) => p.category === 'SINGLE_PARTS').length,
		standard_parts: data.products.filter((p: any) => p.category === 'STANDARD_PARTS').length,
		finish_goods: data.products.filter((p: any) => p.category === 'FINISH_GOODS').length
	});

	const TAB_OPTIONS = [
		{ value: 'all', label: 'All' },
		{ value: 'raw_material', label: 'Raw Material' },
		{ value: 'single_parts', label: 'Single Parts' },
		{ value: 'standard_parts', label: 'Standard Parts' },
		{ value: 'finish_goods', label: 'Finish Goods' }
	] as const;

	function openCreate() {
		editProduct = null;
		selectedCode = '';
		selectedCategory = '';
		selectedGroupId = '';
		selectedSource = '';
		sheetOpen = true;
	}

	function openEdit(p: any) {
		editProduct = { ...p };
		selectedCode = p.code ?? '';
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

<div class="flex flex-1 flex-col gap-6 p-4 md:p-6">
	<div class="flex items-center justify-between gap-4">
		<div class="space-y-1">
			<h1 class="text-2xl font-bold tracking-tight">Products</h1>
			<p class="text-sm text-muted-foreground">
				{filteredProducts.length}{activeTab !== 'all' ? ` of ${data.products.length}` : ''} products
			</p>
		</div>
		<div class="flex items-center gap-2">
			<DropdownMenu.Root>
				<DropdownMenu.Trigger>
					<Button variant="outline" size="sm">
						<Download class="mr-2 h-4 w-4" />
						Export
					</Button>
				</DropdownMenu.Trigger>
				<DropdownMenu.Content align="end" class="w-56">
					<DropdownMenu.Label>Export Products</DropdownMenu.Label>
					<DropdownMenu.Separator />
					{#each EXPORT_OPTIONS as opt}
						<DropdownMenu.Sub>
							<DropdownMenu.SubTrigger>
								<FileSpreadsheet class="mr-2 h-4 w-4" />
								{opt.label}
							</DropdownMenu.SubTrigger>
							<DropdownMenu.SubContent>
								<DropdownMenu.Item
									onclick={() =>
										window.open(`/api/products/export?category=${opt.value}`, '_blank')}
								>
									Export {opt.label}
								</DropdownMenu.Item>
								<DropdownMenu.Item
									onclick={() =>
										window.open(`/api/products/export?template=${opt.template}`, '_blank')}
								>
									Download Template
								</DropdownMenu.Item>
							</DropdownMenu.SubContent>
						</DropdownMenu.Sub>
					{/each}
				</DropdownMenu.Content>
			</DropdownMenu.Root>
			<Button
				variant="outline"
				size="sm"
				onclick={() => {
					importResult = null;
					importDialogOpen = true;
				}}
			>
				<Upload class="mr-2 h-4 w-4" />
				Import
			</Button>
			<Button size="sm" onclick={openCreate}>
				<Plus class="mr-2 h-4 w-4" />
				Add Product
			</Button>
		</div>
	</div>

	{#if form?.error}
		<div class="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{form.error}</div>
	{/if}

	<Tabs.Root bind:value={activeTab}>
		<Tabs.List>
			{#each TAB_OPTIONS as tab}
				<Tabs.Trigger value={tab.value}>
					{tab.label}
					<span
						class="ml-1.5 rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-muted-foreground"
					>
						{tabCounts[tab.value]}
					</span>
				</Tabs.Trigger>
			{/each}
		</Tabs.List>
	</Tabs.Root>

	<div class="rounded-lg border bg-card">
		<Table.Root>
			<Table.Header>
				<Table.Row class="bg-muted/50 hover:bg-muted/50">
					<Table.Head class="font-medium">Code</Table.Head>
					<Table.Head class="font-medium">Category</Table.Head>
					<Table.Head class="font-medium">Group</Table.Head>
					<Table.Head class="w-24 text-right font-medium">Actions</Table.Head>
				</Table.Row>
			</Table.Header>
			<Table.Body>
				{#each filteredProducts as product}
					<Table.Row class="hover:bg-muted/30">
						<Table.Cell class="font-mono text-xs font-medium">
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
							<div class="flex items-center justify-end gap-1">
								<Button variant="ghost" size="icon" onclick={() => openEdit(product)}>
									<Pencil class="h-3.5 w-3.5" />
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
										<Trash2 class="h-3.5 w-3.5 text-destructive" />
									</Button>
								</form>
							</div>
						</Table.Cell>
					</Table.Row>
				{:else}
					<Table.Row>
						<Table.Cell colspan={4} class="h-24 text-center text-muted-foreground"
							>No products found.</Table.Cell
						>
					</Table.Row>
				{/each}
			</Table.Body>
		</Table.Root>
	</div>
</div>

<!-- Create / Edit Sheet -->
<Sheet.Root bind:open={sheetOpen}>
	<Sheet.Content side="right" class="w-96 overflow-y-auto">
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
			class="mt-6 space-y-4 px-6"
		>
			{#if editProduct}
				<input type="hidden" name="id" value={editProduct.id} />
			{/if}

			<div class="space-y-2">
				<label class="text-sm font-medium" for="code">Code</label>
				<Input id="code" name="code" type="text" bind:value={selectedCode} required />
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
				<div class="grid grid-cols-2 gap-3">
					<div class="space-y-2">
						<label class="text-sm font-medium" for="model">Model</label>
						<Input
							id="model"
							name="model"
							type="text"
							value={editProduct?.meta_data?.model ?? ''}
						/>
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
				<div class="grid grid-cols-2 gap-3">
					<div class="space-y-2">
						<label class="text-sm font-medium" for="model">Model</label>
						<Input
							id="model"
							name="model"
							type="text"
							value={editProduct?.meta_data?.model ?? ''}
						/>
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
				</div>
			{:else if isRawMaterial}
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
			{/if}

			<Sheet.Footer class="pt-4">
				<Button type="button" variant="outline" onclick={() => (sheetOpen = false)}>Cancel</Button>
				<Button type="submit">
					{editProduct ? 'Update' : 'Create'}
				</Button>
			</Sheet.Footer>
		</form>
	</Sheet.Content>
</Sheet.Root>

<!-- Import Dialog -->
<Dialog.Root bind:open={importDialogOpen}>
	<Dialog.Content class="max-w-md">
		<Dialog.Header>
			<Dialog.Title>Import Products</Dialog.Title>
			<Dialog.Description>
				Upload a CSV file. Use the Export menu to download a template for each category.
			</Dialog.Description>
		</Dialog.Header>
		<form
			method="POST"
			action="?/import"
			enctype="multipart/form-data"
			use:enhance={() => {
				importing = true;
				importResult = null;
				return async ({ result, update }) => {
					importing = false;
					if (result.type === 'success') {
						const d = (result as any).data;
						if (d?.imported !== undefined) {
							importResult = d;
						}
					} else if (result.type === 'failure') {
						const d = (result as any).data;
						importResult = {
							imported: 0,
							skipped: 0,
							errors: [d?.error || 'Import failed']
						};
					}
					await update();
				};
			}}
			class="space-y-4"
		>
			<div class="rounded-lg border border-dashed p-4">
				<input
					type="file"
					name="file"
					accept=".csv"
					required
					class="w-full text-sm file:mr-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-primary file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-primary-foreground hover:file:bg-primary/90"
				/>
			</div>
			{#if importResult}
				<div class="rounded-md border p-3 text-sm">
					{#if importResult.imported > 0}
						<div class="flex items-center gap-2 text-green-700 dark:text-green-400">
							<CircleCheck class="h-4 w-4" />
							<span class="font-medium">{importResult.imported} imported</span>
						</div>
					{/if}
					{#if importResult.skipped > 0}
						<div class="mt-1 flex items-center gap-2 text-amber-700 dark:text-amber-400">
							<CircleAlert class="h-4 w-4" />
							<span class="font-medium">{importResult.skipped} skipped</span>
						</div>
					{/if}
					{#if importResult.errors.length > 0}
						<ul class="mt-2 list-inside list-disc space-y-0.5 text-xs text-destructive">
							{#each importResult.errors as err}
								<li>{err}</li>
							{/each}
						</ul>
					{/if}
				</div>
			{/if}
			<Dialog.Footer>
				<Button type="button" variant="outline" onclick={() => (importDialogOpen = false)}
					>Close</Button
				>
				<Button type="submit" disabled={importing}>
					{importing ? 'Importing...' : 'Import'}
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
