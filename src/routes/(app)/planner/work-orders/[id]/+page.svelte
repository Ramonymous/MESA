<script lang="ts">
	import PageHeader from '$lib/components/page-header.svelte';
	import StatusBadge from '$lib/components/status-badge.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	const wo = $derived(data.wo);
	const totalRepairEvaluated = $derived(
		data.outputs.reduce(
			(s, o) => s + (o.repair_status === 'COMPLETED' ? o.final_ok - o.quantity_ok : 0),
			0
		)
	);
	const totalNgEvaluated = $derived(
		data.outputs.reduce(
			(s, o) => s + (o.repair_status === 'COMPLETED' ? o.final_ng - o.quantity_ng : 0),
			0
		)
	);
</script>

<PageHeader
	breadcrumbs={[
		{ label: 'Planner' },
		{ label: 'Work Orders', href: '/planner/work-orders' },
		{ label: wo.wo_number }
	]}
/>

<div class="flex flex-1 flex-col gap-6 p-4">
	<!-- WO Info Header -->
	<div class="rounded-lg border bg-card p-6">
		<div class="mb-4 flex items-start justify-between">
			<div>
				<h2 class="font-mono text-2xl font-bold">{wo.wo_number}</h2>
				<p class="text-muted-foreground">Created by {wo.created_by_name} on {wo.created_at}</p>
			</div>
			<StatusBadge status={wo.status} />
		</div>

		<div class="grid grid-cols-2 gap-6 md:grid-cols-4">
			<div class="rounded-lg bg-muted/50 p-4">
				<p class="text-sm text-muted-foreground">Type</p>
				<p class="text-lg font-semibold"><StatusBadge status={wo.type} /></p>
			</div>
			<div class="rounded-lg bg-muted/50 p-4">
				<p class="text-sm text-muted-foreground">Product/Group</p>
				<p class="font-mono font-semibold">{wo.product_code ?? wo.group_name ?? '—'}</p>
			</div>
			<div class="rounded-lg bg-muted/50 p-4">
				<p class="text-sm text-muted-foreground">Target Qty</p>
				<p class="text-lg font-semibold">{wo.quantity.toLocaleString()}</p>
			</div>
			<div class="rounded-lg bg-muted/50 p-4">
				<p class="text-sm text-muted-foreground">Scheduled</p>
				<p class="font-semibold">{wo.scheduled_date}</p>
			</div>
		</div>

		{#if wo.type === 'WELDING'}
			{@const plannedCount = data.plannedLots.length}
			{@const issuedCount = data.issues.length}
			<div class="mt-4 rounded-lg border border-blue-200 bg-blue-50 p-4">
				<p class="text-sm font-medium text-blue-800">WELDING Work Order</p>
				<p class="text-sm text-blue-600">
					{plannedCount} planned lot(s) generated • {issuedCount} lot(s) issued
				</p>
			</div>
		{/if}
	</div>

	<!-- Progress Section -->
	{#if wo.status !== 'DRAFT' && wo.status !== 'CANCELLED'}
		<div class="rounded-lg border bg-card p-6">
			<h3 class="mb-4 font-semibold">Production Progress</h3>
			<div class="mb-4">
				<div class="mb-1 flex justify-between text-sm">
					<span>Progress</span>
					<span class="font-medium">{data.summary.progress}%</span>
				</div>
				<div class="h-4 w-full overflow-hidden rounded-full bg-muted">
					<div
						class="h-full transition-all {data.summary.progress === 100
							? 'bg-green-500'
							: 'bg-blue-500'}"
						style="width: {data.summary.progress}%"
					></div>
				</div>
			</div>
			<div class="grid grid-cols-4 gap-4 text-center">
				<div class="rounded-lg border p-3">
					<p class="text-2xl font-bold text-green-600">{data.summary.totalOk.toLocaleString()}</p>
					<p class="text-xs text-muted-foreground">OK</p>
				</div>
				<div class="rounded-lg border p-3">
					<p class="text-2xl font-bold text-amber-600">
						{data.summary.totalRepair.toLocaleString()}
					</p>
					<p class="text-xs text-muted-foreground">Repair</p>
				</div>
				<div class="rounded-lg border p-3">
					<p class="text-2xl font-bold text-red-600">{data.summary.totalNg.toLocaleString()}</p>
					<p class="text-xs text-muted-foreground">NG</p>
				</div>
				<div class="rounded-lg border p-3">
					<p class="text-2xl font-bold">{data.summary.totalOutput.toLocaleString()}</p>
					<p class="text-xs text-muted-foreground">Total</p>
				</div>
			</div>
			{#if totalRepairEvaluated > 0 || totalNgEvaluated > 0}
				<div class="mt-4 rounded-lg border border-blue-200 bg-blue-50 p-3">
					<p class="text-sm font-medium text-blue-800">Repair Evaluation Results</p>
					<p class="text-sm text-blue-600">
						Evaluated: OK {totalRepairEvaluated} / NG {totalNgEvaluated}
						{#if data.summary.totalRepair + data.summary.totalNg > totalRepairEvaluated + totalNgEvaluated}
							<span class="ml-2 text-orange-600">
								(Pending: {data.summary.totalRepair +
									data.summary.totalNg -
									(totalRepairEvaluated + totalNgEvaluated)})
							</span>
						{/if}
					</p>
				</div>
			{/if}
		</div>
	{/if}

	<!-- Material Issues -->
	<div class="rounded-lg border bg-card">
		<div class="border-b px-6 py-4">
			<h3 class="font-semibold">Material Issues</h3>
			<p class="text-sm text-muted-foreground">Materials issued to this work order</p>
		</div>
		<div class="overflow-x-auto">
			<table class="w-full text-sm">
				<thead>
					<tr class="border-b bg-muted/50">
						<th class="px-6 py-3 text-left font-medium">Lot Number</th>
						<th class="px-6 py-3 text-left font-medium">Product</th>
						<th class="px-6 py-3 text-left font-medium">Category</th>
						<th class="px-6 py-3 text-right font-medium">Qty</th>
						<th class="px-6 py-3 text-left font-medium">Status</th>
						<th class="px-6 py-3 text-left font-medium">Issued At</th>
					</tr>
				</thead>
				<tbody>
					{#each data.issues as issue}
						<tr class="border-b last:border-0">
							<td class="px-6 py-3 font-mono text-xs">{issue.lot_number}</td>
							<td class="px-6 py-3 font-mono text-xs">{issue.product_code}</td>
							<td class="px-6 py-3"><StatusBadge status={issue.category} /></td>
							<td class="px-6 py-3 text-right">{issue.quantity.toLocaleString()}</td>
							<td class="px-6 py-3"><StatusBadge status={issue.status} /></td>
							<td class="px-6 py-3 text-muted-foreground">{issue.issued_at}</td>
						</tr>
					{:else}
						<tr
							><td colspan="6" class="px-6 py-8 text-center text-muted-foreground"
								>No materials issued yet.</td
							></tr
						>
					{/each}
				</tbody>
			</table>
		</div>
	</div>

	<!-- Planned Lots (WELDING only) -->
	{#if data.plannedLots.length > 0}
		<div class="rounded-lg border bg-card">
			<div class="border-b px-6 py-4">
				<h3 class="font-semibold">Planned Lots</h3>
				<p class="text-sm text-muted-foreground">Pre-generated output labels for this WELDING WO</p>
			</div>
			<div class="overflow-x-auto">
				<table class="w-full text-sm">
					<thead>
						<tr class="border-b bg-muted/50">
							<th class="px-6 py-3 text-left font-medium">Lot Number</th>
							<th class="px-6 py-3 text-left font-medium">Product</th>
							<th class="px-6 py-3 text-right font-medium">Qty</th>
						</tr>
					</thead>
					<tbody>
						{#each data.plannedLots as lot}
							<tr class="border-b last:border-0">
								<td class="px-6 py-3 font-mono text-xs">{lot.lot_number}</td>
								<td class="px-6 py-3 font-mono text-xs">{lot.product_code}</td>
								<td class="px-6 py-3 text-right">{lot.quantity.toLocaleString()}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</div>
	{/if}

	<!-- Production Outputs -->
	<div class="rounded-lg border bg-card">
		<div class="border-b px-6 py-4">
			<h3 class="font-semibold">Production Outputs</h3>
			<p class="text-sm text-muted-foreground">Actual production results per shift</p>
		</div>
		<div class="overflow-x-auto">
			<table class="w-full text-sm">
				<thead>
					<tr class="border-b bg-muted/50">
						<th class="px-6 py-3 text-left font-medium">Output Lot</th>
						<th class="px-6 py-3 text-left font-medium">Product</th>
						<th class="px-6 py-3 text-center font-medium">Shift</th>
						<th class="px-6 py-3 text-right font-medium">OK</th>
						<th class="px-6 py-3 text-right font-medium">Repair</th>
						<th class="px-6 py-3 text-right font-medium">NG</th>
						<th class="px-6 py-3 text-left font-medium">Repair Status</th>
						<th class="px-6 py-3 text-left font-medium">Recorded</th>
					</tr>
				</thead>
				<tbody>
					{#each data.outputs as out}
						<tr class="border-b last:border-0">
							<td class="px-6 py-3 font-mono text-xs">{out.lot_number}</td>
							<td class="px-6 py-3 font-mono text-xs">{out.product_code ?? '—'}</td>
							<td class="px-6 py-3 text-center"
								><span class="rounded bg-muted px-2 py-1 text-xs">{out.shift}</span></td
							>
							<td class="px-6 py-3 text-right font-medium text-green-600"
								>{out.final_ok.toLocaleString()}</td
							>
							<td class="px-6 py-3 text-right font-medium text-amber-600"
								>{out.pending_repair > 0 ? out.pending_repair.toLocaleString() : '—'}</td
							>
							<td class="px-6 py-3 text-right font-medium text-red-600"
								>{out.final_ng > 0 ? out.final_ng.toLocaleString() : '—'}</td
							>
							<td class="px-6 py-3">
								{#if out.repair_status && out.repair_status !== 'COMPLETED'}
									<span
										class="rounded px-2 py-1 text-xs {out.repair_status === 'IN_REPAIR'
											? 'bg-blue-100 text-blue-800'
											: 'bg-yellow-100 text-yellow-800'}"
									>
										{out.repair_status}
									</span>
								{:else}
									<span class="text-muted-foreground">—</span>
								{/if}
							</td>
							<td class="px-6 py-3 text-muted-foreground">{out.recorded_at}</td>
						</tr>
					{:else}
						<tr
							><td colspan={8} class="px-6 py-8 text-center text-muted-foreground"
								>No outputs recorded yet.</td
							></tr
						>
					{/each}
				</tbody>
			</table>
		</div>
	</div>
</div>
