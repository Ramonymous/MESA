<script lang="ts">
	import PageHeader from '$lib/components/page-header.svelte';
	import StatusBadge from '$lib/components/status-badge.svelte';
	import * as Card from '$lib/components/ui/card';
	import * as Table from '$lib/components/ui/table';
	import * as Dialog from '$lib/components/ui/dialog';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Checkbox } from '$lib/components/ui/checkbox';
	import { Warehouse, Search, Printer, Package } from '@lucide/svelte';
	import { printLot, printLots } from '$lib/utils/print';
	import { toast } from 'svelte-sonner';

	let { data } = $props();

	let searchQuery = $state('');
	let openDialog: number | null = $state(null);
	let selectedLots: number[] = $state([]);

	const filtered = $derived(
		searchQuery
			? data.stock.filter((item) => {
					const q = searchQuery.toLowerCase();
					return (
						item.product_code.toLowerCase().includes(q) || item.specs.toLowerCase().includes(q)
					);
				})
			: data.stock
	);

	const totalMaterials = $derived(data.stock.length);
	const totalQty = $derived(data.stock.reduce((sum, s) => sum + s.total_quantity, 0));
	const totalLots = $derived(data.stock.reduce((sum, s) => sum + s.lot_count, 0));

	function toggleLot(lotId: number) {
		if (selectedLots.includes(lotId)) {
			selectedLots = selectedLots.filter((id) => id !== lotId);
		} else {
			selectedLots = [...selectedLots, lotId];
		}
	}

	function openLotDialog(productId: number) {
		openDialog = productId;
		selectedLots = [];
	}

	async function handlePrintLot(lotId: number) {
		const result = await printLot(lotId);
		if (result.success) {
			toast.success('Print job sent successfully');
		} else {
			toast.error(result.error ?? 'Failed to print');
		}
	}

	async function handleBatchPrint() {
		if (selectedLots.length === 0) return;
		const result = await printLots(selectedLots);
		if (result.success) {
			toast.success(`Printed ${selectedLots.length} label(s)`);
			selectedLots = [];
		} else {
			toast.error(result.error ?? 'Failed to print');
		}
	}
</script>

<svelte:head>
	<title>Raw Material Stock - MESA</title>
</svelte:head>

<PageHeader breadcrumbs={[{ label: 'MPC' }, { label: 'Raw Material Stock' }]} />

<div class="flex flex-1 flex-col gap-4 p-4">
	<!-- Stat Cards -->
	<div class="grid grid-cols-3 gap-4">
		<Card.Root>
			<Card.Content class="flex items-center gap-4 p-4">
				<div class="rounded-lg bg-primary/10 p-2.5">
					<Warehouse class="h-5 w-5 text-primary" />
				</div>
				<div>
					<p class="text-2xl font-bold">{totalMaterials}</p>
					<p class="text-xs text-muted-foreground">Total Materials</p>
				</div>
			</Card.Content>
		</Card.Root>
		<Card.Root>
			<Card.Content class="flex items-center gap-4 p-4">
				<div class="rounded-lg bg-amber-500/10 p-2.5">
					<Package class="h-5 w-5 text-amber-600" />
				</div>
				<div>
					<p class="text-2xl font-bold">{totalQty.toLocaleString()}</p>
					<p class="text-xs text-muted-foreground">Total Qty</p>
				</div>
			</Card.Content>
		</Card.Root>
		<Card.Root>
			<Card.Content class="flex items-center gap-4 p-4">
				<div class="rounded-lg bg-green-500/10 p-2.5">
					<Package class="h-5 w-5 text-green-600" />
				</div>
				<div>
					<p class="text-2xl font-bold">{totalLots}</p>
					<p class="text-xs text-muted-foreground">Total Lots</p>
				</div>
			</Card.Content>
		</Card.Root>
	</div>

	<!-- Search -->
	<div class="relative">
		<Search class="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
		<Input placeholder="Search product code, specs..." class="pl-9" bind:value={searchQuery} />
	</div>

	<!-- Stock Table -->
	<Card.Root>
		<Card.Content class="p-0">
			<Table.Root>
				<Table.Header>
					<Table.Row>
						<Table.Head>Code</Table.Head>
						<Table.Head>Specifications</Table.Head>
						<Table.Head>Category</Table.Head>
						<Table.Head class="text-right">Available Qty</Table.Head>
						<Table.Head class="text-center">Total Lots</Table.Head>
					</Table.Row>
				</Table.Header>
				<Table.Body>
					{#each filtered as item}
						<Table.Row>
							<Table.Cell class="font-mono font-medium">{item.product_code}</Table.Cell>
							<Table.Cell class="text-muted-foreground">{item.specs.trim()}</Table.Cell>
							<Table.Cell><StatusBadge status={item.product_category} /></Table.Cell>
							<Table.Cell class="text-right font-medium"
								>{item.total_quantity.toLocaleString()}</Table.Cell
							>
							<Table.Cell class="text-center">
								<Button variant="outline" size="sm" onclick={() => openLotDialog(item.product_id)}>
									{item.lot_count} lot{item.lot_count > 1 ? 's' : ''}
								</Button>
							</Table.Cell>
						</Table.Row>
					{:else}
						<Table.Row>
							<Table.Cell colspan={5} class="h-24 text-center">
								<div class="flex flex-col items-center gap-2 text-muted-foreground">
									<Warehouse class="h-8 w-8 opacity-40" />
									<p>No raw materials in stock.</p>
								</div>
							</Table.Cell>
						</Table.Row>
					{/each}
				</Table.Body>
			</Table.Root>
		</Card.Content>
	</Card.Root>
</div>

{#each data.stock as item}
	<Dialog.Root
		open={openDialog === item.product_id}
		onOpenChange={(open) => (open ? (openDialog = item.product_id) : (openDialog = null))}
	>
		<Dialog.Content class="max-w-2xl">
			<Dialog.Header>
				<Dialog.Title>Lots for {item.product_code}</Dialog.Title>
				<Dialog.Description>
					{item.specs.trim()} — Total: {item.total_quantity.toLocaleString()}
				</Dialog.Description>
			</Dialog.Header>
			<div class="max-h-[60vh] overflow-y-auto">
				<Table.Root>
					<Table.Header>
						<Table.Row>
							<Table.Head class="w-10"></Table.Head>
							<Table.Head>Lot Number</Table.Head>
							<Table.Head>Source</Table.Head>
							<Table.Head>Supplier</Table.Head>
							<Table.Head class="text-right">Original</Table.Head>
							<Table.Head class="text-right">Available</Table.Head>
							<Table.Head>Received</Table.Head>
							<Table.Head class="text-center">Print</Table.Head>
						</Table.Row>
					</Table.Header>
					<Table.Body>
						{#each data.lotsByProduct[item.product_id] ?? [] as lot}
							<Table.Row>
								<Table.Cell>
									<Checkbox
										checked={selectedLots.includes(lot.id)}
										onCheckedChange={() => toggleLot(lot.id)}
									/>
								</Table.Cell>
								<Table.Cell class="font-mono text-xs">{lot.lot_number}</Table.Cell>
								<Table.Cell>
									<span
										class:text-amber-600={lot.source === 'PRODUCED'}
										class:text-blue-600={lot.source === 'PURCHASED'}
									>
										{lot.source}
									</span>
								</Table.Cell>
								<Table.Cell class="text-muted-foreground">{lot.supplier ?? '—'}</Table.Cell>
								<Table.Cell class="text-right text-muted-foreground"
									>{lot.quantity.toLocaleString()}</Table.Cell
								>
								<Table.Cell class="text-right font-medium"
									>{lot.available_qty.toLocaleString()}</Table.Cell
								>
								<Table.Cell class="text-muted-foreground">{lot.received_date}</Table.Cell>
								<Table.Cell class="text-center">
									<Button variant="ghost" size="icon" onclick={() => handlePrintLot(lot.id)}>
										<Printer class="h-4 w-4" />
									</Button>
								</Table.Cell>
							</Table.Row>
						{:else}
							<Table.Row>
								<Table.Cell colspan={8} class="h-16 text-center text-muted-foreground">
									No lots found.
								</Table.Cell>
							</Table.Row>
						{/each}
					</Table.Body>
				</Table.Root>
			</div>
			<Dialog.Footer class="gap-2">
				{#if selectedLots.length > 0}
					<Button onclick={handleBatchPrint}>
						<Printer class="mr-2 h-4 w-4" />
						Print Selected ({selectedLots.length})
					</Button>
				{/if}
				<Button variant="outline" onclick={() => (openDialog = null)}>Close</Button>
			</Dialog.Footer>
		</Dialog.Content>
	</Dialog.Root>
{/each}
