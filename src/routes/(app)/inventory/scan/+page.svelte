<script lang="ts">
	import { enhance } from '$app/forms';
	import PageHeader from '$lib/components/page-header.svelte';
	import StatusBadge from '$lib/components/status-badge.svelte';
	import ScannerLot from '$lib/components/scanner-lot.svelte';
	import * as Card from '$lib/components/ui/card';
	import * as Table from '$lib/components/ui/table';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import { ScanBarcode, CheckCircle, Clock, PackageOpen, ArrowRight } from '@lucide/svelte';
	import { toast } from 'svelte-sonner';
	import type { PageData, ActionData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	let lotInput = $state('');
	let scanning = $state(false);

	const pendingLineStore = $derived(data.pending.filter((p) => p.store === 'LINE_STORE'));
	const pendingPcStore = $derived(data.pending.filter((p) => p.store === 'PC_STORE'));

	$effect(() => {
		if (form?.success) {
			toast.success(`Lot scanned → ${form.store}`);
			lotInput = '';
		}
	});
</script>

<svelte:head>
	<title>Scan Inventory - MESA</title>
</svelte:head>

<PageHeader breadcrumbs={[{ label: 'Inventory' }, { label: 'Scan Receipt' }]} />

<div class="flex flex-1 flex-col gap-6 p-4 md:p-6">
	<!-- Stats -->
	<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
		<Card.Root>
			<Card.Content class="flex items-center gap-4 p-6">
				<div class="rounded-lg bg-amber-50 p-3 dark:bg-amber-950">
					<Clock class="h-5 w-5 text-amber-600" />
				</div>
				<div>
					<p class="text-2xl font-bold tracking-tight">{data.pending.length}</p>
					<p class="text-sm text-muted-foreground">Pending</p>
				</div>
			</Card.Content>
		</Card.Root>
		<Card.Root>
			<Card.Content class="flex items-center gap-4 p-6">
				<div class="rounded-lg bg-blue-50 p-3 dark:bg-blue-950">
					<PackageOpen class="h-5 w-5 text-blue-600" />
				</div>
				<div>
					<p class="text-2xl font-bold tracking-tight">{pendingLineStore.length}</p>
					<p class="text-sm text-muted-foreground">LINE Store</p>
				</div>
			</Card.Content>
		</Card.Root>
		<Card.Root>
			<Card.Content class="flex items-center gap-4 p-6">
				<div class="rounded-lg bg-green-50 p-3 dark:bg-green-950">
					<PackageOpen class="h-5 w-5 text-green-600" />
				</div>
				<div>
					<p class="text-2xl font-bold tracking-tight">{pendingPcStore.length}</p>
					<p class="text-sm text-muted-foreground">PC Store</p>
				</div>
			</Card.Content>
		</Card.Root>
	</div>

	<!-- Scan form -->
	<Card.Root>
		<Card.Header>
			<div class="flex items-center justify-between">
				<div class="space-y-1">
					<Card.Title class="flex items-center gap-2 text-base">
						<ScanBarcode class="h-4 w-4" />
						Scan Lot
					</Card.Title>
					<Card.Description>
						<span class="inline-flex items-center gap-1">
							SINGLE_PARTS <ArrowRight class="h-3 w-3" /> LINE Store
						</span>
						<span class="mx-2 text-muted-foreground">|</span>
						<span class="inline-flex items-center gap-1">
							FINISH_GOODS <ArrowRight class="h-3 w-3" /> PC Store
						</span>
					</Card.Description>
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
					Lot scanned successfully → <strong>{form.store}</strong>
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
						name="lot_number"
						type="text"
						required
						bind:value={lotInput}
						class="font-mono"
						placeholder="Scan or enter lot number..."
						autofocus
					/>
				</div>
				<Button type="submit">Scan</Button>
			</form>
		</Card.Content>
	</Card.Root>

	<!-- Pending list -->
	{#if data.pending.length > 0}
		<Card.Root>
			<Card.Header>
				<Card.Title class="flex items-center gap-2">
					<Clock class="h-4 w-4 text-amber-600" />
					Pending Confirmation ({data.pending.length})
				</Card.Title>
			</Card.Header>
			<Card.Content class="p-0">
				<Table.Root>
					<Table.Header>
						<Table.Row>
							<Table.Head>Lot Number</Table.Head>
							<Table.Head>Product</Table.Head>
							<Table.Head>Store</Table.Head>
							<Table.Head class="text-right">Qty</Table.Head>
							<Table.Head>Scanned</Table.Head>
							<Table.Head class="text-right">Action</Table.Head>
						</Table.Row>
					</Table.Header>
					<Table.Body>
						{#each data.pending as item}
							<Table.Row>
								<Table.Cell class="font-mono text-xs">{item.lot_number}</Table.Cell>
								<Table.Cell class="font-mono text-xs">{item.product_code}</Table.Cell>
								<Table.Cell><StatusBadge status={item.store} /></Table.Cell>
								<Table.Cell class="text-right font-medium">{item.quantity}</Table.Cell>
								<Table.Cell class="text-xs text-muted-foreground">{item.scanned_at}</Table.Cell>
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
	{:else}
		<Card.Root>
			<Card.Content class="py-12">
				<div class="flex flex-col items-center justify-center gap-3 text-center">
					<div class="rounded-full bg-muted p-4">
						<ScanBarcode class="h-8 w-8 text-muted-foreground" />
					</div>
					<div class="space-y-1">
						<p class="text-sm font-medium text-muted-foreground">No pending items</p>
						<p class="text-xs text-muted-foreground/80">Scan a lot to get started</p>
					</div>
				</div>
			</Card.Content>
		</Card.Root>
	{/if}
</div>
