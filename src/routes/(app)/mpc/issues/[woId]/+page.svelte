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
	import { CheckCircle, Trash2, PackageOpen, ClipboardCheck, ScanBarcode } from '@lucide/svelte';
	import { toast } from 'svelte-sonner';
	import type { PageData, ActionData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	const wo = $derived(data.wo);
	const hasDraft = $derived(data.draftIssues.some((i) => i.status === 'DRAFT'));
	const hasConfirmed = $derived(data.draftIssues.some((i) => i.status === 'CONFIRMED'));
	const canEdit = $derived(wo.status === 'DRAFT' || (wo.status === 'IN_PROGRESS' && !hasConfirmed));

	const isCOIL = (category: string | undefined) => category === 'RAW_MATERIALS_COIL';

	function getPcsDisplay(lot: {
		quantity: number;
		available_qty?: number;
		weight_per_sheet?: any;
		product_category?: string;
	}): string {
		const qty = lot.available_qty ?? lot.quantity;

		if (!isCOIL(lot.product_category)) {
			return qty.toLocaleString();
		}

		if (!lot.weight_per_sheet) return `${qty} kg`;
		const weightPerSheet = Number(lot.weight_per_sheet.weight_per_sheet) || 0;
		const qtyPerSheet = Number(lot.weight_per_sheet.qty_per_sheet) || 0;
		if (weightPerSheet > 0 && qtyPerSheet > 0) {
			const pcs = Math.floor(qty / weightPerSheet);
			return `${qty} kg (${pcs} pcs)`;
		}
		return `${qty} kg`;
	}

	let selectedLotId = $state('');
	let scanning = $state(false);
	let selectedLot = $derived(data.availableLots.find((l) => String(l.id) === selectedLotId));

	const lotOptions = $derived(
		data.availableLots.map((lot: any) => ({
			value: String(lot.id),
			label: `${lot.lot_number} · ${getPcsDisplay(lot)}`
		}))
	);
</script>

<svelte:head>
	<title>Issue : {wo.wo_number} - MESA</title>
</svelte:head>

<PageHeader
	breadcrumbs={[
		{ label: 'MPC' },
		{ label: 'Issue Material', href: '/mpc/issues' },
		{ label: wo.wo_number }
	]}
/>

<div class="flex flex-1 flex-col gap-6 p-4">
	<!-- WO Info -->
	<Card.Root>
		<Card.Header>
			<div class="flex items-start justify-between">
				<div>
					<Card.Title class="font-mono text-xl">{wo.wo_number}</Card.Title>
					<Card.Description>
						{wo.type} · {wo.product_code ?? wo.group_name ?? '—'}
					</Card.Description>
				</div>
				<StatusBadge status={wo.status} />
			</div>
		</Card.Header>
		<Card.Content>
			<div class="grid grid-cols-3 gap-4 text-sm">
				<div class="rounded-lg bg-muted/50 p-3">
					<p class="text-muted-foreground">Target Qty</p>
					<p class="font-semibold">{wo.quantity.toLocaleString()}</p>
				</div>
				<div class="rounded-lg bg-muted/50 p-3">
					<p class="text-muted-foreground">Type</p>
					<p class="font-semibold">{wo.type}</p>
				</div>
				<div class="rounded-lg bg-muted/50 p-3">
					<p class="text-muted-foreground">Output</p>
					<p class="font-mono font-semibold">{wo.product_code ?? wo.group_name ?? '—'}</p>
				</div>
			</div>
		</Card.Content>
	</Card.Root>

	{#if form?.error}
		<div
			class="rounded-md border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive"
		>
			{form.error}
		</div>
	{/if}

	<div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
		<!-- Available Lots -->
		<Card.Root>
			<Card.Header>
				<div class="flex items-center justify-between">
					<div>
						<Card.Title class="flex items-center gap-2">
							<PackageOpen class="h-4 w-4" />
							Available Lots
						</Card.Title>
						<Card.Description>
							{canEdit ? 'Select lots to issue' : 'View available lots'}
						</Card.Description>
					</div>
					{#if canEdit}
						<Button variant="outline" size="sm" onclick={() => (scanning = !scanning)}>
							<ScanBarcode class="mr-1.5 h-4 w-4" />
							{scanning ? 'Hide' : 'Scan'}
						</Button>
					{/if}
				</div>
			</Card.Header>
			<Card.Content>
				{#if data.requiredProductIds.length > 0}
					<div
						class="mb-3 rounded-md border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-700"
					>
						Only showing lots matching BOM requirements
					</div>
				{/if}
				{#if canEdit}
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
								lots={data.availableLots}
								onMatch={(id) => (selectedLotId = id)}
								onClose={() => (scanning = false)}
							/>
							<input type="hidden" name="product_lot_id" value={selectedLotId} />
						{:else}
							<div class="space-y-1.5">
								<Label>Select Lot</Label>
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
							<Label for="qty-input"
								>Quantity</Label
							>
							<Input
								id="qty-input"
								name="quantity"
								type="number"
								min={1}
								max={selectedLot?.available_qty ?? selectedLot?.quantity ?? undefined}
								required
								value="1"
							/>
						</div>
						<Button type="submit" class="w-full">Add to Issue</Button>
					</form>
				{:else}
					<div class="rounded-md bg-muted/50 p-4 text-center text-sm text-muted-foreground">
						Issues have been confirmed. View only.
					</div>
				{/if}
				{#if data.availableLots.length === 0}
					<p class="mt-4 text-center text-sm text-muted-foreground">No available lots found.</p>
				{/if}
			</Card.Content>
		</Card.Root>

		<!-- Issued Lots -->
		<Card.Root>
			<Card.Header>
				<div class="flex items-center justify-between">
					<div>
						<Card.Title class="flex items-center gap-2">
							<ClipboardCheck class="h-4 w-4" />
							Issued Lots
						</Card.Title>
						<Card.Description>
							{canEdit ? 'Review before confirming' : 'Confirmed issues'}
						</Card.Description>
					</div>
					{#if canEdit && hasDraft}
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
							<Button type="submit" variant="default" class="bg-green-600 hover:bg-green-700">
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
							<Table.Head>Lot Number</Table.Head>
							<Table.Head>Product</Table.Head>
							<Table.Head class="text-right">Qty</Table.Head>
							<Table.Head>Status</Table.Head>
							<Table.Head class="text-right"></Table.Head>
						</Table.Row>
					</Table.Header>
					<Table.Body>
						{#each data.draftIssues as issue}
							{@const pcsDisplay = getPcsDisplay({
								quantity: issue.quantity,
								weight_per_sheet: issue.weight_per_sheet
							})}
							<Table.Row>
								<Table.Cell class="font-mono text-xs">{issue.lot_number}</Table.Cell>
								<Table.Cell>
									<div class="flex items-center gap-2">
										<span class="font-mono text-xs">{issue.product_code}</span>
										{#if isCOIL(issue.product_category)}
											<span class="rounded bg-amber-100 px-1.5 py-0.5 text-xs text-amber-700"
												>COIL</span
											>
										{/if}
									</div>
								</Table.Cell>
								<Table.Cell class="text-right font-medium">
									{isCOIL(issue.product_category) ? pcsDisplay : issue.quantity.toLocaleString()}
								</Table.Cell>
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
								<Table.Cell colspan={5} class="h-24 text-center text-muted-foreground">
									No lots issued yet.
								</Table.Cell>
							</Table.Row>
						{/each}
					</Table.Body>
				</Table.Root>
			</Card.Content>
		</Card.Root>
	</div>
</div>
