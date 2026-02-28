<script lang="ts">
	import { enhance } from '$app/forms';
	import PageHeader from '$lib/components/page-header.svelte';
	import StatusBadge from '$lib/components/status-badge.svelte';
	import type { PageData, ActionData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	const wo = $derived(data.wo);
	const hasDraft = $derived(data.issues.some(i => i.status === 'DRAFT'));
</script>

<PageHeader breadcrumbs={[
	{ label: 'Inventory' },
	{ label: 'Issue to WO', href: '/inventory/issues' },
	{ label: wo.wo_number }
]} />

<div class="flex flex-1 flex-col gap-6 p-4">
	<div class="rounded-lg border p-4">
		<div class="flex items-center gap-3">
			<h2 class="font-semibold">{wo.wo_number}</h2>
			<StatusBadge status={wo.status} />
			<span class="text-sm text-muted-foreground">WELDING · {wo.product_code ?? '—'} · Qty: {wo.quantity}</span>
		</div>
	</div>

	{#if form?.error}
		<div class="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{form.error}</div>
	{/if}

	<div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
		<!-- LINE Store Lots -->
		<div>
			<h3 class="font-semibold mb-2">LINE Store (ACTIVE)</h3>
			<form method="POST" action="?/addIssue" use:enhance class="mb-3 flex gap-2 items-end rounded-lg border p-3">
				<div class="flex-1 space-y-1">
					<label class="text-xs font-medium text-muted-foreground">Lot
					<select name="product_lot_id" required class="w-full rounded-md border bg-background px-2 py-1.5 text-sm outline-none focus:ring-2 focus:ring-ring">
						<option value="">Select lot...</option>
						{#each data.lineStoreLots as lot}
							<option value={lot.product_lot_id}>{lot.lot_number} ({lot.product_code}) — {lot.quantity}</option>
						{/each}
					</select>
					</label>
				</div>
				<div class="w-20 space-y-1">
					<label class="text-xs font-medium text-muted-foreground">Qty
					<input name="quantity" type="number" min="1" required value="1" class="w-full rounded-md border bg-background px-2 py-1.5 text-sm outline-none focus:ring-2 focus:ring-ring" />
					</label>
				</div>
				<button type="submit" class="rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90">Add</button>
			</form>
		</div>

		<!-- Draft Issues -->
		<div>
			<div class="flex items-center justify-between mb-2">
				<h3 class="font-semibold">Draft Issues</h3>
				{#if hasDraft}
					<form method="POST" action="?/confirmIssue" use:enhance>
						<button type="submit" class="rounded-md bg-green-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-green-700">
							Confirm All
						</button>
					</form>
				{/if}
			</div>
			<div class="rounded-lg border">
				<table class="w-full text-sm">
					<thead>
						<tr class="border-b bg-muted/50">
							<th class="px-3 py-2 text-left font-medium">Lot</th>
							<th class="px-3 py-2 text-left font-medium">Qty</th>
							<th class="px-3 py-2 text-left font-medium">Status</th>
							<th class="px-3 py-2 text-right font-medium"></th>
						</tr>
					</thead>
					<tbody>
						{#each data.issues as issue}
							<tr class="border-b last:border-0">
								<td class="px-3 py-2 font-mono text-xs">{issue.lot_number}</td>
								<td class="px-3 py-2">{issue.quantity}</td>
								<td class="px-3 py-2"><StatusBadge status={issue.status} /></td>
								<td class="px-3 py-2 text-right">
									{#if issue.status === 'DRAFT'}
										<form method="POST" action="?/removeIssue" use:enhance class="inline">
											<input type="hidden" name="id" value={issue.id} />
											<button type="submit" class="text-xs text-red-600 hover:underline">Remove</button>
										</form>
									{/if}
								</td>
							</tr>
						{:else}
							<tr><td colspan="4" class="px-3 py-6 text-center text-muted-foreground">No issues added.</td></tr>
						{/each}
					</tbody>
				</table>
			</div>
		</div>
	</div>
</div>
