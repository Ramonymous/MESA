<script lang="ts">
	import { enhance } from '$app/forms';
	import PageHeader from '$lib/components/page-header.svelte';
	import StatusBadge from '$lib/components/status-badge.svelte';
	import * as Card from '$lib/components/ui/card';
	import * as Table from '$lib/components/ui/table';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { ScanBarcode, CheckCircle, Clock } from '@lucide/svelte';
	import { toast } from 'svelte-sonner';
	import type { PageData, ActionData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	let lotInput = $state('');

	$effect(() => {
		if (form?.success) {
			toast.success(`Lot scanned → ${form.store}`);
		}
	});
</script>

<svelte:head>
	<title>Scan Inventory - MESA</title>
</svelte:head>

<PageHeader breadcrumbs={[{ label: 'Inventory' }, { label: 'Scan Receipt' }]} />

<div class="flex flex-1 flex-col gap-6 p-4">
	<!-- Scan form -->
	<Card.Root class="max-w-lg">
		<Card.Header>
			<Card.Title class="flex items-center gap-2">
				<ScanBarcode class="h-5 w-5" />
				Scan Lot
			</Card.Title>
			<Card.Description>SINGLE_PARTS → Line Store | FINISH_GOODS → PC Store</Card.Description>
		</Card.Header>
		<Card.Content>
			{#if form?.error}
				<div class="mb-3 rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
					{form.error}
				</div>
			{/if}
			{#if form?.success}
				<div class="mb-3 rounded-md bg-green-50 px-3 py-2 text-sm text-green-700">
					Lot scanned successfully → <strong>{form.store}</strong>
				</div>
			{/if}
			<form method="POST" action="?/scan" use:enhance class="flex gap-2">
				<Input
					name="lot_number"
					type="text"
					required
					bind:value={lotInput}
					class="flex-1 font-mono"
					placeholder="Scan or enter lot number..."
					autofocus
				/>
				<Button type="submit">Scan</Button>
			</form>
		</Card.Content>
	</Card.Root>

	<!-- Pending list -->
	<Card.Root>
		<Card.Header>
			<Card.Title class="flex items-center gap-2">
				<Clock class="h-4 w-4" />
				Pending Confirmation
			</Card.Title>
		</Card.Header>
		<Card.Content class="p-0">
			<Table.Root>
				<Table.Header>
					<Table.Row>
						<Table.Head>Lot Number</Table.Head>
						<Table.Head>Product</Table.Head>
						<Table.Head>Store</Table.Head>
						<Table.Head>Qty</Table.Head>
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
					{:else}
						<Table.Row>
							<Table.Cell colspan={6} class="h-24 text-center">
								<div class="flex flex-col items-center gap-2 text-muted-foreground">
									<ScanBarcode class="h-8 w-8 opacity-40" />
									<p>No pending items.</p>
								</div>
							</Table.Cell>
						</Table.Row>
					{/each}
				</Table.Body>
			</Table.Root>
		</Card.Content>
	</Card.Root>
</div>
