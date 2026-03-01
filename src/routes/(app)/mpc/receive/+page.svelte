<script lang="ts">
	import { enhance } from '$app/forms';
	import PageHeader from '$lib/components/page-header.svelte';
	import StatusBadge from '$lib/components/status-badge.svelte';
	import * as Card from '$lib/components/ui/card';
	import * as Table from '$lib/components/ui/table';
	import * as AlertDialog from '$lib/components/ui/alert-dialog';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Combobox } from '$lib/components/ui/combobox';
	import { Plus, Trash2, PackageCheck, Printer, Search } from '@lucide/svelte';
	import { printLot, printLots } from '$lib/utils/print';
	import { toast } from 'svelte-sonner';
	import type { PageData, ActionData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	let rows = $state([{ product_id: '', qty: 1, supplier_lot_number: '' }]);
	let newLotIds: number[] = $state([]);
	let printError = $state<string | null>(null);
	let showPrintError = $state(false);
	let historySearch = $state('');

	const productOptions = $derived(
		data.rawMaterialProducts.map((p: any) => ({ value: String(p.id), label: p.code }))
	);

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
		const p = data.rawMaterialProducts.find((p: any) => String(p.id) === productId);
		return p?.category;
	}

	const filteredLots = $derived(
		historySearch
			? data.lots.filter((lot: any) => {
					const q = historySearch.toLowerCase();
					return (
						lot.lot_number.toLowerCase().includes(q) ||
						lot.product_code.toLowerCase().includes(q) ||
						(lot.supplier ?? '').toLowerCase().includes(q) ||
						(lot.supplier_lot_number ?? '').toLowerCase().includes(q)
					);
				})
			: data.lots
	);

	$effect(() => {
		if (form?.success && form?.newLots) {
			newLotIds = form.newLots.map((l: any) => l.id);
			toast.success(`Received ${form.newLots.length} lot(s) successfully`);
		}
	});

	async function handlePrintLot(lotId: number) {
		const result = await printLot(lotId);
		if (result.success) {
			toast.success('Print job sent');
		} else {
			printError = result.error ?? 'Failed to print';
			showPrintError = true;
		}
	}

	async function handlePrintLots() {
		const result = await printLots(newLotIds);
		if (result.success) {
			toast.success(`Printed ${newLotIds.length} label(s)`);
		} else {
			printError = result.error ?? 'Failed to print';
			showPrintError = true;
		}
	}
</script>

<PageHeader breadcrumbs={[{ label: 'MPC' }, { label: 'Receive Material' }]} />

<div class="flex flex-1 flex-col gap-6 p-4 md:p-6">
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
	>
		<Card.Root>
			<Card.Header>
				<Card.Title class="flex items-center gap-2">
					<PackageCheck class="h-5 w-5" />
					Receipt Header
				</Card.Title>
			</Card.Header>
			<Card.Content>
				<div class="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
					<div class="space-y-2">
						<label class="text-sm font-medium" for="date">Date</label>
						<Input id="date" name="date" type="date" required value={today} />
					</div>
					<div class="space-y-2">
						<label class="text-sm font-medium" for="supplier">Supplier</label>
						<Input
							id="supplier"
							name="supplier"
							type="text"
							required
							placeholder="Enter supplier name"
						/>
					</div>
				</div>

				<Card.Title class="mb-4 text-base">Items</Card.Title>

				<div class="mb-4 rounded-md border">
					<Table.Root>
						<Table.Header>
							<Table.Row>
								<Table.Head class="font-medium">Product</Table.Head>
								<Table.Head class="font-medium">Category</Table.Head>
								<Table.Head class="font-medium">Qty</Table.Head>
								<Table.Head class="font-medium">Supplier Lot No.</Table.Head>
								<Table.Head class="w-10"></Table.Head>
							</Table.Row>
						</Table.Header>
						<Table.Body>
							{#each rows as row, i}
								<Table.Row>
									<Table.Cell>
										<Combobox
											options={productOptions}
											bind:value={row.product_id}
											name="items[{i}][product_id]"
											placeholder="Select..."
											searchPlaceholder="Search products..."
										/>
									</Table.Cell>
									<Table.Cell>
										<StatusBadge status={getProductCategory(row.product_id) ?? ''} />
									</Table.Cell>
									<Table.Cell>
										<Input
											name="items[{i}][qty]"
											type="number"
											min="1"
											bind:value={row.qty}
											required
											class="w-24"
										/>
									</Table.Cell>
									<Table.Cell>
										<Input
											name="items[{i}][supplier_lot_number]"
											type="text"
											bind:value={row.supplier_lot_number}
											required
											class="font-mono"
										/>
									</Table.Cell>
									<Table.Cell>
										<Button
											variant="ghost"
											size="icon"
											onclick={() => deleteRow(i)}
											disabled={rows.length === 1}
										>
											<Trash2 class="h-4 w-4 text-destructive" />
										</Button>
									</Table.Cell>
								</Table.Row>
							{/each}
						</Table.Body>
					</Table.Root>
				</div>

				<Button variant="outline" size="sm" onclick={addRow} class="mb-4">
					<Plus class="mr-2 h-4 w-4" />
					Add Item
				</Button>

				{#if form?.error}
					<div class="mb-4 rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
						{form.error}
					</div>
				{/if}

				<Button type="submit">
					<PackageCheck class="mr-2 h-4 w-4" />
					Submit Receipt
				</Button>
			</Card.Content>
		</Card.Root>
	</form>

	<Card.Root>
		<Card.Header class="flex flex-row items-center justify-between">
			<div class="flex-1">
				<Card.Title>Received Lots History</Card.Title>
			</div>
			<div class="flex items-center gap-2">
				<div class="relative">
					<Search
						class="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
					/>
					<Input
						placeholder="Search lots..."
						class="h-8 w-48 pl-9 text-sm"
						bind:value={historySearch}
					/>
				</div>
				{#if newLotIds.length > 0}
					<Button variant="outline" size="sm" onclick={handlePrintLots}>
						<Printer class="mr-2 h-4 w-4" />
						Print Labels ({newLotIds.length})
					</Button>
				{/if}
			</div>
		</Card.Header>
		<Card.Content class="p-0">
			<Table.Root>
				<Table.Header>
					<Table.Row>
						<Table.Head class="font-medium">Lot Number</Table.Head>
						<Table.Head class="font-medium">Product</Table.Head>
						<Table.Head class="font-medium">Category</Table.Head>
						<Table.Head class="font-medium">Supplier</Table.Head>
						<Table.Head class="font-medium">Supplier Lot</Table.Head>
						<Table.Head class="text-right font-medium">Qty</Table.Head>
						<Table.Head class="font-medium">Received</Table.Head>
						<Table.Head class="w-10"></Table.Head>
					</Table.Row>
				</Table.Header>
				<Table.Body>
					{#each filteredLots as lot}
						<Table.Row class={newLotIds.includes(lot.id) ? 'bg-green-50' : ''}>
							<Table.Cell class="font-mono text-xs">{lot.lot_number}</Table.Cell>
							<Table.Cell class="font-mono text-xs">{lot.product_code}</Table.Cell>
							<Table.Cell><StatusBadge status={lot.product_category} /></Table.Cell>
							<Table.Cell class="text-muted-foreground">{lot.supplier ?? '—'}</Table.Cell>
							<Table.Cell class="text-muted-foreground"
								>{lot.supplier_lot_number ?? '—'}</Table.Cell
							>
							<Table.Cell class="text-right">{lot.quantity.toLocaleString()}</Table.Cell>
							<Table.Cell class="text-muted-foreground">{lot.received_date}</Table.Cell>
							<Table.Cell>
								<Button variant="ghost" size="icon" onclick={() => handlePrintLot(lot.id)}>
									<Printer class="h-4 w-4" />
								</Button>
							</Table.Cell>
						</Table.Row>
					{:else}
						<Table.Row>
							<Table.Cell colspan={8} class="h-24 text-center text-muted-foreground">
								No received lots yet.
							</Table.Cell>
						</Table.Row>
					{/each}
				</Table.Body>
			</Table.Root>
		</Card.Content>
	</Card.Root>

	<AlertDialog.Root open={showPrintError} onOpenChange={(open) => (showPrintError = open)}>
		<AlertDialog.Content>
			<AlertDialog.Header>
				<AlertDialog.Title>Cannot Print</AlertDialog.Title>
				<AlertDialog.Description>
					{printError}
				</AlertDialog.Description>
			</AlertDialog.Header>
			<AlertDialog.Footer>
				<AlertDialog.Action onclick={() => (showPrintError = false)}>OK</AlertDialog.Action>
			</AlertDialog.Footer>
		</AlertDialog.Content>
	</AlertDialog.Root>
</div>
