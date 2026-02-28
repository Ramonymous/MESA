<script lang="ts">
	import PageHeader from '$lib/components/page-header.svelte';
	import StatusBadge from '$lib/components/status-badge.svelte';

	let { data } = $props();
</script>

<PageHeader breadcrumbs={[{ label: 'Stamping' }, { label: 'Output History' }]} />

<div class="flex flex-1 flex-col gap-4 p-4">
	<div class="flex items-center justify-between">
		<div>
			<h2 class="text-lg font-semibold">Output History</h2>
			<p class="text-sm text-muted-foreground">{data.outputs.length} records</p>
		</div>
	</div>

	<div class="overflow-x-auto rounded-lg border">
		<table class="w-full text-sm">
			<thead>
				<tr class="border-b bg-muted/50">
					<th class="px-4 py-3 text-left font-medium">Date</th>
					<th class="px-4 py-3 text-left font-medium">WO Number</th>
					<th class="px-4 py-3 text-left font-medium">Type</th>
					<th class="px-4 py-3 text-left font-medium">Lot Number</th>
					<th class="px-4 py-3 text-left font-medium">Product</th>
					<th class="px-4 py-3 text-center font-medium">Shift</th>
					<th class="px-4 py-3 text-right font-medium">OK</th>
					<th class="px-4 py-3 text-right font-medium">Repair</th>
					<th class="px-4 py-3 text-right font-medium">NG</th>
				</tr>
			</thead>
			<tbody>
				{#each data.outputs as out}
					<tr class="border-b last:border-0 hover:bg-muted/30">
						<td class="px-4 py-3 text-muted-foreground">{out.recorded_at}</td>
						<td class="px-4 py-3 font-mono text-xs">{out.wo_number}</td>
						<td class="px-4 py-3"><StatusBadge status={out.wo_type} /></td>
						<td class="px-4 py-3 font-mono text-xs">{out.lot_number}</td>
						<td class="px-4 py-3">
							<div class="flex items-center gap-2">
								<StatusBadge status={out.product_category} />
								<span class="font-mono text-xs">{out.product_code}</span>
							</div>
						</td>
						<td class="px-4 py-3 text-center">{out.shift}</td>
						<td class="px-4 py-3 text-right font-medium text-green-600"
							>{out.quantity_ok.toLocaleString()}</td
						>
						<td class="px-4 py-3 text-right text-amber-600"
							>{out.quantity_repair.toLocaleString()}</td
						>
						<td class="px-4 py-3 text-right text-red-600">{out.quantity_ng.toLocaleString()}</td>
					</tr>
				{:else}
					<tr>
						<td colspan="9" class="px-4 py-8 text-center text-muted-foreground">
							No outputs recorded yet.
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</div>
