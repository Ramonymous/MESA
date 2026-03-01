<script lang="ts">
	import { enhance } from '$app/forms';
	import PageHeader from '$lib/components/page-header.svelte';
	import * as Card from '$lib/components/ui/card';
	import * as Table from '$lib/components/ui/table';
	import * as AlertDialog from '$lib/components/ui/alert-dialog';
	import { Button } from '$lib/components/ui/button';
	import { GitMerge, Printer, ArrowRight } from '@lucide/svelte';
	import { toast } from 'svelte-sonner';
	import { printLots } from '$lib/utils/print';
	import type { PageData, ActionData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	const p = $derived(data.product);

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
	<title>Merge : {p.code} - MESA</title>
</svelte:head>

<PageHeader
	breadcrumbs={[
		{ label: 'Delivery' },
		{ label: 'Merge Labels', href: '/delivery/merge' },
		{ label: data.product.code }
	]}
/>

<div class="flex max-w-2xl flex-1 flex-col gap-6 p-4">
	<!-- Product Info -->
	<Card.Root>
		<Card.Header>
			<Card.Title class="flex items-center gap-2">
				<GitMerge class="h-4 w-4" />
				Merge Preview
			</Card.Title>
		</Card.Header>
		<Card.Content>
			<div class="grid grid-cols-2 gap-4 text-sm">
				<div class="rounded-lg bg-muted/50 p-3">
					<p class="text-muted-foreground">Product</p>
					<p class="font-mono font-semibold">{data.product.code}</p>
				</div>
				<div class="rounded-lg bg-muted/50 p-3">
					<p class="text-muted-foreground">Standard Packing</p>
					<p class="font-semibold">{data.product.standard_packing}</p>
				</div>
				<div class="rounded-lg bg-amber-50 p-3">
					<p class="text-muted-foreground">Source Lots</p>
					<p class="font-semibold text-amber-800">{data.sourceLots.length} lots</p>
				</div>
				<div class="rounded-lg bg-green-50 p-3">
					<p class="text-muted-foreground">Merged Lots</p>
					<p class="font-semibold text-green-800">{data.mergedLots.length} lots</p>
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

	<div class="grid grid-cols-2 gap-4">
		<!-- Source Lots -->
		<Card.Root>
			<Card.Header>
				<Card.Title class="text-sm">Source Lots (Sub-Standard)</Card.Title>
			</Card.Header>
			<Card.Content class="p-0">
				<Table.Root>
					<Table.Header>
						<Table.Row>
							<Table.Head>Lot Number</Table.Head>
							<Table.Head class="text-right">Qty</Table.Head>
						</Table.Row>
					</Table.Header>
					<Table.Body>
						{#each data.sourceLots as lot}
							<Table.Row class="bg-amber-50/50">
								<Table.Cell class="font-mono text-xs">{lot.lot_number}</Table.Cell>
								<Table.Cell class="text-right">{lot.quantity}</Table.Cell>
							</Table.Row>
						{/each}
						<Table.Row class="border-t-2">
							<Table.Cell class="font-semibold">Total</Table.Cell>
							<Table.Cell class="text-right font-semibold">{data.totalQty}</Table.Cell>
						</Table.Row>
					</Table.Body>
				</Table.Root>
			</Card.Content>
		</Card.Root>

		<!-- Arrow -->
		<div class="flex items-center justify-center">
			<div class="flex flex-col items-center gap-2">
				<ArrowRight class="h-8 w-8 text-muted-foreground" />
				<p class="text-xs text-muted-foreground">Merge into</p>
			</div>
		</div>

		<!-- Merged Lots Preview -->
		<Card.Root>
			<Card.Header>
				<Card.Title class="text-sm">Result (Standard Lots)</Card.Title>
			</Card.Header>
			<Card.Content class="p-0">
				<Table.Root>
					<Table.Header>
						<Table.Row>
							<Table.Head>#</Table.Head>
							<Table.Head class="text-right">Qty</Table.Head>
							<Table.Head>Type</Table.Head>
						</Table.Row>
					</Table.Header>
					<Table.Body>
						{#each data.mergedLots as lot}
							{@const isStandard = lot.quantity === data.product.standard_packing}
							<Table.Row class={isStandard ? 'bg-green-50/50' : 'bg-amber-50/50'}>
								<Table.Cell class="text-muted-foreground">{lot.n}</Table.Cell>
								<Table.Cell class="text-right font-semibold">{lot.quantity}</Table.Cell>
								<Table.Cell class="text-xs">
									<span
										class={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${
											isStandard ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'
										}`}
									>
										{lot.label}
									</span>
								</Table.Cell>
							</Table.Row>
						{/each}
						<Table.Row class="border-t-2">
							<Table.Cell colspan={2} class="font-semibold">Total</Table.Cell>
							<Table.Cell class="font-semibold">{data.totalQty}</Table.Cell>
						</Table.Row>
					</Table.Body>
				</Table.Root>
			</Card.Content>
		</Card.Root>
	</div>

	{#if newLotIds.length > 0}
		<div
			class="flex items-center justify-between rounded-lg border border-green-300 bg-green-50 px-4 py-3 text-sm text-green-900"
		>
			<div>
				<p class="font-semibold">Merge Complete!</p>
				<p class="text-green-700">Created {newLotIds.length} new merged labels</p>
			</div>
			<Button onclick={handlePrintLots}>
				<Printer class="mr-1.5 h-4 w-4" />
				Print Labels ({newLotIds.length})
			</Button>
		</div>
	{/if}

	<div class="flex justify-end gap-3">
		<Button variant="outline" href="/delivery/merge">Cancel</Button>
		<form
			method="POST"
			action="?/merge"
			use:enhance={() => {
				return async ({ result, update }) => {
					if (result.type === 'success' && result.data?.newLots) {
						const lots = result.data.newLots as Array<{ id: number }>;
						newLotIds = lots.map((l) => l.id);
						toast.success(`Merged into ${newLotIds.length} lots`);
					}
					await update();
				};
			}}
		>
			<Button type="submit" disabled={newLotIds.length > 0}>
				<GitMerge class="mr-1.5 h-4 w-4" />
				Confirm Merge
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
