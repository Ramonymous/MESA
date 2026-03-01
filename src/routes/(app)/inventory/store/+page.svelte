<script lang="ts">
	import PageHeader from '$lib/components/page-header.svelte';
	import StatusBadge from '$lib/components/status-badge.svelte';
	import * as Card from '$lib/components/ui/card';
	import * as Table from '$lib/components/ui/table';
	import { Input } from '$lib/components/ui/input';
	import { Warehouse, Search, Package } from '@lucide/svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	let searchQuery = $state('');

	const filtered = $derived(
		searchQuery
			? data.store.filter((item) => {
					const q = searchQuery.toLowerCase();
					return (
						item.lot_number.toLowerCase().includes(q) ||
						item.product_code.toLowerCase().includes(q)
					);
				})
			: data.store
	);

	const totalLots = $derived(data.store.length);
	const totalQty = $derived(data.store.reduce((s, item) => s + item.quantity, 0));
</script>

<PageHeader breadcrumbs={[{ label: 'Inventory' }, { label: 'LINE Store' }]} />

<div class="flex flex-1 flex-col gap-4 p-4">
	<!-- Stat Cards -->
	<div class="grid grid-cols-2 gap-4">
		<Card.Root>
			<Card.Content class="flex items-center gap-4 p-4">
				<div class="rounded-lg bg-primary/10 p-2.5">
					<Warehouse class="h-5 w-5 text-primary" />
				</div>
				<div>
					<p class="text-2xl font-bold">{totalLots}</p>
					<p class="text-xs text-muted-foreground">Active Lots</p>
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
	</div>

	<!-- Search -->
	<div class="relative">
		<Search class="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
		<Input placeholder="Search lot number, product code..." class="pl-9" bind:value={searchQuery} />
	</div>

	<!-- Table -->
	<Card.Root>
		<Card.Content class="p-0">
			<Table.Root>
				<Table.Header>
					<Table.Row>
						<Table.Head>Lot Number</Table.Head>
						<Table.Head>Product</Table.Head>
						<Table.Head>Category</Table.Head>
						<Table.Head>Quantity</Table.Head>
						<Table.Head>Confirmed</Table.Head>
					</Table.Row>
				</Table.Header>
				<Table.Body>
					{#each filtered as item}
						<Table.Row>
							<Table.Cell class="font-mono text-xs">{item.lot_number}</Table.Cell>
							<Table.Cell class="font-mono text-xs">{item.product_code}</Table.Cell>
							<Table.Cell><StatusBadge status={item.product_category} /></Table.Cell>
							<Table.Cell>{item.quantity}</Table.Cell>
							<Table.Cell class="text-muted-foreground">{item.confirmed_at ?? '—'}</Table.Cell>
						</Table.Row>
					{:else}
						<Table.Row>
							<Table.Cell colspan={5} class="h-24 text-center">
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
