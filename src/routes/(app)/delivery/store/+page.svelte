<script lang="ts">
	import { enhance } from '$app/forms';
	import PageHeader from '$lib/components/page-header.svelte';
	import StatusBadge from '$lib/components/status-badge.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const pending = $derived(data.store.filter(i => i.status === 'PENDING'));
	const active = $derived(data.store.filter(i => i.status === 'ACTIVE'));
</script>

<PageHeader breadcrumbs={[{ label: 'Delivery' }, { label: 'PC Store' }]} />

<div class="flex flex-1 flex-col gap-6 p-4">
	{#if pending.length > 0}
		<div>
			<h2 class="font-semibold mb-2 text-amber-700">Pending Receipt ({pending.length})</h2>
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
										<button type="submit" class="text-xs text-green-600 hover:underline">Confirm</button>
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
		<h2 class="font-semibold mb-2">PC Store Stock ({active.length})</h2>
		<div class="rounded-lg border overflow-x-auto">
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
						<tr><td colspan="4" class="px-4 py-8 text-center text-muted-foreground">PC Store is empty.</td></tr>
					{/each}
				</tbody>
			</table>
		</div>
	</div>
</div>
