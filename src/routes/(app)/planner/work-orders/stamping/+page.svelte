<script lang="ts">
	import { enhance } from '$app/forms';
	import PageHeader from '$lib/components/page-header.svelte';
	import StatusBadge from '$lib/components/status-badge.svelte';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import { Combobox } from '$lib/components/ui/combobox';
	import { Stamp, CalendarDays, Layers, Package } from '@lucide/svelte';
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

	const productOptions = $derived(
		singleProducts.map((p: any) => ({ value: String(p.id), label: `${p.code} (${p.category})` }))
	);

	const groupOptions = $derived(
		data.separatingGroups.map((g: any) => ({ value: String(g.id), label: g.name }))
	);

	const isReady = $derived(
		(mode === 'single' && productId && quantity > 0) ||
		(mode === 'separating' && groupId && quantity > 0)
	);
</script>

<PageHeader
	breadcrumbs={[
		{ label: 'Planner' },
		{ label: 'Work Orders', href: '/planner/work-orders' },
		{ label: 'New Stamping WO' }
	]}
/>

<div class="flex flex-1 flex-col gap-6 p-4 md:p-6">
	{#if form?.error}
		<div class="rounded-lg border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive">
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
		<div class="grid gap-6 lg:grid-cols-3">
			<!-- Left: Form -->
			<div class="space-y-6 lg:col-span-2">
				<!-- Header + Date -->
				<div class="rounded-lg border bg-card">
					<div class="flex items-center gap-3 border-b px-5 py-4">
						<div class="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-500/10">
							<Stamp class="h-5 w-5 text-blue-600" />
						</div>
						<div>
							<h2 class="font-semibold">Stamping Work Order</h2>
							<p class="text-xs text-muted-foreground">BLANKING/SHEET → SINGLE_PARTS/FINISH_GOODS</p>
						</div>
					</div>
					<div class="p-5">
						<div class="flex items-center gap-3">
							<CalendarDays class="h-4 w-4 text-muted-foreground" />
							<Label for="scheduled_date" class="text-sm">Scheduled Date</Label>
							<Input id="scheduled_date" name="scheduled_date" type="date" required value={today} class="w-44" />
						</div>
					</div>
				</div>

				<!-- Output Type Toggle -->
				<div class="rounded-lg border bg-card">
					<div class="flex items-center gap-2 border-b px-5 py-3">
						<Layers class="h-4 w-4 text-muted-foreground" />
						<h3 class="text-sm font-medium">Output Type</h3>
					</div>
					<div class="p-5">
						<div class="mb-5 grid grid-cols-2 gap-3">
							<button
								type="button"
								onclick={() => (mode = 'single')}
								class="flex flex-col items-center gap-2 rounded-lg border-2 px-4 py-4 text-sm transition-colors {mode === 'single'
									? 'border-primary bg-primary/5 font-medium text-primary'
									: 'border-transparent bg-muted/50 text-muted-foreground hover:bg-muted'}"
							>
								<Package class="h-5 w-5" />
								Single Product
							</button>
							<button
								type="button"
								onclick={() => (mode = 'separating')}
								class="flex flex-col items-center gap-2 rounded-lg border-2 px-4 py-4 text-sm transition-colors {mode === 'separating'
									? 'border-primary bg-primary/5 font-medium text-primary'
									: 'border-transparent bg-muted/50 text-muted-foreground hover:bg-muted'}"
							>
								<Layers class="h-5 w-5" />
								Separating Group
							</button>
						</div>
						<input type="hidden" name="mode" value={mode} />

						{#if mode === 'single'}
							<div class="space-y-2">
								<Label>Output Product</Label>
								<Combobox
									options={productOptions}
									bind:value={productId}
									name="product_id"
									placeholder="Select product..."
									searchPlaceholder="Search products..."
								/>
							</div>
						{:else}
							<div class="space-y-3">
								<Label>Product Group</Label>
								<Combobox
									options={groupOptions}
									bind:value={groupId}
									name="group_id"
									placeholder="Select group..."
									searchPlaceholder="Search groups..."
								/>

								{#if selectedGroup}
									<div class="rounded-md border bg-muted/30 p-3">
										<p class="mb-2 text-xs font-medium text-muted-foreground">
											Products in this group:
										</p>
										<div class="flex flex-wrap gap-x-3 gap-y-1.5">
											{#each selectedGroup.products as p}
												<div class="flex items-center gap-1.5">
													<StatusBadge status={p.category} />
													<span class="font-mono text-xs">{p.code}</span>
												</div>
											{/each}
										</div>
									</div>
								{/if}
							</div>
						{/if}
					</div>
				</div>

				<!-- Quantity -->
				<div class="rounded-lg border bg-card">
					<div class="p-5">
						<div class="max-w-xs space-y-2">
							<Label for="quantity">Target Quantity</Label>
							<Input
								id="quantity"
								name="quantity"
								type="number"
								min="1"
								bind:value={quantity}
								required
								class="tabular-nums"
							/>
						</div>
					</div>
				</div>
			</div>

			<!-- Right: Summary Sidebar -->
			<div class="space-y-4">
				<div class="sticky top-20 space-y-4">
					<!-- Preview -->
					<div class="rounded-lg border bg-card">
						<div class="border-b px-4 py-3">
							<h3 class="text-sm font-medium">Summary</h3>
						</div>
						<div class="p-4">
							<dl class="space-y-3 text-sm">
								<div class="flex items-center justify-between">
									<dt class="text-muted-foreground">Type</dt>
									<dd class="font-medium">
										{mode === 'single' ? 'Single Product' : 'Separating'}
									</dd>
								</div>
								<div class="flex items-center justify-between">
									<dt class="text-muted-foreground">Output</dt>
									<dd class="max-w-[160px] truncate font-mono text-xs font-medium">
										{#if mode === 'single'}
											{productId ? singleProducts.find((p) => String(p.id) === productId)?.code ?? '—' : '—'}
										{:else}
											{selectedGroup?.name ?? '—'}
										{/if}
									</dd>
								</div>
								{#if mode === 'separating' && selectedGroup}
									<div class="flex items-center justify-between">
										<dt class="text-muted-foreground">Products</dt>
										<dd class="font-medium">{selectedGroup.products.length}</dd>
									</div>
								{/if}
								<div class="flex items-center justify-between">
									<dt class="text-muted-foreground">Target Qty</dt>
									<dd class="font-semibold tabular-nums">{quantity.toLocaleString()}</dd>
								</div>
							</dl>
						</div>
					</div>

					<!-- Actions -->
					<div class="rounded-lg border bg-card p-4">
						<p class="mb-3 text-center text-xs text-muted-foreground">
							{#if mode === 'separating' && selectedGroup}
								1 WO for {selectedGroup.products.length} products
							{:else}
								1 Work Order will be created
							{/if}
						</p>
						<div class="flex flex-col gap-2">
							<Button type="submit" class="w-full" disabled={!isReady}>
								<Stamp class="mr-2 h-4 w-4" />
								Create Work Order
							</Button>
							<Button variant="outline" href="/planner/work-orders" class="w-full">Cancel</Button>
						</div>
					</div>
				</div>
			</div>
		</div>
	</form>
</div>
