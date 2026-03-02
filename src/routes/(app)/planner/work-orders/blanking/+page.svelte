<script lang="ts">
	import { enhance } from '$app/forms';
	import PageHeader from '$lib/components/page-header.svelte';
	import * as Table from '$lib/components/ui/table';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import { Combobox } from '$lib/components/ui/combobox';
	import {
		Plus,
		Trash2,
		Scissors,
		CalendarDays,
		Package,
		ArrowRight,
		AlertTriangle
	} from '@lucide/svelte';
	import { toast } from 'svelte-sonner';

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

	const productOptions = $derived(
		data.blankingProducts.map((p) => ({ value: String(p.id), label: p.code }))
	);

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

<svelte:head>
	<title>Blanking WO - MESA</title>
</svelte:head>

<PageHeader
	breadcrumbs={[
		{ label: 'Planner' },
		{ label: 'Work Orders', href: '/planner/work-orders' },
		{ label: 'New Blanking WO' }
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
					toast.success('Blanking work order created');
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
						<div class="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500/10">
							<Scissors class="h-5 w-5 text-amber-600" />
						</div>
						<div>
							<h2 class="font-semibold">Blanking Work Order</h2>
							<p class="text-xs text-muted-foreground">
								Select output products. Input material determined by BOM.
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
							<h3 class="text-sm font-medium">Output Products</h3>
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
								<Table.Head class="pl-5">Product</Table.Head>
								<Table.Head class="w-36">Target Qty</Table.Head>
								<Table.Head class="w-12"></Table.Head>
							</Table.Row>
						</Table.Header>
						<Table.Body>
							{#each rows as row, i}
								<Table.Row>
									<Table.Cell class="pl-5">
										<Combobox
											options={productOptions}
											bind:value={row.product_id}
											name="items[{i}][product_id]"
											placeholder="Select product..."
											searchPlaceholder="Search products..."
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
					<!-- BOM Summary -->
					<div class="rounded-lg border bg-card">
						<div class="border-b px-4 py-3">
							<h3 class="text-sm font-medium">BOM Requirements</h3>
						</div>
						<div class="p-4">
							{#if selectedProducts().length > 0}
								<div class="space-y-3">
									{#each selectedProducts() as sp}
										<div class="rounded-md bg-muted/50 p-3">
											<div class="mb-1.5 flex items-center justify-between">
												<span class="font-mono text-xs font-semibold">{sp.code}</span>
												<span class="text-xs text-muted-foreground tabular-nums">qty: {sp.qty}</span
												>
											</div>
											{#if sp.bom_components && sp.bom_components.length > 0}
												{#each sp.bom_components as bom}
													<div class="flex items-center gap-1.5 text-xs text-muted-foreground">
														<ArrowRight class="h-3 w-3" />
														<span class="font-mono">{bom.component_code}</span>
														<span class="ml-auto font-medium text-foreground tabular-nums"
															>× {Math.round(sp.qty * sp.meta_data?.weight_per_sheet)} KG</span
														>
													</div>
												{/each}
											{:else}
												<div class="flex items-center gap-1.5 text-xs text-amber-600">
													<AlertTriangle class="h-3 w-3" />
													No BOM defined
												</div>
											{/if}
										</div>
									{/each}
								</div>
							{:else}
								<p class="py-4 text-center text-xs text-muted-foreground">
									Select products to see requirements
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
						<div class="flex flex-col gap-2">
							<Button type="submit" class="w-full">
								<Scissors class="mr-2 h-4 w-4" />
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
