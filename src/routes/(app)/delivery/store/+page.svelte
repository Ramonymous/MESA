<script lang="ts">
	import { enhance } from '$app/forms';
	import PageHeader from '$lib/components/page-header.svelte';
	import StatusBadge from '$lib/components/status-badge.svelte';
	import * as Card from '$lib/components/ui/card';
	import * as Table from '$lib/components/ui/table';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { ScanBarcode, Warehouse, CheckCircle, Clock, Package, Search } from '@lucide/svelte';
	import { toast } from 'svelte-sonner';
	import type { PageData } from './$types';

	let { data, form }: { data: PageData; form: any } = $props();

	let searchQuery = $state('');

	const pending = $derived(data.store.filter((i) => i.status === 'PENDING'));
	const active = $derived(
		data.store.filter((i) => {
			if (i.status !== 'ACTIVE') return false;
			if (!searchQuery) return true;
			const q = searchQuery.toLowerCase();
			return (
				i.lot_number.toLowerCase().includes(q) || i.product_code.toLowerCase().includes(q)
			);
		})
	);

	const totalActive = $derived(data.store.filter((i) => i.status === 'ACTIVE').length);
	const totalQty = $derived(
		data.store
			.filter((i) => i.status === 'ACTIVE')
			.reduce((s, i) => s + i.quantity, 0)
	);

	$effect(() => {
		if (form?.success) {
			toast.success('Lot scanned successfully');
		}
	});
</script>

<PageHeader breadcrumbs={[{ label: 'Delivery' }, { label: 'PC Store' }]} />

<div class="flex flex-1 flex-col gap-6 p-4">
	<!-- Scan Form -->
	<Card.Root>
		<Card.Header>
			<Card.Title class="flex items-center gap-2">
				<ScanBarcode class="h-5 w-5" />
				Scan to PC Store
			</Card.Title>
			<Card.Description>Only FINISH_GOODS can be received to PC Store</Card.Description>
		</Card.Header>
		<Card.Content>
			<form method="POST" action="?/scan" use:enhance class="flex gap-2">
				<Input
					type="text"
					name="lot_number"
					placeholder="Enter lot number"
					class="max-w-md font-mono"
				/>
				<Button type="submit">Scan</Button>
			</form>
			{#if form?.error}
				<p class="mt-2 text-sm text-destructive">{form.error}</p>
			{/if}
		</Card.Content>
	</Card.Root>

	<!-- Stat Cards -->
	<div class="grid grid-cols-3 gap-4">
		<Card.Root>
			<Card.Content class="flex items-center gap-4 p-4">
				<div class="rounded-lg bg-amber-500/10 p-2.5">
					<Clock class="h-5 w-5 text-amber-600" />
				</div>
				<div>
					<p class="text-2xl font-bold">{pending.length}</p>
					<p class="text-xs text-muted-foreground">Pending</p>
				</div>
			</Card.Content>
		</Card.Root>
		<Card.Root>
			<Card.Content class="flex items-center gap-4 p-4">
				<div class="rounded-lg bg-primary/10 p-2.5">
					<Warehouse class="h-5 w-5 text-primary" />
				</div>
				<div>
					<p class="text-2xl font-bold">{totalActive}</p>
					<p class="text-xs text-muted-foreground">Active Lots</p>
				</div>
			</Card.Content>
		</Card.Root>
		<Card.Root>
			<Card.Content class="flex items-center gap-4 p-4">
				<div class="rounded-lg bg-green-500/10 p-2.5">
					<Package class="h-5 w-5 text-green-600" />
				</div>
				<div>
					<p class="text-2xl font-bold">{totalQty.toLocaleString()}</p>
					<p class="text-xs text-muted-foreground">Total Qty</p>
				</div>
			</Card.Content>
		</Card.Root>
	</div>

	<!-- Pending Receipt -->
	{#if pending.length > 0}
		<Card.Root>
			<Card.Header>
				<Card.Title class="flex items-center gap-2 text-amber-700">
					<Clock class="h-4 w-4" />
					Pending Receipt ({pending.length})
				</Card.Title>
			</Card.Header>
			<Card.Content class="p-0">
				<Table.Root>
					<Table.Header>
						<Table.Row>
							<Table.Head>Lot Number</Table.Head>
							<Table.Head>Product</Table.Head>
							<Table.Head>Qty</Table.Head>
							<Table.Head>Scanned</Table.Head>
							<Table.Head class="text-right">Action</Table.Head>
						</Table.Row>
					</Table.Header>
					<Table.Body>
						{#each pending as item}
							<Table.Row>
								<Table.Cell class="font-mono text-xs">{item.lot_number}</Table.Cell>
								<Table.Cell class="font-mono text-xs">{item.product_code}</Table.Cell>
								<Table.Cell>{item.quantity}</Table.Cell>
								<Table.Cell class="text-muted-foreground">{item.scanned_at}</Table.Cell>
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
										<input type="hidden" name="id" value={item.id} />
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

	<!-- PC Store Stock -->
	<Card.Root>
		<Card.Header class="flex flex-row items-center justify-between">
			<Card.Title>PC Store Stock ({totalActive})</Card.Title>
			<div class="relative">
				<Search class="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
				<Input
					placeholder="Search lots..."
					class="h-8 w-48 pl-9 text-sm"
					bind:value={searchQuery}
				/>
			</div>
		</Card.Header>
		<Card.Content class="p-0">
			<Table.Root>
				<Table.Header>
					<Table.Row>
						<Table.Head>Lot Number</Table.Head>
						<Table.Head>Product</Table.Head>
						<Table.Head>Quantity</Table.Head>
						<Table.Head>Confirmed</Table.Head>
					</Table.Row>
				</Table.Header>
				<Table.Body>
					{#each active as item}
					{@const meta = item.meta_data}
					{@const standardPacking = Number(meta?.standard_packing ?? 0)}
					{@const isBelowStandard = standardPacking > 0 && item.quantity < standardPacking}
					<Table.Row class={isBelowStandard ? 'bg-amber-50/50' : ''}>
						<Table.Cell class="font-mono text-xs">{item.lot_number}</Table.Cell>
						<Table.Cell class="font-mono text-xs">{item.product_code}</Table.Cell>
						<Table.Cell>
							<div class="flex items-center gap-2">
								<span>{item.quantity}</span>
								{#if isBelowStandard}
									<span
										class="inline-flex items-center rounded-md bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800"
										title="Below standard packing ({standardPacking})"
									>
										SUB-STD
									</span>
								{/if}
							</div>
						</Table.Cell>
							<Table.Cell class="text-muted-foreground">{item.confirmed_at ?? '—'}</Table.Cell>
						</Table.Row>
					{:else}
						<Table.Row>
							<Table.Cell colspan={4} class="h-24 text-center">
								<div class="flex flex-col items-center gap-2 text-muted-foreground">
									<Warehouse class="h-8 w-8 opacity-40" />
									<p>PC Store is empty.</p>
								</div>
							</Table.Cell>
						</Table.Row>
					{/each}
				</Table.Body>
			</Table.Root>
		</Card.Content>
	</Card.Root>
</div>
