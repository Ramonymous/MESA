<script lang="ts">
	import { enhance } from '$app/forms';
	import PageHeader from '$lib/components/page-header.svelte';
	import StatusBadge from '$lib/components/status-badge.svelte';
	import ScannerLot from '$lib/components/scanner-lot.svelte';
	import * as Card from '$lib/components/ui/card';
	import * as Table from '$lib/components/ui/table';
	import * as Dialog from '$lib/components/ui/dialog';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import { ScanBarcode, Warehouse, CheckCircle, Clock, Search, Package } from '@lucide/svelte';
	import { toast } from 'svelte-sonner';
	import type { PageData } from './$types';

	let { data, form }: { data: PageData; form: any } = $props();

	let lotInput = $state('');
	let scanning = $state(false);
	let searchQuery = $state('');
	let openDialog: number | null = $state(null);

	const pending = $derived(
		data.stock.filter((item) => {
			const lots = data.lotsByProduct[item.product_id] ?? [];
			return lots.some((lot) => lot.status === 'PENDING');
		})
	);

	const filtered = $derived(
		data.stock.filter((item) => {
			if (!searchQuery) return true;
			const q = searchQuery.toLowerCase();
			return item.product_code.toLowerCase().includes(q);
		})
	);

	const totalProducts = $derived(data.stock.length);
	const totalActive = $derived(data.stock.reduce((s, i) => s + i.lot_count, 0));
	const totalQty = $derived(data.stock.reduce((s, i) => s + i.total_quantity, 0));

	$effect(() => {
		if (form?.success) {
			toast.success('Lot scanned successfully');
			lotInput = '';
		}
	});

	function getPendingLots(productId: number) {
		const lots = data.lotsByProduct[productId] ?? [];
		return lots.filter((lot) => lot.status === 'PENDING');
	}
</script>

<svelte:head>
	<title>PC Store - MESA</title>
</svelte:head>

<PageHeader breadcrumbs={[{ label: 'Delivery' }, { label: 'PC Store' }]} />

<div class="flex flex-1 flex-col gap-6 p-4 md:p-6">
	<!-- Stats -->
	<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
		<Card.Root>
			<Card.Content class="flex items-center gap-4 p-6">
				<div class="rounded-lg bg-amber-50 p-3 dark:bg-amber-950">
					<Clock class="h-5 w-5 text-amber-600" />
				</div>
				<div>
					<p class="text-2xl font-bold tracking-tight">{pending.length}</p>
					<p class="text-sm text-muted-foreground">Pending</p>
				</div>
			</Card.Content>
		</Card.Root>
		<Card.Root>
			<Card.Content class="flex items-center gap-4 p-6">
				<div class="rounded-lg bg-indigo-50 p-3 dark:bg-indigo-950">
					<Package class="h-5 w-5 text-indigo-600" />
				</div>
				<div>
					<p class="text-2xl font-bold tracking-tight">{totalActive}</p>
					<p class="text-sm text-muted-foreground">Active Lots</p>
				</div>
			</Card.Content>
		</Card.Root>
		<Card.Root>
			<Card.Content class="flex items-center gap-4 p-6">
				<div class="rounded-lg bg-green-50 p-3 dark:bg-green-950">
					<Warehouse class="h-5 w-5 text-green-600" />
				</div>
				<div>
					<p class="text-2xl font-bold tracking-tight">{totalQty.toLocaleString()}</p>
					<p class="text-sm text-muted-foreground">Total Qty</p>
				</div>
			</Card.Content>
		</Card.Root>
	</div>

	<!-- Scan Form -->
	<Card.Root>
		<Card.Header>
			<div class="flex items-center justify-between">
				<div class="space-y-1">
					<Card.Title class="flex items-center gap-2 text-base">
						<ScanBarcode class="h-4 w-4" />
						Scan to PC Store
					</Card.Title>
					<Card.Description>Only FINISH_GOODS can be received to PC Store</Card.Description>
				</div>
				<Button variant="outline" size="sm" onclick={() => (scanning = !scanning)}>
					<ScanBarcode class="mr-1.5 h-4 w-4" />
					{scanning ? 'Hide' : 'Scan QR'}
				</Button>
			</div>
		</Card.Header>
		<Card.Content>
			{#if form?.error}
				<div class="mb-3 rounded-md border border-destructive/20 bg-destructive/10 px-3 py-2 text-sm text-destructive">
					{form.error}
				</div>
			{/if}
			{#if form?.success}
				<div class="mb-3 rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">
					Lot scanned successfully
				</div>
			{/if}

			{#if scanning}
				<ScannerLot
					onScan={(lotNumber) => (lotInput = lotNumber)}
					onClose={() => (scanning = false)}
				/>
			{/if}

			<form method="POST" action="?/scan" use:enhance class="mt-3 flex items-end gap-2">
				<div class="flex-1 space-y-2">
					<Label for="lot-input">Lot Number</Label>
					<Input
						id="lot-input"
						type="text"
						name="lot_number"
						placeholder="Enter lot number..."
						class="font-mono"
						bind:value={lotInput}
						autofocus
					/>
				</div>
				<Button type="submit">Scan</Button>
			</form>
		</Card.Content>
	</Card.Root>

	<!-- Pending Receipt -->
	{#each data.stock as item}
		{@const pendingLots = getPendingLots(item.product_id)}
		{#if pendingLots.length > 0}
			<Card.Root>
				<Card.Header>
					<Card.Title class="flex items-center gap-2 text-amber-700">
						<Clock class="h-4 w-4" />
						Pending: {item.product_code} ({pendingLots.length})
					</Card.Title>
				</Card.Header>
				<Card.Content class="p-0">
					<Table.Root>
						<Table.Header>
							<Table.Row>
								<Table.Head>Lot Number</Table.Head>
								<Table.Head class="text-right">Qty</Table.Head>
								<Table.Head>Scanned</Table.Head>
								<Table.Head class="text-right">Action</Table.Head>
							</Table.Row>
						</Table.Header>
						<Table.Body>
							{#each pendingLots as lot}
								<Table.Row>
									<Table.Cell class="font-mono text-xs">{lot.lot_number}</Table.Cell>
									<Table.Cell class="text-right font-medium">{lot.quantity}</Table.Cell>
									<Table.Cell class="text-xs text-muted-foreground">{lot.scanned_at}</Table.Cell>
									<Table.Cell class="text-right">
										<form
											method="POST"
											action="?/confirmReceipt"
											use:enhance={() => {
												return async ({ result, update }) => {
													if (result.type === 'success') {
														toast.success('Receipt confirmed');
													}
													await update();
												};
											}}
											class="inline"
										>
											<input type="hidden" name="id" value={lot.id} />
											<Button variant="ghost" size="sm" type="submit">
												<CheckCircle class="mr-1.5 h-3.5 w-3.5 text-green-600" />
												Confirm
											</Button>
										</form>
									</Table.Cell>
								</Table.Row>
							{/each}
						</Table.Body>
					</Table.Root>
				</Card.Content>
			</Card.Root>
		{/if}
	{/each}

	<!-- PC Store Stock -->
	<Card.Root>
		<Card.Header>
			<div class="flex items-center justify-between">
				<Card.Title class="flex items-center gap-2">
					<Warehouse class="h-4 w-4" />
					PC Store Stock ({totalActive})
				</Card.Title>
				<div class="relative">
					<Search class="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
					<Input
						placeholder="Search products..."
						class="h-8 w-48 pl-9 text-sm"
						bind:value={searchQuery}
					/>
				</div>
			</div>
		</Card.Header>
		<Card.Content class="p-0">
			<Table.Root>
				<Table.Header>
					<Table.Row>
						<Table.Head>Product</Table.Head>
						<Table.Head>Category</Table.Head>
						<Table.Head class="text-right">Total Qty</Table.Head>
						<Table.Head class="text-center">Lots</Table.Head>
					</Table.Row>
				</Table.Header>
				<Table.Body>
					{#each filtered as item}
						{@const lots = data.lotsByProduct[item.product_id] ?? []}
						{@const activeLots = lots.filter((l) => l.status === 'ACTIVE')}
						{@const hasBelowStandard = activeLots.some((l) => {
							const meta = l.meta_data as Record<string, unknown>;
							const standardPacking = Number(meta?.standard_packing ?? 0);
							return standardPacking > 0 && l.quantity < standardPacking;
						})}
						<Table.Row class={hasBelowStandard ? 'bg-amber-50/50' : ''}>
							<Table.Cell class="font-mono font-medium">{item.product_code}</Table.Cell>
							<Table.Cell><StatusBadge status={item.product_category} /></Table.Cell>
							<Table.Cell class="text-right">
								<div class="flex items-center justify-end gap-2">
									<span class="font-medium">{item.total_quantity}</span>
									{#if hasBelowStandard}
										<span
											class="inline-flex items-center rounded-md bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800"
											title="Below standard packing"
										>
											SUB-STD
										</span>
									{/if}
								</div>
							</Table.Cell>
							<Table.Cell class="text-center">
								<button
									class="text-sm text-blue-600 hover:underline"
									onclick={() => (openDialog = item.product_id)}
								>
									{item.lot_count} lot{item.lot_count > 1 ? 's' : ''}
								</button>
							</Table.Cell>
						</Table.Row>
					{:else}
						<Table.Row>
							<Table.Cell colspan={4} class="h-24 text-center">
								<div class="flex flex-col items-center justify-center gap-3">
									<div class="rounded-full bg-muted p-4">
										<Warehouse class="h-8 w-8 text-muted-foreground" />
									</div>
									<p class="text-sm font-medium text-muted-foreground">PC Store is empty</p>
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
				<Dialog.Title class="font-mono">Lots for {item.product_code}</Dialog.Title>
				<Dialog.Description>
					Total: {item.total_quantity.toLocaleString()}
				</Dialog.Description>
			</Dialog.Header>
			<div class="max-h-[60vh] overflow-y-auto">
				<Table.Root>
					<Table.Header>
						<Table.Row>
							<Table.Head>Lot Number</Table.Head>
							<Table.Head>Status</Table.Head>
							<Table.Head class="text-right">Quantity</Table.Head>
							<Table.Head>Confirmed</Table.Head>
						</Table.Row>
					</Table.Header>
					<Table.Body>
						{#each data.lotsByProduct[item.product_id] ?? [] as lot}
							{@const meta = lot.meta_data as Record<string, unknown>}
							{@const standardPacking = Number(meta?.standard_packing ?? 0)}
							{@const isBelowStandard = standardPacking > 0 && lot.quantity < standardPacking}
							<Table.Row class={isBelowStandard ? 'bg-amber-50/50' : ''}>
								<Table.Cell class="font-mono text-xs">{lot.lot_number}</Table.Cell>
								<Table.Cell>
									<StatusBadge status={lot.status} />
								</Table.Cell>
								<Table.Cell class="text-right">
									<div class="flex items-center justify-end gap-2">
										<span class="font-medium">{lot.quantity}</span>
										{#if isBelowStandard}
											<span
												class="inline-flex items-center rounded-md bg-amber-100 px-1.5 py-0.5 text-xs font-medium text-amber-800"
											>
												SUB-STD
											</span>
										{/if}
									</div>
								</Table.Cell>
								<Table.Cell class="text-xs text-muted-foreground">{lot.confirmed_at ?? '—'}</Table.Cell>
							</Table.Row>
						{:else}
							<Table.Row>
								<Table.Cell colspan={4} class="h-16 text-center text-muted-foreground">
									No lots found.
								</Table.Cell>
							</Table.Row>
						{/each}
					</Table.Body>
				</Table.Root>
			</div>
			<Dialog.Footer>
				<Button variant="outline" onclick={() => (openDialog = null)}>Close</Button>
			</Dialog.Footer>
		</Dialog.Content>
	</Dialog.Root>
{/each}
