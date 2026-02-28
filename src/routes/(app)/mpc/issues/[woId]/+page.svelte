<script lang="ts">
	import { enhance } from '$app/forms';
	import PageHeader from '$lib/components/page-header.svelte';
	import StatusBadge from '$lib/components/status-badge.svelte';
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
			const pcs = Math.floor((qty / weightPerSheet) * qtyPerSheet);
			return `${qty} kg (${pcs} pcs)`;
		}
		return `${qty} kg`;
	}

	let selectedLotId = $state('');
	let selectedLot = $derived(data.availableLots.find((l) => String(l.id) === selectedLotId));
</script>

<PageHeader
	breadcrumbs={[
		{ label: 'MPC' },
		{ label: 'Issue Material', href: '/mpc/issues' },
		{ label: wo.wo_number }
	]}
/>

<div class="flex flex-1 flex-col gap-6 p-4">
	<!-- WO Info -->
	<div class="rounded-lg border bg-card p-6">
		<div class="flex items-start justify-between">
			<div>
				<h2 class="font-mono text-xl font-bold">{wo.wo_number}</h2>
				<p class="mt-1 text-sm text-muted-foreground">
					{wo.type} · {wo.product_code ?? wo.group_name ?? '—'}
				</p>
			</div>
			<StatusBadge status={wo.status} />
		</div>
		<div class="mt-4 grid grid-cols-3 gap-4 text-sm">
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
	</div>

	{#if form?.error}
		<div
			class="rounded-md border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive"
		>
			{form.error}
		</div>
	{/if}

	<div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
		<!-- Available Lots -->
		<div class="rounded-lg border bg-card">
			<div class="border-b px-6 py-4">
				<h3 class="font-semibold">Available Lots</h3>
				<p class="text-xs text-muted-foreground">
					{canEdit ? 'Select lots to issue' : 'View available lots'}
				</p>
			</div>
			<div class="p-4">
				{#if data.requiredProductIds.length > 0}
					<div
						class="mb-3 rounded-md border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-700"
					>
						Only showing lots matching BOM requirements
					</div>
				{/if}
				{#if canEdit}
					<form method="POST" action="?/addIssue" use:enhance class="space-y-3">
						<div>
							<label class="text-xs font-medium text-muted-foreground" for="lot-select"
								>Select Lot</label
							>
							<select
								id="lot-select"
								name="product_lot_id"
								required
								bind:value={selectedLotId}
								class="mt-1 w-full rounded-md border bg-background px-3 py-2.5 text-sm"
							>
								<option value="">Select lot...</option>
								{#each data.availableLots as lot}
									<option value={lot.id}>
										{lot.lot_number} · {getPcsDisplay(lot)}
									</option>
								{/each}
							</select>
						</div>
						<div>
							<label class="text-xs font-medium text-muted-foreground" for="qty-input"
								>Quantity {isCOIL(selectedLot?.product_category) ? '(pcs)' : ''}</label
							>
							<input
								id="qty-input"
								name="quantity"
								type="number"
								min="1"
								max={selectedLot?.available_qty ?? selectedLot?.quantity ?? ''}
								required
								value="1"
								class="mt-1 w-full rounded-md border bg-background px-3 py-2.5 text-sm"
							/>
						</div>
						<button
							type="submit"
							class="w-full rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
						>
							Add to Issue
						</button>
					</form>
				{:else}
					<div class="rounded-md bg-muted/50 p-4 text-center text-sm text-muted-foreground">
						Issues have been confirmed. View only.
					</div>
				{/if}
				{#if data.availableLots.length === 0}
					<p class="mt-4 text-center text-sm text-muted-foreground">No available lots found.</p>
				{/if}
			</div>
		</div>

		<!-- Draft Issues -->
		<div class="rounded-lg border bg-card">
			<div class="flex items-center justify-between border-b px-6 py-4">
				<div>
					<h3 class="font-semibold">Issued Lots</h3>
					<p class="text-xs text-muted-foreground">
						{canEdit ? 'Review before confirming' : 'Confirmed issues'}
					</p>
				</div>
				{#if canEdit && hasDraft}
					<form method="POST" action="?/confirmIssue" use:enhance>
						<button
							type="submit"
							class="rounded-md bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700"
						>
							Confirm All
						</button>
					</form>
				{/if}
			</div>
			<div class="overflow-x-auto">
				<table class="w-full text-sm">
					<thead>
						<tr class="border-b bg-muted/50">
							<th class="px-4 py-3 text-left font-medium">Lot Number</th>
							<th class="px-4 py-3 text-left font-medium">Product</th>
							<th class="px-4 py-3 text-right font-medium">Qty</th>
							<th class="px-4 py-3 text-left font-medium">Status</th>
							<th class="px-4 py-3 text-right font-medium"></th>
						</tr>
					</thead>
					<tbody>
						{#each data.draftIssues as issue}
							{@const pcsDisplay = getPcsDisplay({
								quantity: issue.quantity,
								weight_per_sheet: issue.weight_per_sheet
							})}
							<tr class="border-b last:border-0 hover:bg-muted/30">
								<td class="px-4 py-3 font-mono text-xs">{issue.lot_number}</td>
								<td class="px-4 py-3">
									<div class="flex items-center gap-2">
										<span class="font-mono text-xs">{issue.product_code}</span>
										{#if isCOIL(issue.product_category)}
											<span class="rounded bg-amber-100 px-1.5 py-0.5 text-xs text-amber-700"
												>COIL</span
											>
										{/if}
									</div>
								</td>
								<td class="px-4 py-3 text-right font-medium">
									{isCOIL(issue.product_category) ? pcsDisplay : issue.quantity.toLocaleString()}
								</td>
								<td class="px-4 py-3"><StatusBadge status={issue.status} /></td>
								<td class="px-4 py-3 text-right">
									{#if issue.status === 'DRAFT'}
										<form method="POST" action="?/removeIssue" use:enhance class="inline">
											<input type="hidden" name="id" value={issue.id} />
											<button type="submit" class="text-xs text-red-600 hover:underline"
												>Remove</button
											>
										</form>
									{/if}
								</td>
							</tr>
						{:else}
							<tr
								><td colspan="5" class="px-4 py-8 text-center text-muted-foreground"
									>No lots issued yet.</td
								></tr
							>
						{/each}
					</tbody>
				</table>
			</div>
		</div>
	</div>
</div>
