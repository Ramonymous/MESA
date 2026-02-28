<script lang="ts">
	import { enhance } from '$app/forms';
	import PageHeader from '$lib/components/page-header.svelte';
	import type { PageData, ActionData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	const lot = $derived(data.lot);
</script>

<PageHeader breadcrumbs={[
	{ label: 'Delivery' },
	{ label: 'Split Labels', href: '/delivery/split' },
	{ label: lot.lot_number }
]} />

<div class="flex flex-1 flex-col gap-6 p-4 max-w-lg">
	<div class="rounded-lg border p-4">
		<h2 class="font-semibold mb-3">Split Preview</h2>
		<dl class="grid grid-cols-2 gap-3 text-sm">
			<div><dt class="text-muted-foreground">Original Lot</dt><dd class="font-mono">{lot.lot_number}</dd></div>
			<div><dt class="text-muted-foreground">Product</dt><dd class="font-mono">{lot.product_code}</dd></div>
			<div><dt class="text-muted-foreground">Total Qty</dt><dd>{lot.quantity}</dd></div>
			<div><dt class="text-muted-foreground">Standard Packing</dt><dd>{data.standardPacking}</dd></div>
			<div><dt class="text-muted-foreground">Result</dt><dd>{data.splits.length} lots</dd></div>
		</dl>
	</div>

	{#if form?.error}
		<div class="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{form.error}</div>
	{/if}

	<div class="rounded-lg border">
		<table class="w-full text-sm">
			<thead>
				<tr class="border-b bg-muted/50">
					<th class="px-4 py-3 text-left font-medium">#</th>
					<th class="px-4 py-3 text-left font-medium">Lot Number</th>
					<th class="px-4 py-3 text-left font-medium">Quantity</th>
				</tr>
			</thead>
			<tbody>
				{#each data.splits as s}
					<tr class="border-b last:border-0">
						<td class="px-4 py-3 text-muted-foreground">{s.n}</td>
						<td class="px-4 py-3 font-mono text-xs">{s.lot_number}</td>
						<td class="px-4 py-3">{s.quantity}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>

	<form method="POST" action="?/split" use:enhance class="flex gap-2 justify-end">
		<a href="/delivery/split" class="rounded-md border px-4 py-2 text-sm hover:bg-muted">Cancel</a>
		<button type="submit" class="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
			Confirm Split
		</button>
	</form>
</div>
