<script lang="ts">
	import PageHeader from '$lib/components/page-header.svelte';
	import * as Card from '$lib/components/ui/card';
	import * as Table from '$lib/components/ui/table';
	import { Button } from '$lib/components/ui/button';
	import { GitMerge } from '@lucide/svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
</script>

<svelte:head>
	<title>Merge - MESA</title>
</svelte:head>

<PageHeader breadcrumbs={[{ label: 'Delivery' }, { label: 'Merge Labels' }]} />

<div class="flex flex-1 flex-col gap-4 p-4">
	<div>
		<h2 class="text-lg font-semibold">Sub-Standard Lots Available for Merging</h2>
		<p class="text-sm text-muted-foreground">
			Combine sub-standard lots into standard packing quantities
		</p>
	</div>

	{#if data.products.length === 0}
		<Card.Root>
			<Card.Content class="flex flex-col items-center justify-center py-16">
				<GitMerge class="mb-4 h-12 w-12 text-muted-foreground/40" />
				<p class="text-muted-foreground">No sub-standard lots available for merging</p>
			</Card.Content>
		</Card.Root>
	{:else}
		{#each data.products as product}
			{@const totalQty = product.lots.reduce((sum: number, l: any) => sum + l.quantity, 0)}
			{@const canMerge = totalQty >= product.standard_packing}
			<Card.Root>
				<Card.Header>
					<div class="flex items-center justify-between">
						<div>
							<Card.Title class="font-mono text-base">{product.product_code}</Card.Title>
							<Card.Description>
								Standard Packing: {product.standard_packing}
							</Card.Description>
						</div>
						<div class="text-right">
							<p class="text-sm text-muted-foreground">
								{product.lots.length} lot{product.lots.length === 1 ? '' : 's'}
							</p>
							<p class="font-semibold">Total: {totalQty}</p>
						</div>
					</div>
				</Card.Header>
				<Card.Content class="p-0">
					<Table.Root>
						<Table.Header>
							<Table.Row>
								<Table.Head>Lot Number</Table.Head>
								<Table.Head class="text-right">Quantity</Table.Head>
							</Table.Row>
						</Table.Header>
						<Table.Body>
							{#each product.lots as lot}
								<Table.Row>
									<Table.Cell class="font-mono text-xs">{lot.lot_number}</Table.Cell>
									<Table.Cell class="text-right">{lot.quantity}</Table.Cell>
								</Table.Row>
							{/each}
							<Table.Row class="border-t-2">
								<Table.Cell class="font-semibold">Total</Table.Cell>
								<Table.Cell class="text-right font-semibold">{totalQty}</Table.Cell>
							</Table.Row>
						</Table.Body>
					</Table.Root>
				</Card.Content>
				<Card.Footer class="flex items-center justify-between">
					{#if canMerge}
						<p class="text-sm text-green-700">✓ Can be merged into standard lots</p>
						<Button href="/delivery/merge/{product.product_id}">
							<GitMerge class="mr-1.5 h-4 w-4" />
							Merge Lots
						</Button>
					{:else}
						<p class="text-sm text-amber-700">
							⚠️ Total quantity below standard ({product.standard_packing})
						</p>
						<Button variant="outline" disabled>Cannot Merge</Button>
					{/if}
				</Card.Footer>
			</Card.Root>
		{/each}
	{/if}
</div>
