<script lang="ts">
	import { enhance } from '$app/forms';
	import PageHeader from '$lib/components/page-header.svelte';
	import StatusBadge from '$lib/components/status-badge.svelte';
	import * as Table from '$lib/components/ui/table';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import { Combobox } from '$lib/components/ui/combobox';
	import { Plus, Trash2, Stamp, CalendarDays, Package, Layers } from '@lucide/svelte';
	import { toast } from 'svelte-sonner';

	type StampingProduct = {
		id: number;
		code: string;
		category: string;
		group_id: number | null;
		group_name?: string | null;
	};

	type SeparatingGroup = {
		id: number;
		name: string;
		products: { id: number; code: string; category: string }[];
	};

	let {
		data,
		form
	}: {
		data: { rawMaterialProducts: StampingProduct[]; separatingGroups: SeparatingGroup[] };
		form: any;
	} = $props();

	const today = new Date().toISOString().slice(0, 10);
	let rows = $state([{ product_id: '', quantity: 1 }]);

	// Combine single products + groups into one list
	const singleProducts = $derived(data.rawMaterialProducts.filter((p) => !p.group_id));
	const allOptions = $derived([
		...singleProducts.map((p) => ({
			value: `product:${p.id}`,
			label: `${p.code} (${p.category})`
		})),
		...data.separatingGroups.map((g) => ({
			value: `group:${g.id}`,
			label: `${g.name} (Group · ${g.products.length} products)`
		}))
	]);

	function addRow() {
		rows = [...rows, { product_id: '', quantity: 1 }];
	}

	function deleteRow(index: number) {
		if (rows.length > 1) {
			rows = rows.filter((_, i) => i !== index);
		}
	}

	const totalQty = $derived(rows.reduce((s, r) => s + (Number(r.quantity) || 0), 0));
	const filledRows = $derived(rows.filter((r) => r.product_id));

	// Parse selection to get display info
	function getSelectionInfo(val: string) {
		if (!val) return null;
		const [type, id] = val.split(':');
		if (type === 'product') {
			const p = singleProducts.find((p) => String(p.id) === id);
			return p ? { type: 'product' as const, label: p.code, category: p.category } : null;
		} else {
			const g = data.separatingGroups.find((g) => String(g.id) === id);
			return g ? { type: 'group' as const, label: g.name, products: g.products } : null;
		}
	}

	const selectedItems = $derived(
		filledRows
			.map((r) => ({
				info: getSelectionInfo(r.product_id),
				qty: Number(r.quantity) || 0
			}))
			.filter((r) => r.info)
	);
</script>

<svelte:head>
	<title>Stamping WO - MESA</title>
</svelte:head>

<PageHeader
	breadcrumbs={[
		{ label: 'Planner' },
		{ label: 'Work Orders', href: '/planner/work-orders' },
		{ label: 'New Stamping WO' }
	]}
/>

<div class="flex flex-1 flex-col gap-6 p-4 md:p-6">
	{#if form?.error}
		<div
			class="rounded-lg border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive"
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
					toast.success('Stamping work order created');
				}
				await update();
			};
		}}
	>
		<div class="grid gap-6 lg:grid-cols-3">
			<!-- Left: Form -->
			<div class="space-y-6 lg:col-span-2">
				<!-- Header + Date -->
				<div class="rounded-lg border bg-card">
					<div class="flex items-center gap-3 border-b px-5 py-4">
						<div class="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-500/10">
							<Stamp class="h-5 w-5 text-blue-600" />
						</div>
						<div>
							<h2 class="font-semibold">Stamping Work Order</h2>
							<p class="text-xs text-muted-foreground">
								BLANKING/SHEET → SINGLE_PARTS/FINISH_GOODS
							</p>
						</div>
					</div>
					<div class="p-5">
						<div class="flex items-center gap-3">
							<CalendarDays class="h-4 w-4 text-muted-foreground" />
							<Label for="scheduled_date" class="text-sm">Scheduled Date</Label>
							<Input
								id="scheduled_date"
								name="scheduled_date"
								type="date"
								required
								value={today}
								class="w-44"
							/>
						</div>
					</div>
				</div>

				<!-- Items Table -->
				<div class="rounded-lg border bg-card">
					<div class="flex items-center justify-between border-b px-5 py-3">
						<div class="flex items-center gap-2">
							<Package class="h-4 w-4 text-muted-foreground" />
							<h3 class="text-sm font-medium">Output Products / Groups</h3>
							<span
								class="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground tabular-nums"
								>{filledRows.length} item{filledRows.length !== 1 ? 's' : ''}</span
							>
						</div>
						<Button variant="outline" size="sm" type="button" onclick={addRow}>
							<Plus class="mr-1.5 h-3.5 w-3.5" />
							Add Row
						</Button>
					</div>
					<Table.Root>
						<Table.Header>
							<Table.Row>
								<Table.Head class="pl-5">Product / Group</Table.Head>
								<Table.Head class="w-36">Target Qty</Table.Head>
								<Table.Head class="w-12"></Table.Head>
							</Table.Row>
						</Table.Header>
						<Table.Body>
							{#each rows as row, i}
								<Table.Row>
									<Table.Cell class="pl-5">
										<Combobox
											options={allOptions}
											bind:value={row.product_id}
											name="items[{i}][selection]"
											placeholder="Select product or group..."
											searchPlaceholder="Search..."
										/>
									</Table.Cell>
									<Table.Cell>
										<Input
											name="items[{i}][quantity]"
											type="number"
											min="1"
											bind:value={row.quantity}
											required
											class="w-full tabular-nums"
										/>
									</Table.Cell>
									<Table.Cell>
										<Button
											variant="ghost"
											size="icon-sm"
											type="button"
											onclick={() => deleteRow(i)}
											disabled={rows.length === 1}
										>
											<Trash2 class="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
										</Button>
									</Table.Cell>
								</Table.Row>
							{/each}
						</Table.Body>
					</Table.Root>
				</div>
			</div>

			<!-- Right: Summary Sidebar -->
			<div class="space-y-4">
				<div class="sticky top-20 space-y-4">
					<!-- Selection Summary -->
					<div class="rounded-lg border bg-card">
						<div class="border-b px-4 py-3">
							<h3 class="text-sm font-medium">Summary</h3>
						</div>
						<div class="p-4">
							{#if selectedItems.length > 0}
								<div class="space-y-3">
									{#each selectedItems as item}
										{@const info = item.info}
										{#if info}
											<div class="rounded-md bg-muted/50 p-3">
												<div class="mb-1.5 flex items-center justify-between">
													<div class="flex items-center gap-1.5">
														{#if info.type === 'group'}
															<Layers class="h-3.5 w-3.5 text-muted-foreground" />
														{/if}
														<span class="font-mono text-xs font-semibold">{info.label}</span>
													</div>
													<span class="text-xs text-muted-foreground tabular-nums"
														>qty: {item.qty}</span
													>
												</div>
												{#if info.type === 'group' && info.products}
													<div class="mt-1.5 flex flex-wrap gap-x-2.5 gap-y-1">
														{#each info.products as p}
															<div class="flex items-center gap-1">
																<StatusBadge status={p.category} />
																<span class="font-mono text-[10px] text-muted-foreground"
																	>{p.code}</span
																>
															</div>
														{/each}
													</div>
												{:else if info.type === 'product'}
													<span class="text-[10px] text-muted-foreground">{info.category}</span>
												{/if}
											</div>
										{/if}
									{/each}
								</div>
							{:else}
								<p class="py-4 text-center text-xs text-muted-foreground">
									Select products or groups to see summary
								</p>
							{/if}
						</div>
					</div>

					<!-- Actions -->
					<div class="rounded-lg border bg-card p-4">
						<div class="mb-3 flex items-center justify-between text-sm">
							<span class="text-muted-foreground">Total quantity</span>
							<span class="font-semibold tabular-nums">{totalQty.toLocaleString()}</span>
						</div>
						<p class="mb-3 text-center text-xs text-muted-foreground">
							{filledRows.length} WO{filledRows.length !== 1 ? 's' : ''} will be created
						</p>
						<div class="flex flex-col gap-2">
							<Button type="submit" class="w-full">
								<Stamp class="mr-2 h-4 w-4" />
								Create Work Order{filledRows.length > 1 ? 's' : ''}
							</Button>
							<Button variant="outline" href="/planner/work-orders" class="w-full">Cancel</Button>
						</div>
					</div>
				</div>
			</div>
		</div>
	</form>
</div>
