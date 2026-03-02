<script lang="ts">
	import { enhance } from '$app/forms';
	import PageHeader from '$lib/components/page-header.svelte';
	import StatusBadge from '$lib/components/status-badge.svelte';
	import * as Card from '$lib/components/ui/card';
	import * as Table from '$lib/components/ui/table';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import { Combobox } from '$lib/components/ui/combobox';
	import ScannerInput from '$lib/components/scanner-input.svelte';
	import { PackageOpen, ClipboardCheck, CheckCircle, Trash2, ScanBarcode } from '@lucide/svelte';
	import { toast } from 'svelte-sonner';
	import type { PageData, ActionData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	const wo = $derived(data.wo);
	const hasDraft = $derived(data.issues.some((i) => i.status === 'DRAFT'));

	const lotOptions = $derived(
		data.lineStoreLots.map((lot: any) => ({
			value: String(lot.product_lot_id),
			label: `${lot.lot_number} (${lot.product_code}) — ${lot.quantity}`
		}))
	);

	let selectedLotId = $state('');
	let scanning = $state(false);
</script>

<svelte:head>
	<title>Issue : {wo.wo_number} - MESA</title>
</svelte:head>

<PageHeader
	breadcrumbs={[
		{ label: 'Inventory' },
		{ label: 'Issue to WO', href: '/inventory/issues' },
		{ label: wo.wo_number }
	]}
/>

<div class="flex flex-1 flex-col gap-6 p-4">
	<!-- WO Info -->
	<Card.Root>
		<Card.Header>
			<div class="flex items-center justify-between">
				<div>
					<Card.Title class="font-mono text-xl">{wo.wo_number}</Card.Title>
					<Card.Description>
						WELDING · {wo.product_code ?? '—'} · Qty: {wo.quantity}
					</Card.Description>
				</div>
				<StatusBadge status={wo.status} />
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

	<div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
		<!-- LINE Store Lots -->
		<Card.Root>
			<Card.Header>
				<div class="flex items-center justify-between">
					<Card.Title class="flex items-center gap-2">
						<PackageOpen class="h-4 w-4" />
						LINE Store (ACTIVE)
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
					action="?/addIssue"
					use:enhance={() => {
						return async ({ result, update }) => {
							if (result.type === 'success') {
								toast.success('Lot added to issue');
							}
							await update();
						};
					}}
					class="space-y-3"
				>
					{#if scanning}
						<ScannerInput
							lots={data.lineStoreLots.map((l) => ({ id: l.product_lot_id, lot_number: l.lot_number }))}
							onMatch={(id) => (selectedLotId = id)}
							onClose={() => (scanning = false)}
						/>
						<input type="hidden" name="product_lot_id" value={selectedLotId} />
					{:else}
						<div class="space-y-1.5">
							<Label>Lot</Label>
							<Combobox
								options={lotOptions}
								bind:value={selectedLotId}
								name="product_lot_id"
								placeholder="Select lot..."
								searchPlaceholder="Search lots..."
							/>
						</div>
					{/if}
					<div class="space-y-1.5">
						<Label for="qty-input">Qty</Label>
						<Input id="qty-input" name="quantity" type="number" min="1" required value="1" />
					</div>
					<Button type="submit" class="w-full">Add to Issue</Button>
				</form>
			</Card.Content>
		</Card.Root>

		<!-- Draft Issues -->
		<Card.Root>
			<Card.Header>
				<div class="flex items-center justify-between">
					<Card.Title class="flex items-center gap-2">
						<ClipboardCheck class="h-4 w-4" />
						Draft Issues
					</Card.Title>
					{#if hasDraft}
						<form
							method="POST"
							action="?/confirmIssue"
							use:enhance={() => {
								return async ({ result, update }) => {
									if (result.type === 'success') {
										toast.success('Issues confirmed successfully');
									}
									await update();
								};
							}}
						>
							<Button type="submit" class="bg-green-600 hover:bg-green-700">
								<CheckCircle class="mr-1.5 h-4 w-4" />
								Confirm All
							</Button>
						</form>
					{/if}
				</div>
			</Card.Header>
			<Card.Content class="p-0">
				<Table.Root>
					<Table.Header>
						<Table.Row>
							<Table.Head>Lot</Table.Head>
							<Table.Head>Qty</Table.Head>
							<Table.Head>Status</Table.Head>
							<Table.Head class="text-right"></Table.Head>
						</Table.Row>
					</Table.Header>
					<Table.Body>
						{#each data.issues as issue}
							<Table.Row>
								<Table.Cell class="font-mono text-xs">{issue.lot_number}</Table.Cell>
								<Table.Cell>{issue.quantity}</Table.Cell>
								<Table.Cell><StatusBadge status={issue.status} /></Table.Cell>
								<Table.Cell class="text-right">
									{#if issue.status === 'DRAFT'}
										<form
											method="POST"
											action="?/removeIssue"
											use:enhance={() => {
												return async ({ result, update }) => {
													if (result.type === 'success') {
														toast.success('Issue removed');
													}
													await update();
												};
											}}
											class="inline"
										>
											<input type="hidden" name="id" value={issue.id} />
											<Button variant="ghost" size="sm" type="submit">
												<Trash2 class="h-3.5 w-3.5 text-destructive" />
											</Button>
										</form>
									{/if}
								</Table.Cell>
							</Table.Row>
						{:else}
							<Table.Row>
								<Table.Cell colspan={4} class="h-24 text-center">
									<div class="flex flex-col items-center gap-2 text-muted-foreground">
										<ClipboardCheck class="h-8 w-8 opacity-40" />
										<p>No issues added.</p>
									</div>
								</Table.Cell>
							</Table.Row>
						{/each}
					</Table.Body>
				</Table.Root>
			</Card.Content>
		</Card.Root>
	</div>
</div>
