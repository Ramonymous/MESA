<script lang="ts">
	import { enhance } from '$app/forms';
	import PageHeader from '$lib/components/page-header.svelte';
	import StatusBadge from '$lib/components/status-badge.svelte';
	import * as Card from '$lib/components/ui/card';
	import * as Table from '$lib/components/ui/table';
	import * as AlertDialog from '$lib/components/ui/alert-dialog';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import { Combobox } from '$lib/components/ui/combobox';
	import ScannerInput from '$lib/components/scanner-input.svelte';
	import { Truck, Package, CheckCircle, Trash2, ScanBarcode } from '@lucide/svelte';
	import { toast } from 'svelte-sonner';
	import type { PageData, ActionData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	const s = $derived(data.shipment);
	const canEdit = $derived(s.status === 'DRAFT');
	let showShipConfirm = $state(false);

	const lotOptions = $derived(
		data.availableLots.map((lot: any) => ({
			value: String(lot.id),
			label: `${lot.lot_number} (${lot.product_code}) — ${lot.quantity}`
		}))
	);

	let selectedLotId = $state('');
	let scanning = $state(false);
</script>

<svelte:head>
	<title>Shipment : {s.shipment_number} - MESA</title>
</svelte:head>

<PageHeader
	breadcrumbs={[
		{ label: 'Delivery' },
		{ label: 'Shipments', href: '/delivery/shipments' },
		{ label: s.shipment_number }
	]}
/>

<div class="flex flex-1 flex-col gap-6 p-4">
	<!-- Shipment Header -->
	<Card.Root>
		<Card.Header>
			<div class="flex items-center justify-between">
				<div>
					<Card.Title class="flex items-center gap-2 font-mono text-xl">
						<Truck class="h-5 w-5" />
						{s.shipment_number}
					</Card.Title>
					<Card.Description>
						Created {s.created_at}
						{#if s.shipped_at}
							· Shipped {s.shipped_at}
						{/if}
					</Card.Description>
				</div>
				<div class="flex items-center gap-2">
					<StatusBadge status={s.status} />
					{#if s.status === 'DRAFT'}
						<form
							method="POST"
							action="?/confirmShipment"
							use:enhance={() => {
								return async ({ result, update }) => {
									if (result.type === 'success') {
										toast.success('Shipment confirmed');
									}
									await update();
								};
							}}
						>
							<Button type="submit" variant="default" class="bg-blue-600 hover:bg-blue-700">
								<CheckCircle class="mr-1.5 h-4 w-4" />
								Confirm
							</Button>
						</form>
					{/if}
					{#if s.status === 'CONFIRMED'}
						<Button
							variant="default"
							class="bg-emerald-600 hover:bg-emerald-700"
							onclick={() => (showShipConfirm = true)}
						>
							<Truck class="mr-1.5 h-4 w-4" />
							Ship
						</Button>
					{/if}
				</div>
			</div>
		</Card.Header>
	</Card.Root>

	{#if form?.error}
		<div
			class="rounded-md border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive"
		>
			{form.error}
		</div>
	{/if}

	<!-- Add item form -->
	{#if canEdit}
		<Card.Root>
			<Card.Header>
				<div class="flex items-center justify-between">
					<Card.Title class="flex items-center gap-2">
						<Package class="h-4 w-4" />
						Add Items
					</Card.Title>
					<Button variant="outline" size="sm" onclick={() => (scanning = !scanning)}>
						<ScanBarcode class="mr-1.5 h-4 w-4" />
						{scanning ? 'Hide' : 'Scan'}
					</Button>
				</div>
			</Card.Header>
			<Card.Content>
				<form
					method="POST"
					action="?/addItem"
					use:enhance={() => {
						return async ({ result, update }) => {
							if (result.type === 'success') {
								toast.success('Item added to shipment');
							}
							await update();
						};
					}}
					class="flex items-end gap-3"
				>
					{#if scanning}
						<div class="flex-1">
							<ScannerInput
								lots={data.availableLots}
								onMatch={(id) => (selectedLotId = id)}
								onClose={() => (scanning = false)}
							/>
							<input type="hidden" name="product_lot_id" value={selectedLotId} />
						</div>
					{:else}
						<div class="flex-1 space-y-1.5">
							<Label>Lot (PC_STORE Active)</Label>
							<Combobox
								options={lotOptions}
								bind:value={selectedLotId}
								name="product_lot_id"
								placeholder="Select lot..."
								searchPlaceholder="Search lots..."
							/>
						</div>
					{/if}
					<div class="w-24 space-y-1.5">
						<Label for="qty-input">Qty</Label>
						<Input id="qty-input" name="quantity" type="number" min="1" required value="1" />
					</div>
					<Button type="submit">Add</Button>
				</form>
			</Card.Content>
		</Card.Root>
	{/if}

	<!-- Items table -->
	<Card.Root>
		<Card.Header>
			<Card.Title>Items ({data.items.length})</Card.Title>
		</Card.Header>
		<Card.Content class="p-0">
			<Table.Root>
				<Table.Header>
					<Table.Row>
						<Table.Head>Lot Number</Table.Head>
						<Table.Head>Product</Table.Head>
						<Table.Head>Quantity</Table.Head>
						{#if canEdit}
							<Table.Head class="text-right"></Table.Head>
						{/if}
					</Table.Row>
				</Table.Header>
				<Table.Body>
					{#each data.items as item}
						<Table.Row>
							<Table.Cell class="font-mono text-xs">{item.lot_number}</Table.Cell>
							<Table.Cell class="font-mono text-xs">{item.product_code}</Table.Cell>
							<Table.Cell>{item.quantity}</Table.Cell>
							{#if canEdit}
								<Table.Cell class="text-right">
									<form
										method="POST"
										action="?/removeItem"
										use:enhance={() => {
											return async ({ result, update }) => {
												if (result.type === 'success') {
													toast.success('Item removed');
												}
												await update();
											};
										}}
										class="inline"
									>
										<input type="hidden" name="id" value={item.id} />
										<Button variant="ghost" size="sm" type="submit">
											<Trash2 class="h-3.5 w-3.5 text-destructive" />
										</Button>
									</form>
								</Table.Cell>
							{/if}
						</Table.Row>
					{:else}
						<Table.Row>
							<Table.Cell colspan={canEdit ? 4 : 3} class="h-24 text-center">
								<div class="flex flex-col items-center gap-2 text-muted-foreground">
									<Package class="h-8 w-8 opacity-40" />
									<p>No items yet.</p>
								</div>
							</Table.Cell>
						</Table.Row>
					{/each}
				</Table.Body>
			</Table.Root>
		</Card.Content>
	</Card.Root>
</div>

<AlertDialog.Root open={showShipConfirm} onOpenChange={(open) => (showShipConfirm = open)}>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>Mark as Shipped</AlertDialog.Title>
			<AlertDialog.Description>
				Are you sure you want to mark this shipment as shipped? This action cannot be undone.
			</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel>Cancel</AlertDialog.Cancel>
			<form
				method="POST"
				action="?/shipShipment"
				use:enhance={() => {
					return async ({ result, update }) => {
						showShipConfirm = false;
						if (result.type === 'success') {
							toast.success('Shipment dispatched');
						}
						await update();
					};
				}}
			>
				<AlertDialog.Action type="submit">Yes, Ship</AlertDialog.Action>
			</form>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
