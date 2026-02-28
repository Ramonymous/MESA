<script lang="ts">
	import { enhance } from '$app/forms';
	import PageHeader from '$lib/components/page-header.svelte';
	import StatusBadge from '$lib/components/status-badge.svelte';
	import type { PageData, ActionData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	const r = $derived(data.repair);
</script>

<PageHeader breadcrumbs={[
	{ label: 'Stamping' },
	{ label: 'Repairs', href: '/stamping/repairs' },
	{ label: `Repair #${r.id}` }
]} />

<div class="flex flex-1 flex-col gap-6 p-4 max-w-xl">
	<div class="rounded-lg border p-4">
		<div class="flex items-center justify-between mb-3">
			<h2 class="font-semibold">Repair #{r.id}</h2>
			<StatusBadge status={r.status} />
		</div>
		<dl class="grid grid-cols-2 gap-3 text-sm">
			<div><dt class="text-muted-foreground">Work Order</dt><dd class="font-mono">{r.wo_number}</dd></div>
			<div><dt class="text-muted-foreground">Product</dt><dd class="font-mono">{r.product_code ?? '—'}</dd></div>
			<div><dt class="text-muted-foreground">Shift</dt><dd>{r.shift}</dd></div>
			<div><dt class="text-muted-foreground">Qty In</dt><dd class="font-medium">{r.quantity_in}</dd></div>
		</dl>
	</div>

	{#if r.status === 'IN_REPAIR'}
		<div class="rounded-lg border p-4">
			<h3 class="font-semibold mb-4">Complete Repair</h3>
			{#if form?.error}
				<div class="mb-3 rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{form.error}</div>
			{/if}
			<form method="POST" action="?/completeRepair" use:enhance class="space-y-4">
				<div class="grid grid-cols-2 gap-3">
					<div class="space-y-1">
						<label class="text-sm font-medium text-green-600">Quantity OK
						<input name="quantity_ok" type="number" min="0" value="0" required class="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring" />
						</label>
					</div>
					<div class="space-y-1">
						<label class="text-sm font-medium text-red-600">Quantity NG
						<input name="quantity_ng" type="number" min="0" value="0" required class="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring" />
						</label>
					</div>
				</div>
				<p class="text-xs text-muted-foreground">OK + NG must equal {r.quantity_in}</p>
				<div class="space-y-1">
					<label class="text-sm font-medium">NG Reason (optional)
					<input name="ng_reason" type="text" class="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring" />
					</label>
				</div>
				<div class="flex justify-end">
					<button type="submit" class="rounded-md bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700">
						Complete Repair
					</button>
				</div>
			</form>
		</div>
	{:else if r.status === 'COMPLETED'}
		<div class="rounded-lg border p-4">
			<h3 class="font-semibold mb-3">Result</h3>
			<dl class="grid grid-cols-2 gap-3 text-sm">
				<div><dt class="text-muted-foreground">OK</dt><dd class="text-green-600 font-medium">{r.quantity_ok}</dd></div>
				<div><dt class="text-muted-foreground">NG</dt><dd class="text-red-600 font-medium">{r.quantity_ng}</dd></div>
				{#if r.ng_reason}
					<div class="col-span-2"><dt class="text-muted-foreground">NG Reason</dt><dd>{r.ng_reason}</dd></div>
				{/if}
			</dl>
		</div>
	{/if}
</div>
