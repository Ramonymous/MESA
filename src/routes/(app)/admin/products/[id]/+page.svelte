<script lang="ts">
	import { enhance } from '$app/forms';
	import PageHeader from '$lib/components/page-header.svelte';
	import { Input } from '$lib/components/ui/input';
	import StatusBadge from '$lib/components/status-badge.svelte';
	import type { PageData, ActionData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	const p = $derived(data.product);
	const meta = $derived(p.meta_data ?? {});
</script>

<PageHeader breadcrumbs={[
	{ label: 'Admin' },
	{ label: 'Products', href: '/admin/products' },
	{ label: p.code }
]} />

<div class="flex flex-1 flex-col gap-6 p-4">
	<!-- Product Info -->
	<div class="rounded-lg border p-4">
		<h2 class="font-semibold mb-3">Product Details</h2>
		<dl class="grid grid-cols-2 gap-3 text-sm md:grid-cols-4">
			<div>
				<dt class="text-muted-foreground">Code</dt>
				<dd class="font-mono font-medium">{p.code}</dd>
			</div>
			<div>
				<dt class="text-muted-foreground">Category</dt>
				<dd><StatusBadge status={p.category} /></dd>
			</div>
			<div>
				<dt class="text-muted-foreground">Group</dt>
				<dd>{p.group_name ?? '—'}</dd>
			</div>
			{#each Object.entries(meta) as [key, value]}
				<div>
					<dt class="text-muted-foreground capitalize">{key.replace(/_/g, ' ')}</dt>
					<dd>{value}</dd>
				</div>
			{/each}
		</dl>
	</div>

	<!-- BOM -->
	<div>
		<div class="flex items-center justify-between mb-3">
			<h2 class="font-semibold">Bill of Materials</h2>
		</div>

		{#if form?.error}
			<div class="mb-3 rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{form.error}</div>
		{/if}

		<!-- Add BOM item form -->
		<form method="POST" action="?/addBomItem" use:enhance class="mb-4 flex gap-2 items-end rounded-lg border p-3">
			<div class="flex-1 space-y-1">
				<label class="text-xs font-medium text-muted-foreground">Component
				<select name="component_product_id" required class="w-full rounded-md border border-input bg-background dark:bg-input/30 px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] dark:focus-visible:border-indigo-500/40 dark:focus-visible:ring-indigo-500/20 dark:focus-visible:shadow-[0_0_15px_-3px_rgba(99,102,241,0.3)] transition-[color,box-shadow]">
					<option value="">Select component...</option>
					{#each data.allProducts.filter(ap => ap.id !== p.id) as ap}
						<option value={ap.id}>{ap.code} ({ap.category})</option>
					{/each}
				</select>
				</label>
			</div>
			<div class="w-24 space-y-1">
				<label class="text-xs font-medium text-muted-foreground">Qty
				<input name="quantity" type="number" min="1" required value="1" class="w-full rounded-md border border-input bg-background dark:bg-input/30 px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] dark:focus-visible:border-indigo-500/40 dark:focus-visible:ring-indigo-500/20 dark:focus-visible:shadow-[0_0_15px_-3px_rgba(99,102,241,0.3)] transition-[color,box-shadow]" />
				</label>
			</div>
			<button type="submit" class="rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">Add</button>
		</form>

		<div class="rounded-lg border">
			<table class="w-full text-sm">
				<thead>
					<tr class="border-b bg-muted/50">
						<th class="px-4 py-3 text-left font-medium">Component</th>
						<th class="px-4 py-3 text-left font-medium">Category</th>
						<th class="px-4 py-3 text-left font-medium">Quantity</th>
						<th class="px-4 py-3 text-right font-medium">Actions</th>
					</tr>
				</thead>
				<tbody>
					{#each data.bom as item}
						<tr class="border-b last:border-0 hover:bg-muted/30">
							<td class="px-4 py-3 font-mono">{item.component_code}</td>
							<td class="px-4 py-3"><StatusBadge status={item.component_category} /></td>
							<td class="px-4 py-3">{item.quantity}</td>
							<td class="px-4 py-3 text-right">
								<form method="POST" action="?/removeBomItem" use:enhance class="inline">
									<input type="hidden" name="id" value={item.id} />
									<button type="submit" class="text-xs text-red-600 hover:underline">Remove</button>
								</form>
							</td>
						</tr>
					{:else}
						<tr>
							<td colspan="4" class="px-4 py-8 text-center text-muted-foreground">No BOM items yet.</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</div>
</div>
