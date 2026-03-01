<script lang="ts">
	import { enhance } from '$app/forms';
	import PageHeader from '$lib/components/page-header.svelte';
	import * as Card from '$lib/components/ui/card';
	import * as Table from '$lib/components/ui/table';
	import * as AlertDialog from '$lib/components/ui/alert-dialog';
	import { Button } from '$lib/components/ui/button';
	import { Scissors, Printer } from '@lucide/svelte';
	import { toast } from 'svelte-sonner';
	import { printLots } from '$lib/utils/print';
	import type { PageData, ActionData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	const lot = $derived(data.lot);
	const hasSubStandard = $derived(data.splits.some((s) => s.quantity < data.standardPacking));

	let newLotIds = $state<number[]>([]);
	let printError = $state<string | null>(null);

	async function handlePrintLots() {
		const result = await printLots(newLotIds);
		if (!result.success) {
			printError = result.error ?? 'Failed to print';
		} else {
			toast.success(`Printed ${newLotIds.length} labels`);
		}
	}
</script>

<svelte:head>
	<title>Split : {lot.lot_number} - MESA</title>
</svelte:head>

<PageHeader
	breadcrumbs={[
		{ label: 'Delivery' },
		{ label: 'Split Labels', href: '/delivery/split' },
		{ label: lot.lot_number }
	]}
/>

<div class="flex max-w-lg flex-1 flex-col gap-6 p-4">
	<!-- Split Preview Info -->
	<Card.Root>
		<Card.Header>
			<Card.Title class="flex items-center gap-2">
				<Scissors class="h-4 w-4" />
				Split Preview
			</Card.Title>
		</Card.Header>
		<Card.Content>
			<div class="grid grid-cols-2 gap-4 text-sm">
				<div class="rounded-lg bg-muted/50 p-3">
					<p class="text-muted-foreground">Original Lot</p>
					<p class="font-mono font-semibold">{lot.lot_number}</p>
				</div>
				<div class="rounded-lg bg-muted/50 p-3">
					<p class="text-muted-foreground">Product</p>
					<p class="font-mono font-semibold">{lot.product_code}</p>
				</div>
				<div class="rounded-lg bg-muted/50 p-3">
					<p class="text-muted-foreground">Total Qty</p>
					<p class="font-semibold">{lot.quantity}</p>
				</div>
				<div class="rounded-lg bg-muted/50 p-3">
					<p class="text-muted-foreground">Standard Packing</p>
					<p class="font-semibold">{data.standardPacking}</p>
				</div>
				<div class="col-span-2 rounded-lg bg-blue-50 p-3">
					<p class="text-muted-foreground">Result</p>
					<p class="font-semibold text-blue-700">{data.splits.length} lots</p>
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

	<!-- Splits Table -->
	<Card.Root>
		<Card.Content class="p-0">
			<Table.Root>
				<Table.Header>
					<Table.Row>
						<Table.Head>#</Table.Head>
						<Table.Head>Lot Number</Table.Head>
						<Table.Head>Quantity</Table.Head>
					</Table.Row>
				</Table.Header>
				<Table.Body>
					{#each data.splits as s}
						{@const isBelowStandard = s.quantity < data.standardPacking}
						<Table.Row class={isBelowStandard ? 'bg-amber-50/50' : ''}>
							<Table.Cell class="text-muted-foreground">{s.n}</Table.Cell>
							<Table.Cell class="font-mono text-xs">{s.lot_number}</Table.Cell>
							<Table.Cell>
								<div class="flex items-center gap-2">
									<span>{s.quantity}</span>
									{#if isBelowStandard}
										<span
											class="inline-flex items-center rounded-md bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800"
										>
											SUB-STANDARD
										</span>
									{/if}
								</div>
							</Table.Cell>
						</Table.Row>
					{/each}
				</Table.Body>
			</Table.Root>
		</Card.Content>
	</Card.Root>

	{#if newLotIds.length > 0}
		<div
			class="flex items-center justify-between rounded-lg border border-green-300 bg-green-50 px-4 py-3 text-sm text-green-900"
		>
			<div>
				<p class="font-semibold">Split Complete!</p>
				<p class="text-green-700">Created {newLotIds.length} new labels</p>
			</div>
			<Button onclick={handlePrintLots}>
				<Printer class="mr-1.5 h-4 w-4" />
				Print Labels ({newLotIds.length})
			</Button>
		</div>
	{/if}

	{#if hasSubStandard && newLotIds.length === 0}
		<div class="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3">
			<p class="text-sm font-medium text-amber-900">⚠️ Sub-Standard Lots</p>
			<p class="mt-1 text-xs text-amber-700">
				Some lots will be below standard packing. They'll be flagged in PC_STORE for tracking.
			</p>
		</div>
	{/if}

	<div class="flex justify-end gap-3">
		<Button variant="outline" href="/delivery/split">Cancel</Button>
		<form
			method="POST"
			action="?/split"
			use:enhance={() => {
				return async ({ result, update }) => {
					if (result.type === 'success' && result.data?.newLots) {
						const lots = result.data.newLots as Array<{ id: number }>;
						newLotIds = lots.map((l) => l.id);
						toast.success(`Split into ${data.splits.length} lots`);
					}
					await update();
				};
			}}
		>
			<Button type="submit" disabled={newLotIds.length > 0}>
				<Scissors class="mr-1.5 h-4 w-4" />
				Confirm Split
			</Button>
		</form>
	</div>
</div>

<AlertDialog.Root open={!!printError} onOpenChange={() => (printError = null)}>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>Print Error</AlertDialog.Title>
			<AlertDialog.Description>{printError}</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel>Close</AlertDialog.Cancel>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
