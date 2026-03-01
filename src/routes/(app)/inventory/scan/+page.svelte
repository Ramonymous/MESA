<script lang="ts">
	import { enhance } from '$app/forms';
	import PageHeader from '$lib/components/page-header.svelte';
	import StatusBadge from '$lib/components/status-badge.svelte';
	import type { PageData, ActionData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	let lotInput = $state('');
</script>

<PageHeader breadcrumbs={[{ label: 'Inventory' }, { label: 'Scan Receipt' }]} />

<div class=" gap-flex flex-16 flex-col p-4">
	<!-- Scan form -->
	<div class="max-w-lg rounded-lg border p-4">
		<h2 class="mb-3 font-semibold">Scan Lot</h2>
		<p class="mb-3 text-sm text-muted-foreground">
			SINGLE_PARTS → Line Store | FINISH_GOODS → PC Store
		</p>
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
			<!-- svelte-ignore a11y_autofocus -->
			<input
				name="lot_number"
				type="text"
				required
				bind:value={lotInput}
				class="flex-1 rounded-md border bg-background px-3 py-2 font-mono text-sm outline-none focus:ring-2 focus:ring-ring"
				placeholder="Scan or enter lot number..."
				autofocus
			/>
			<button
				type="submit"
				class="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
			>
				Scan
			</button>
		</form>
	</div>

	<!-- Pending list -->
	<div>
		<h2 class="mb-2 font-semibold">Pending Confirmation</h2>
		<div class="overflow-x-auto rounded-lg border">
			<table class="w-full text-sm">
				<thead>
					<tr class="border-b bg-muted/50">
						<th class="px-4 py-3 text-left font-medium">Lot Number</th>
						<th class="px-4 py-3 text-left font-medium">Product</th>
						<th class="px-4 py-3 text-left font-medium">Store</th>
						<th class="px-4 py-3 text-left font-medium">Qty</th>
						<th class="px-4 py-3 text-left font-medium">Scanned</th>
						<th class="px-4 py-3 text-right font-medium">Action</th>
					</tr>
				</thead>
				<tbody>
					{#each data.pending as item}
						<tr class="border-b last:border-0 hover:bg-muted/30">
							<td class="px-4 py-3 font-mono text-xs">{item.lot_number}</td>
							<td class="px-4 py-3 font-mono text-xs">{item.product_code}</td>
							<td class="px-4 py-3"><StatusBadge status={item.store} /></td>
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
					{:else}
						<tr
							><td colspan="6" class="px-4 py-8 text-center text-muted-foreground"
								>No pending items.</td
							></tr
						>
					{/each}
				</tbody>
			</table>
		</div>
	</div>
</div>
