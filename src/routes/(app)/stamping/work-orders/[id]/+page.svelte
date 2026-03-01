<script lang="ts">
	import { enhance } from '$app/forms';
	import PageHeader from '$lib/components/page-header.svelte';
	import StatusBadge from '$lib/components/status-badge.svelte';
	import type { PageData, ActionData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	const wo = $derived(data.wo);
	const isSeparating = $derived(!!wo.group_id && data.groupProducts.length > 0);
	const totalOk = $derived(data.outputs.reduce((s, o) => s + o.quantity_ok, 0));
</script>

<PageHeader
	breadcrumbs={[
		{ label: 'Stamping' },
		{ label: 'Work Orders', href: '/stamping/work-orders' },
		{ label: wo.wo_number }
	]}
/>

<div class="flex flex-1 flex-col gap-6 p-4">
	<!-- WO Info -->
	<div class="rounded-lg border p-4">
		<div class="mb-2 flex items-center justify-between">
			<h2 class="font-semibold">{wo.wo_number}</h2>
			<StatusBadge status={wo.status} />
		</div>
		<dl class="grid grid-cols-2 gap-3 text-sm md:grid-cols-4">
			<div>
				<dt class="text-muted-foreground">Type</dt>
				<dd>{wo.type}</dd>
			</div>
			<div>
				<dt class="text-muted-foreground">Product/Group</dt>
				<dd class="font-mono">{wo.product_code ?? wo.group_name ?? '—'}</dd>
			</div>
			<div>
				<dt class="text-muted-foreground">Target Qty</dt>
				<dd>{wo.quantity}</dd>
			</div>
			<div>
				<dt class="text-muted-foreground">Achieved OK</dt>
				<dd class="font-medium text-green-600">{totalOk}</dd>
			</div>
		</dl>
		{#if isSeparating}
			<div class="mt-3 border-t pt-3">
				<p class="mb-2 text-xs text-muted-foreground">Products in group:</p>
				<div class="flex flex-wrap gap-2">
					{#each data.groupProducts as p}
						<StatusBadge status={p.category ?? 'SINGLE_PARTS'} />
						<span class="font-mono text-xs">{p.code}</span>
					{/each}
				</div>
			</div>
		{/if}
	</div>

	<!-- Record Output Form -->
	{#if wo.status === 'IN_PROGRESS' || wo.status === 'DRAFT'}
		<div class="rounded-lg border p-4">
			<h3 class="mb-4 font-semibold">Record Output</h3>
			{#if form?.error}
				<div class="mb-3 rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
					{form.error}
				</div>
			{/if}
			<form method="POST" action="?/recordOutput" use:enhance class="space-y-4">
				<input type="hidden" name="is_separating" value={isSeparating ? 'true' : 'false'} />

				{#if isSeparating}
					<div class="space-y-1">
						<label class="text-sm font-medium">Shift</label>
						<select
							name="shift"
							required
							class="w-full max-w-xs rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
						>
							<option value="">Select shift...</option>
							<option value="A">A</option>
							<option value="B">B</option>
							<option value="C">C</option>
						</select>
					</div>

					<div class="overflow-x-auto">
						<table class="w-full text-sm">
							<thead>
								<tr class="border-b bg-muted/50">
									<th class="px-3 py-2 text-left font-medium">Product</th>
									<th class="px-3 py-2 text-right font-medium text-green-600">OK</th>
									<th class="px-3 py-2 text-right font-medium text-amber-600">Repair</th>
									<th class="px-3 py-2 text-right font-medium text-red-600">NG</th>
								</tr>
							</thead>
							<tbody>
								{#each data.groupProducts as p}
									<tr class="border-b">
										<td class="px-3 py-2">
											<span class="font-mono text-xs">{p.code}</span>
										</td>
										<td class="px-3 py-2">
											<input
												name="qty_ok_{p.id}"
												type="number"
												min="0"
												value="0"
												required
												class="w-full rounded-md border bg-background px-2 py-1.5 text-right text-sm"
											/>
										</td>
										<td class="px-3 py-2">
											<input
												name="qty_repair_{p.id}"
												type="number"
												min="0"
												value="0"
												required
												class="w-full rounded-md border bg-background px-2 py-1.5 text-right text-sm"
											/>
										</td>
										<td class="px-3 py-2">
											<input
												name="qty_ng_{p.id}"
												type="number"
												min="0"
												value="0"
												required
												class="w-full rounded-md border bg-background px-2 py-1.5 text-right text-sm"
											/>
										</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				{:else}
					<input type="hidden" name="product_id" value={wo.product_id ?? ''} />

					<div class="space-y-1">
						<label class="text-sm font-medium">Shift</label>
						<select
							name="shift"
							required
							class="w-full max-w-xs rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
						>
							<option value="">Select shift...</option>
							<option value="A">A</option>
							<option value="B">B</option>
							<option value="C">C</option>
						</select>
					</div>

					<div class="grid grid-cols-3 gap-3">
						<div class="space-y-1">
							<label class="text-sm font-medium text-green-600">Quantity OK</label>
							<input
								name="quantity_ok"
								type="number"
								min="0"
								value="0"
								required
								class="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
							/>
						</div>
						<div class="space-y-1">
							<label class="text-sm font-medium text-amber-600">Quantity Repair</label>
							<input
								name="quantity_repair"
								type="number"
								min="0"
								value="0"
								required
								class="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
							/>
						</div>
						<div class="space-y-1">
							<label class="text-sm font-medium text-red-600">Quantity NG</label>
							<input
								name="quantity_ng"
								type="number"
								min="0"
								value="0"
								required
								class="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
							/>
						</div>
					</div>
				{/if}

				<div class="flex justify-end">
					<button
						type="submit"
						class="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
					>
						Record Output
					</button>
				</div>
			</form>
		</div>
	{/if}

	<!-- Outputs History -->
	<div>
		<h3 class="mb-2 font-semibold">Output History</h3>
		<div class="overflow-x-auto rounded-lg border">
			<table class="w-full text-sm">
				<thead>
					<tr class="border-b bg-muted/50">
						<th class="px-4 py-3 text-left font-medium">Lot</th>
						<th class="px-4 py-3 text-left font-medium">Product</th>
						<th class="px-4 py-3 text-left font-medium">Shift</th>
						<th class="px-4 py-3 text-left font-medium">OK</th>
						<th class="px-4 py-3 text-left font-medium">Repair</th>
						<th class="px-4 py-3 text-left font-medium">NG</th>
						<th class="px-4 py-3 text-left font-medium">Repair Status</th>
						<th class="px-4 py-3 text-left font-medium">Date</th>
					</tr>
				</thead>
				<tbody>
					{#each data.outputs as out}
						<tr class="border-b last:border-0">
							<td class="px-4 py-3 font-mono text-xs">{out.lot_number}</td>
							<td class="px-4 py-3 font-mono text-xs">{out.product_code ?? '—'}</td>
							<td class="px-4 py-3">{out.shift}</td>
							<td class="px-4 py-3 text-green-600">{out.final_ok}</td>
							<td class="px-4 py-3 text-amber-600"
								>{out.pending_repair > 0 ? out.pending_repair : '—'}</td
							>
							<td class="px-4 py-3 text-red-600">{out.final_ng > 0 ? out.final_ng : '—'}</td>
							<td class="px-4 py-3">
								{#if out.repair_status && out.repair_status !== 'COMPLETED'}
									<span
										class="rounded px-2 py-1 text-xs {out.repair_status === 'IN_REPAIR'
											? 'bg-blue-100 text-blue-700'
											: 'bg-yellow-100 text-yellow-700'}"
									>
										{out.repair_status}
									</span>
								{:else}
									<span class="text-muted-foreground">—</span>
								{/if}
							</td>
							<td class="px-4 py-3 text-muted-foreground">{out.recorded_at}</td>
						</tr>
					{:else}
						<tr
							><td colspan="8" class="px-4 py-6 text-center text-muted-foreground"
								>No outputs recorded yet.</td
							></tr
						>
					{/each}
				</tbody>
			</table>
		</div>
	</div>
</div>
