<script lang="ts">
	import { enhance } from '$app/forms';
	import PageHeader from '$lib/components/page-header.svelte';
	import StatusBadge from '$lib/components/status-badge.svelte';
	import { Combobox } from '$lib/components/ui/combobox';
	import type { PageData, ActionData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	const p = $derived(data.product);
	const meta = $derived(p.meta_data ?? {});

	const componentOptions = $derived(
		data.allProducts
			.filter((ap: any) => ap.id !== p.id)
			.map((ap: any) => ({ value: String(ap.id), label: `${ap.code} (${ap.category})` }))
	);

	let selectedComponentId = $state('');
</script>

<svelte:head>
	<title>{p.code} - MESA</title>
</svelte:head>

<PageHeader
	breadcrumbs={[
		{ label: 'Admin' },
		{ label: 'Products', href: '/admin/products' },
		{ label: p.code }
	]}
/>

<div class="flex flex-1 flex-col gap-6 p-4">
	<!-- Product Info -->
	<div class="rounded-lg border p-4">
		<h2 class="mb-3 font-semibold">Product Details</h2>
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
		<div class="mb-3 flex items-center justify-between">
			<h2 class="font-semibold">Bill of Materials</h2>
		</div>

		{#if form?.error}
			<div class="mb-3 rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
				{form.error}
			</div>
		{/if}

		<!-- Add BOM item form -->
		<form
			method="POST"
			action="?/addBomItem"
			use:enhance
			class="mb-4 flex items-end gap-2 rounded-lg border p-3"
		>
			<div class="flex-1 space-y-1">
				<label class="text-xs font-medium text-muted-foreground" for="bom_component"
					>Component</label
				>
				<Combobox
					id="bom_component"
					options={componentOptions}
					bind:value={selectedComponentId}
					name="component_product_id"
					placeholder="Select component..."
					searchPlaceholder="Search components..."
				/>
			</div>
			<div class="w-24 space-y-1">
				<label class="text-xs font-medium text-muted-foreground"
					>Qty
					<input
						name="quantity"
						type="number"
						min="1"
						required
						value="1"
						class="w-full rounded-md border border-input bg-background px-3 py-2 text-sm transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30 dark:focus-visible:border-indigo-500/40 dark:focus-visible:shadow-[0_0_15px_-3px_rgba(99,102,241,0.3)] dark:focus-visible:ring-indigo-500/20"
					/>
				</label>
			</div>
			<button
				type="submit"
				class="rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
				>Add</button
			>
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
							<td colspan="4" class="px-4 py-8 text-center text-muted-foreground"
								>No BOM items yet.</td
							>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</div>
</div>
