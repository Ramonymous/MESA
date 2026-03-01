<script lang="ts">
	import { enhance } from '$app/forms';
	import PageHeader from '$lib/components/page-header.svelte';
	import StatusBadge from '$lib/components/status-badge.svelte';
	import * as Card from '$lib/components/ui/card';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import { Stamp } from '@lucide/svelte';
	import { toast } from 'svelte-sonner';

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
						toast.success('Stamping work order created');
					}
					await update();
				};
			}}
		>
			<Card.Root>
				<Card.Header>
					<Card.Title class="flex items-center gap-2">
						<Stamp class="h-5 w-5" />
						Create Stamping Work Order
					</Card.Title>
					<Card.Description>BLANKING/SHEET → SINGLE_PARTS/FINISH_GOODS</Card.Description>
				</Card.Header>
				<Card.Content class="space-y-6">
					<div class="max-w-xs space-y-2">
						<Label for="scheduled_date">Scheduled Date</Label>
						<Input id="scheduled_date" name="scheduled_date" type="date" required value={today} />
					</div>

					<div>
						<Label class="mb-3">Output Type</Label>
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
						<div class="space-y-2">
							<Label for="product_id">Output Product</Label>
							<select
								id="product_id"
								name="product_id"
								bind:value={productId}
								required={mode === 'single'}
								class="w-full rounded-md border bg-background px-3 py-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] dark:focus-visible:border-indigo-500/40 dark:focus-visible:ring-indigo-500/20 dark:focus-visible:shadow-[0_0_15px_-3px_rgba(99,102,241,0.3)] transition-[color,box-shadow]"
							>
								<option value="">Select product...</option>
								{#each singleProducts as p}
									<option value={p.id}>{p.code} ({p.category})</option>
								{/each}
							</select>
						</div>
					{:else}
						<div class="space-y-2">
							<Label for="group_id">Product Group</Label>
							<select
								id="group_id"
								name="group_id"
								bind:value={groupId}
								required={mode === 'separating'}
								class="w-full rounded-md border bg-background px-3 py-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] dark:focus-visible:border-indigo-500/40 dark:focus-visible:ring-indigo-500/20 dark:focus-visible:shadow-[0_0_15px_-3px_rgba(99,102,241,0.3)] transition-[color,box-shadow]"
							>
								<option value="">Select group...</option>
								{#each data.separatingGroups as g}
									<option value={g.id}>{g.name}</option>
								{/each}
							</select>

							{#if selectedGroup}
								<div class="rounded-md bg-muted/50 p-3">
									<p class="mb-2 text-xs font-medium text-muted-foreground">
										Products in this group:
									</p>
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

					<div class="max-w-xs space-y-2">
						<Label for="quantity">Target Quantity</Label>
						<Input
							id="quantity"
							name="quantity"
							type="number"
							min="1"
							bind:value={quantity}
							required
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
							<Button variant="outline" href="/planner/work-orders">Cancel</Button>
							<Button type="submit">Create Work Order</Button>
						</div>
					</div>
				</Card.Content>
			</Card.Root>
		</form>
	</div>
</div>
