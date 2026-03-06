<script lang="ts">
	import PageHeader from '$lib/components/page-header.svelte';
	import StatusBadge from '$lib/components/status-badge.svelte';
	import * as Card from '$lib/components/ui/card';
	import * as Table from '$lib/components/ui/table';
	import * as Dialog from '$lib/components/ui/dialog';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Warehouse, Search, Package, Layers } from '@lucide/svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	let searchQuery = $state('');
	let openDialog: number | null = $state(null);

	const filtered = $derived(
		searchQuery
			? data.stock.filter((item) => {
					const q = searchQuery.toLowerCase();
					return item.product_code.toLowerCase().includes(q);
				})
			: data.stock
	);

	const totalProducts = $derived(data.stock.length);
	const totalQty = $derived(data.stock.reduce((sum, s) => sum + s.total_quantity, 0));
	const totalLots = $derived(data.stock.reduce((sum, s) => sum + s.lot_count, 0));
</script>

<svelte:head>
	<title>LINE Store - MESA</title>
</svelte:head>

<PageHeader breadcrumbs={[{ label: 'Inventory' }, { label: 'LINE Store' }]} />

<div class="flex flex-1 flex-col gap-6 p-4 md:p-6">
	<!-- Stats -->
	<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
		<Card.Root>
			<Card.Content class="flex items-center gap-4 p-6">
				<div class="rounded-lg bg-indigo-50 p-3 dark:bg-indigo-950">
					<Package class="h-5 w-5 text-indigo-600" />
				</div>
				<div>
					<p class="text-2xl font-bold tracking-tight">{totalProducts}</p>
					<p class="text-sm text-muted-foreground">Products</p>
				</div>
			</Card.Content>
		</Card.Root>
		<Card.Root>
			<Card.Content class="flex items-center gap-4 p-6">
				<div class="rounded-lg bg-amber-50 p-3 dark:bg-amber-950">
					<Warehouse class="h-5 w-5 text-amber-600" />
				</div>
				<div>
					<p class="text-2xl font-bold tracking-tight">{totalQty.toLocaleString()}</p>
					<p class="text-sm text-muted-foreground">Total Qty</p>
				</div>
			</Card.Content>
		</Card.Root>
		<Card.Root>
			<Card.Content class="flex items-center gap-4 p-6">
				<div class="rounded-lg bg-green-50 p-3 dark:bg-green-950">
					<Layers class="h-5 w-5 text-green-600" />
				</div>
				<div>
					<p class="text-2xl font-bold tracking-tight">{totalLots}</p>
					<p class="text-sm text-muted-foreground">Active Lots</p>
				</div>
			</Card.Content>
		</Card.Root>
	</div>

	<!-- Stock Table -->
	<Card.Root>
		<Card.Header>
			<div class="flex items-center justify-between">
				<Card.Title class="flex items-center gap-2">
					<Warehouse class="h-4 w-4" />
					LINE Store Stock ({totalLots})
				</Card.Title>
				<div class="relative">
					<Search class="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
					<Input placeholder="Search products..." class="h-8 w-48 pl-9 text-sm" bind:value={searchQuery} />
				</div>
			</div>
		</Card.Header>
		<Card.Content class="p-0">
			<Table.Root>
				<Table.Header>
					<Table.Row>
						<Table.Head>Code</Table.Head>
						<Table.Head>Category</Table.Head>
						<Table.Head class="text-right">Available Qty</Table.Head>
						<Table.Head class="text-center">Lots</Table.Head>
					</Table.Row>
				</Table.Header>
				<Table.Body>
					{#each filtered as item}
						<Table.Row>
							<Table.Cell class="font-mono font-medium">{item.product_code}</Table.Cell>
							<Table.Cell><StatusBadge status={item.product_category} /></Table.Cell>
							<Table.Cell class="text-right font-medium">{item.total_quantity.toLocaleString()}</Table.Cell>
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
								<div class="flex flex-col items-center gap-2 text-muted-foreground">
									<Warehouse class="h-8 w-8 opacity-40" />
									<p>LINE Store is empty.</p>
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
							<Table.Head>Category</Table.Head>
							<Table.Head class="text-right">Quantity</Table.Head>
							<Table.Head>Confirmed</Table.Head>
						</Table.Row>
					</Table.Header>
					<Table.Body>
						{#each data.lotsByProduct[item.product_id] ?? [] as lot}
							<Table.Row>
								<Table.Cell class="font-mono text-xs">{lot.lot_number}</Table.Cell>
								<Table.Cell><StatusBadge status={lot.product_category} /></Table.Cell>
								<Table.Cell class="text-right font-medium">{lot.quantity.toLocaleString()}</Table.Cell>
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
