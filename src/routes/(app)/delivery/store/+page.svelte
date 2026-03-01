<script lang="ts">
	import { enhance } from '$app/forms';
	import PageHeader from '$lib/components/page-header.svelte';
	import StatusBadge from '$lib/components/status-badge.svelte';
	import { Input } from '$lib/components/ui/input';
	import { Button } from '$lib/components/ui/button';
	import type { PageData } from './$types';

	let { data, form }: { data: PageData; form: any } = $props();

	const pending = $derived(data.store.filter((i) => i.status === 'PENDING'));
	const active = $derived(data.store.filter((i) => i.status === 'ACTIVE'));
</script>

<PageHeader breadcrumbs={[{ label: 'Delivery' }, { label: 'PC Store' }]} />

<div class="flex flex-1 flex-col gap-6 p-4">
	<!-- Scan Form -->
	<div class="rounded-lg border p-4">
		<h3 class="mb-3 font-semibold">Scan to PC Store</h3>
		<p class="mb-3 text-sm text-muted-foreground">Only FINISH_GOODS can be received to PC Store</p>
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
		{#if form?.success}
			<p class="mt-2 text-sm text-green-600">Lot scanned successfully!</p>
		{/if}
	</div>

	{#if pending.length > 0}
		<div>
			<h2 class="mb-2 font-semibold text-amber-700">Pending Receipt ({pending.length})</h2>
			<div class="rounded-lg border">
				<table class="w-full text-sm">
					<thead>
						<tr class="border-b bg-muted/50">
							<th class="px-4 py-3 text-left font-medium">Lot Number</th>
							<th class="px-4 py-3 text-left font-medium">Product</th>
							<th class="px-4 py-3 text-left font-medium">Qty</th>
							<th class="px-4 py-3 text-left font-medium">Scanned</th>
							<th class="px-4 py-3 text-right font-medium">Action</th>
						</tr>
					</thead>
					<tbody>
						{#each pending as item}
							<tr class="border-b last:border-0 hover:bg-muted/30">
								<td class="px-4 py-3 font-mono text-xs">{item.lot_number}</td>
								<td class="px-4 py-3 font-mono text-xs">{item.product_code}</td>
								<td class="px-4 py-3">{item.quantity}</td>
								<td class="px-4 py-3 text-muted-foreground">{item.scanned_at}</td>
								<td class="px-4 py-3 text-right">
									<form method="POST" action="?/confirmReceipt" use:enhance class="inline">
										<input type="hidden" name="id" value={item.id} />
										<button type="submit" class="text-xs text-green-600 hover:underline"
											>Confirm</button
										>
									</form>
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</div>
	{/if}

	<div>
		<h2 class="mb-2 font-semibold">PC Store Stock ({active.length})</h2>
		<div class="overflow-x-auto rounded-lg border">
			<table class="w-full text-sm">
				<thead>
					<tr class="border-b bg-muted/50">
						<th class="px-4 py-3 text-left font-medium">Lot Number</th>
						<th class="px-4 py-3 text-left font-medium">Product</th>
						<th class="px-4 py-3 text-left font-medium">Quantity</th>
						<th class="px-4 py-3 text-left font-medium">Confirmed</th>
					</tr>
				</thead>
				<tbody>
					{#each active as item}
						<tr class="border-b last:border-0 hover:bg-muted/30">
							<td class="px-4 py-3 font-mono text-xs">{item.lot_number}</td>
							<td class="px-4 py-3 font-mono text-xs">{item.product_code}</td>
							<td class="px-4 py-3">{item.quantity}</td>
							<td class="px-4 py-3 text-muted-foreground">{item.confirmed_at ?? '—'}</td>
						</tr>
					{:else}
						<tr
							><td colspan="4" class="px-4 py-8 text-center text-muted-foreground"
								>PC Store is empty.</td
							></tr
						>
					{/each}
				</tbody>
			</table>
		</div>
	</div>
</div>
