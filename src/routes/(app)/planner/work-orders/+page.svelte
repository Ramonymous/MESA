<script lang="ts">
	import { enhance } from '$app/forms';
	import PageHeader from '$lib/components/page-header.svelte';
	import StatusBadge from '$lib/components/status-badge.svelte';

	type WorkOrder = {
		id: number;
		wo_number: string;
		type: string;
		status: string;
		quantity: number;
		scheduled_date: string;
		created_at: string;
		product_code: string | null;
		product_category: string | null;
		group_name: string | null;
		created_by_name: string;
		totalOk?: number;
		progress?: number;
	};

	type Filters = {
		search: string;
		status: string;
		type: string;
		dateFrom: string;
		dateTo: string;
	};

	let { data }: { data: { user: any; workOrders: WorkOrder[]; filters: Filters } } = $props();

	let filterStatus = $state(data.filters.status || '');
	let filterType = $state(data.filters.type || '');
	let searchQuery = $state(data.filters.search || '');
	let dateFrom = $state(data.filters.dateFrom || '');
	let dateTo = $state(data.filters.dateTo || '');
	let showFilters = $state(false);

	function applyFilters() {
		const params = new URLSearchParams();
		if (searchQuery) params.set('search', searchQuery);
		if (filterStatus) params.set('status', filterStatus);
		if (filterType) params.set('type', filterType);
		if (dateFrom) params.set('dateFrom', dateFrom);
		if (dateTo) params.set('dateTo', dateTo);
		window.location.href = `?${params.toString()}`;
	}

	function clearFilters() {
		window.location.href = '/planner/work-orders';
	}

	const STATUSES = ['DRAFT', 'CONFIRMING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'];
	const TYPES = ['BLANKING', 'STAMPING', 'WELDING'];
</script>

<PageHeader breadcrumbs={[{ label: 'Planner' }, { label: 'Work Orders' }]} />

<div class="flex flex-1 flex-col gap-4 p-4">
	<div class="flex items-center justify-between">
		<div>
			<h2 class="text-lg font-semibold">Work Orders</h2>
			<p class="text-sm text-muted-foreground">{data.workOrders.length} orders</p>
		</div>
		<div class="flex gap-2">
			<a
				href="/planner/work-orders/blanking"
				class="rounded-md border bg-blue-50 px-3 py-2 text-sm font-medium text-blue-700 hover:bg-blue-100"
			>
				+ Blanking
			</a>
			<a
				href="/planner/work-orders/stamping"
				class="rounded-md border bg-green-50 px-3 py-2 text-sm font-medium text-green-700 hover:bg-green-100"
			>
				+ Stamping
			</a>
			<a
				href="/planner/work-orders/welding"
				class="rounded-md border bg-orange-50 px-3 py-2 text-sm font-medium text-orange-700 hover:bg-orange-100"
			>
				+ Welding
			</a>
			<button
				onclick={() => (showFilters = !showFilters)}
				class="rounded-md border px-3 py-2 text-sm hover:bg-muted"
			>
				{showFilters ? 'Hide' : 'Show'} Filters
			</button>
		</div>
	</div>

	{#if showFilters}
		<div class="rounded-lg border bg-card p-4">
			<div class="grid grid-cols-1 gap-4 md:grid-cols-5">
				<div>
					<label class="text-xs font-medium text-muted-foreground">Search</label>
					<input
						type="text"
						bind:value={searchQuery}
						placeholder="WO number..."
						class="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
					/>
				</div>
				<div>
					<label class="text-xs font-medium text-muted-foreground">Type</label>
					<select
						bind:value={filterType}
						class="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
					>
						<option value="">All Types</option>
						{#each TYPES as t}
							<option value={t}>{t}</option>
						{/each}
					</select>
				</div>
				<div>
					<label class="text-xs font-medium text-muted-foreground">Status</label>
					<select
						bind:value={filterStatus}
						class="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
					>
						<option value="">All Statuses</option>
						{#each STATUSES as s}
							<option value={s}>{s}</option>
						{/each}
					</select>
				</div>
				<div>
					<label class="text-xs font-medium text-muted-foreground">Date From</label>
					<input
						type="date"
						bind:value={dateFrom}
						class="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
					/>
				</div>
				<div>
					<label class="text-xs font-medium text-muted-foreground">Date To</label>
					<input
						type="date"
						bind:value={dateTo}
						class="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
					/>
				</div>
			</div>
			<div class="mt-4 flex gap-2">
				<button
					onclick={applyFilters}
					class="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
				>
					Apply Filters
				</button>
				<button onclick={clearFilters} class="rounded-md border px-4 py-2 text-sm hover:bg-muted">
					Clear
				</button>
			</div>
		</div>
	{/if}

	<div class="overflow-x-auto rounded-lg border">
		<table class="w-full text-sm">
			<thead>
				<tr class="border-b bg-muted/50">
					<th class="px-3 py-3 text-left font-medium">WO Number</th>
					<th class="px-3 py-3 text-left font-medium">Type</th>
					<th class="px-3 py-3 text-left font-medium">Product/Group</th>
					<th class="px-3 py-3 text-left font-medium">Qty</th>
					<th class="px-3 py-3 text-left font-medium">Progress</th>
					<th class="px-3 py-3 text-left font-medium">Scheduled</th>
					<th class="px-3 py-3 text-left font-medium">Status</th>
					<th class="px-3 py-3 text-left font-medium">Created</th>
					<th class="px-3 py-3 text-right font-medium">Actions</th>
				</tr>
			</thead>
			<tbody>
				{#each data.workOrders as wo}
					<tr class="border-b last:border-0 hover:bg-muted/30">
						<td class="px-3 py-3">
							<a href="/planner/work-orders/{wo.id}" class="font-mono text-blue-600 hover:underline"
								>{wo.wo_number}</a
							>
						</td>
						<td class="px-3 py-3"><StatusBadge status={wo.type} /></td>
						<td class="px-3 py-3 font-mono text-xs">{wo.product_code ?? wo.group_name ?? '—'}</td>
						<td class="px-3 py-3">{wo.quantity.toLocaleString()}</td>
						<td class="px-3 py-3">
							{#if wo.status === 'IN_PROGRESS' || wo.status === 'COMPLETED'}
								<div class="flex items-center gap-2">
									<div class="h-2 w-16 overflow-hidden rounded-full bg-muted">
										<div
											class="h-full {wo.progress === 100 ? 'bg-green-500' : 'bg-blue-500'}"
											style="width: {wo.progress}%"
										></div>
									</div>
									<span class="text-xs text-muted-foreground">{wo.progress}%</span>
								</div>
							{:else}
								<span class="text-xs text-muted-foreground">—</span>
							{/if}
						</td>
						<td class="px-3 py-3 text-muted-foreground">{wo.scheduled_date}</td>
						<td class="px-3 py-3"><StatusBadge status={wo.status} /></td>
						<td class="px-3 py-3 text-muted-foreground">{wo.created_at}</td>
						<td class="px-3 py-3 text-right">
							{#if wo.status === 'DRAFT'}
								<form method="POST" action="?/cancel" use:enhance class="inline">
									<input type="hidden" name="id" value={wo.id} />
									<button
										type="submit"
										onclick={(e) => {
											if (!confirm('Cancel this work order?')) e.preventDefault();
										}}
										class="text-xs text-red-600 hover:underline">Cancel</button
									>
								</form>
							{/if}
						</td>
					</tr>
				{:else}
					<tr>
						<td colspan="9" class="px-4 py-8 text-center text-muted-foreground">
							{#if data.filters.search || data.filters.status || data.filters.type || data.filters.dateFrom || data.filters.dateTo}
								No work orders match your filters.
							{:else}
								No work orders found.
							{/if}
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</div>
