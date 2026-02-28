<script lang="ts">
	import { enhance } from '$app/forms';
	import PageHeader from '$lib/components/page-header.svelte';
	import StatusBadge from '$lib/components/status-badge.svelte';

	let { data, form }: { data: any; form: any } = $props();

	const today = new Date().toISOString().slice(0, 10);
	let mode = $state<'single' | 'separating'>('single');
	let productId = $state('');
	let groupId = $state('');
	let quantity = $state(1);

	$effect(() => {
		if (mode === 'single') {
			groupId = '';
		} else {
			productId = '';
		}
	});

	const selectedGroup = $derived(data.separatingGroups.find((g: any) => String(g.id) === groupId));

	const singleProducts = $derived(data.rawMaterialProducts.filter((p: any) => !p.group_id));
</script>

<PageHeader
	breadcrumbs={[
		{ label: 'Planner' },
		{ label: 'Work Orders', href: '/planner/work-orders' },
		{ label: 'New Stamping WO' }
	]}
/>

<div class="flex flex-1 flex-col gap-6 p-4">
	<div class="w-full">
		<h2 class="mb-2 text-xl font-semibold">Create Stamping Work Order</h2>
		<p class="mb-4 text-sm text-muted-foreground">BLANKING/SHEET → SINGLE_PARTS/FINISH_GOODS</p>

		{#if form?.error}
			<div
				class="mb-4 rounded-md border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive"
			>
				{form.error}
			</div>
		{/if}

		<form
			method="POST"
			action="?/create"
			use:enhance={() => {
				return async ({ result, update }) => {
					if (result.type === 'success') {
						productId = '';
						groupId = '';
						quantity = 1;
					}
					await update();
				};
			}}
			class="space-y-6 rounded-lg border bg-card p-6"
		>
			<div class="grid grid-cols-2 gap-4">
				<div>
					<label class="mb-2 block text-sm font-medium" for="scheduled_date">Scheduled Date</label>
					<input
						id="scheduled_date"
						name="scheduled_date"
						type="date"
						required
						value={today}
						class="w-full rounded-md border bg-background px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring"
					/>
				</div>
			</div>

			<div>
				<label class="mb-3 block text-sm font-medium">Output Type</label>
				<div class="mb-4 flex gap-4">
					<label class="flex cursor-pointer items-center gap-2">
						<input
							type="radio"
							name="mode"
							value="single"
							bind:group={mode}
							class="accent-primary"
						/>
						<span class="text-sm">Single</span>
					</label>
					<label class="flex cursor-pointer items-center gap-2">
						<input
							type="radio"
							name="mode"
							value="separating"
							bind:group={mode}
							class="accent-primary"
						/>
						<span class="text-sm">Separating (Multiple outputs)</span>
					</label>
				</div>
			</div>

			{#if mode === 'single'}
				<div>
					<label class="mb-2 block text-sm font-medium" for="product_id">Output Product</label>
					<select
						id="product_id"
						name="product_id"
						bind:value={productId}
						required={mode === 'single'}
						class="w-full rounded-md border bg-background px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring"
					>
						<option value="">Select product...</option>
						{#each singleProducts as p}
							<option value={p.id}>{p.code} ({p.category})</option>
						{/each}
					</select>
				</div>
			{:else}
				<div>
					<label class="mb-2 block text-sm font-medium" for="group_id">Product Group</label>
					<select
						id="group_id"
						name="group_id"
						bind:value={groupId}
						required={mode === 'separating'}
						class="w-full rounded-md border bg-background px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring"
					>
						<option value="">Select group...</option>
						{#each data.separatingGroups as g}
							<option value={g.id}>{g.name}</option>
						{/each}
					</select>

					{#if selectedGroup}
						<div class="mt-3 rounded-md bg-muted/50 p-3">
							<p class="mb-2 text-xs font-medium text-muted-foreground">Products in this group:</p>
							<div class="flex flex-wrap gap-2">
								{#each selectedGroup.products as p}
									<StatusBadge status={p.category} />
									<span class="font-mono text-xs">{p.code}</span>
								{/each}
							</div>
						</div>
					{/if}
				</div>
			{/if}

			<div>
				<label class="mb-2 block text-sm font-medium" for="quantity">Target Quantity</label>
				<input
					id="quantity"
					name="quantity"
					type="number"
					min="1"
					bind:value={quantity}
					required
					class="w-full max-w-xs rounded-md border bg-background px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring"
				/>
			</div>

			<div class="flex items-center justify-between border-t pt-4">
				<p class="text-sm text-muted-foreground">
					{#if mode === 'separating' && selectedGroup}
						1 WO will be created for {selectedGroup.products.length} products
					{:else}
						1 WO will be created
					{/if}
				</p>
				<div class="flex gap-3">
					<a
						href="/planner/work-orders"
						class="rounded-md border px-4 py-2.5 text-sm font-medium hover:bg-muted"
					>
						Cancel
					</a>
					<button
						type="submit"
						class="rounded-md bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
					>
						Create Work Order
					</button>
				</div>
			</div>
		</form>
	</div>
</div>
