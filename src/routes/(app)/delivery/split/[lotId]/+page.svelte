<script lang="ts">
	import { enhance } from '$app/forms';
	import PageHeader from '$lib/components/page-header.svelte';
	import * as Card from '$lib/components/ui/card';
	import * as Table from '$lib/components/ui/table';
	import { Button } from '$lib/components/ui/button';
	import { Scissors } from '@lucide/svelte';
	import { toast } from 'svelte-sonner';
	import type { PageData, ActionData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	const lot = $derived(data.lot);
</script>

<PageHeader
	breadcrumbs={[
		{ label: 'Delivery' },
		{ label: 'Split Labels', href: '/delivery/split' },
		{ label: lot.lot_number }
	]}
/>

<div class="flex flex-1 flex-col gap-6 p-4 max-w-lg">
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
						<Table.Row>
							<Table.Cell class="text-muted-foreground">{s.n}</Table.Cell>
							<Table.Cell class="font-mono text-xs">{s.lot_number}</Table.Cell>
							<Table.Cell>{s.quantity}</Table.Cell>
						</Table.Row>
					{/each}
				</Table.Body>
			</Table.Root>
		</Card.Content>
	</Card.Root>

	<div class="flex justify-end gap-3">
		<Button variant="outline" href="/delivery/split">Cancel</Button>
		<form
			method="POST"
			action="?/split"
			use:enhance={() => {
				return async ({ result, update }) => {
					if (result.type === 'success') {
						toast.success(`Split into ${data.splits.length} lots`);
					}
					await update();
				};
			}}
		>
			<Button type="submit">
				<Scissors class="mr-1.5 h-4 w-4" />
				Confirm Split
			</Button>
		</form>
	</div>
</div>
