<script lang="ts">
	import PageHeader from '$lib/components/page-header.svelte';
	import * as Card from '$lib/components/ui/card';
	import * as Table from '$lib/components/ui/table';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Scissors, Search } from '@lucide/svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	let searchQuery = $state('');

	const filtered = $derived(
		searchQuery
			? data.lots.filter((lot) => {
					const q = searchQuery.toLowerCase();
					return (
						lot.lot_number.toLowerCase().includes(q) || lot.product_code.toLowerCase().includes(q)
					);
				})
			: data.lots
	);
</script>

<svelte:head>
	<title>Split - MESA</title>
</svelte:head>

<PageHeader breadcrumbs={[{ label: 'Delivery' }, { label: 'Split Labels' }]} />

<div class="flex flex-1 flex-col gap-4 p-4">
	<div>
		<h2 class="text-lg font-semibold">Lots Needing Split</h2>
		<p class="text-sm text-muted-foreground">
			{data.lots.length} lots exceed standard packing quantity
		</p>
	</div>

	<!-- Search -->
	<div class="relative">
		<Search class="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
		<Input placeholder="Search lot number, product..." class="pl-9" bind:value={searchQuery} />
	</div>

	<!-- Table -->
	<Card.Root>
		<Card.Content class="p-0">
			<Table.Root>
				<Table.Header>
					<Table.Row>
						<Table.Head>Lot Number</Table.Head>
						<Table.Head>Product</Table.Head>
						<Table.Head>Qty</Table.Head>
						<Table.Head>Standard Packing</Table.Head>
						<Table.Head class="text-right">Action</Table.Head>
					</Table.Row>
				</Table.Header>
				<Table.Body>
					{#each filtered as lot}
						{@const meta = lot.meta_data}
						<Table.Row>
							<Table.Cell class="font-mono text-xs">{lot.lot_number}</Table.Cell>
							<Table.Cell class="font-mono text-xs">{lot.product_code}</Table.Cell>
							<Table.Cell>{lot.quantity}</Table.Cell>
							<Table.Cell>{meta?.standard_packing ?? '—'}</Table.Cell>
							<Table.Cell class="text-right">
								<Button variant="ghost" size="sm" href="/delivery/split/{lot.id}">
									<Scissors class="mr-1.5 h-3.5 w-3.5" />
									Split
								</Button>
							</Table.Cell>
						</Table.Row>
					{:else}
						<Table.Row>
							<Table.Cell colspan={5} class="h-24 text-center">
								<div class="flex flex-col items-center gap-2 text-muted-foreground">
									<Scissors class="h-8 w-8 opacity-40" />
									<p>No lots need splitting.</p>
								</div>
							</Table.Cell>
						</Table.Row>
					{/each}
				</Table.Body>
			</Table.Root>
		</Card.Content>
	</Card.Root>
</div>
