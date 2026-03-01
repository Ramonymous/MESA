<script lang="ts">
	import { enhance } from '$app/forms';
	import PageHeader from '$lib/components/page-header.svelte';
	import StatusBadge from '$lib/components/status-badge.svelte';
	import * as Card from '$lib/components/ui/card';
	import * as Table from '$lib/components/ui/table';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Plus, Filter, X } from 'lucide-svelte';
	import type { PageData } from './$types';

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

<div class="flex flex-1 flex-col gap-4 p-4 md:p-6">
	<div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
		<div>
			<h2 class="text-lg font-semibold tracking-tight">Work Orders</h2>
			<p class="text-sm text-muted-foreground">{data.workOrders.length} orders</p>
		</div>
		<div class="flex flex-wrap gap-2">
			<Button variant="outline" size="sm" onclick={() => (showFilters = !showFilters)}>
				<Filter class="mr-2 h-4 w-4" />
				{showFilters ? 'Hide' : 'Show'} Filters
			</Button>
		</div>
	</div>

	<div class="flex flex-wrap gap-2">
		<a href="/planner/work-orders/new/blanking">
			<Button variant="secondary" size="sm">
				<Plus class="mr-2 h-4 w-4" />
				+ Blanking
			</Button>
		</a>
		<a href="/planner/work-orders/new/stamping">
			<Button variant="secondary" size="sm">
				<Plus class="mr-2 h-4 w-4" />
				+ Stamping
			</Button>
		</a>
		<a href="/planner/work-orders/new/welding">
			<Button variant="secondary" size="sm">
				<Plus class="mr-2 h-4 w-4" />
				+ Welding
			</Button>
		</a>
	</div>

	{#if showFilters}
		<Card.Root>
			<Card.Content class="pt-6">
				<div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
					<div class="space-y-2">
						<label class="text-xs font-medium text-muted-foreground" for="search">Search</label>
						<Input id="search" type="text" bind:value={searchQuery} placeholder="WO number..." />
					</div>
					<div class="space-y-2">
						<label class="text-xs font-medium text-muted-foreground" for="type">Type</label>
						<select
							id="type"
							bind:value={filterType}
							class="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
						>
							<option value="">All Types</option>
							{#each TYPES as t}
								<option value={t}>{t}</option>
							{/each}
						</select>
					</div>
					<div class="space-y-2">
						<label class="text-xs font-medium text-muted-foreground" for="status">Status</label>
						<select
							id="status"
							bind:value={filterStatus}
							class="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
						>
							<option value="">All Statuses</option>
							{#each STATUSES as s}
								<option value={s}>{s}</option>
							{/each}
						</select>
					</div>
					<div class="space-y-2">
						<label class="text-xs font-medium text-muted-foreground" for="dateFrom">Date From</label
						>
						<Input id="dateFrom" type="date" bind:value={dateFrom} />
					</div>
					<div class="space-y-2">
						<label class="text-xs font-medium text-muted-foreground" for="dateTo">Date To</label>
						<Input id="dateTo" type="date" bind:value={dateTo} />
					</div>
				</div>
				<div class="mt-4 flex gap-2">
					<Button onclick={applyFilters}>Apply Filters</Button>
					<Button variant="outline" onclick={clearFilters}>
						<X class="mr-2 h-4 w-4" />
						Clear
					</Button>
				</div>
			</Card.Content>
		</Card.Root>
	{/if}

	<Card.Root>
		<Table.Root>
			<Table.Header>
				<Table.Row>
					<Table.Head class="font-medium">WO Number</Table.Head>
					<Table.Head class="font-medium">Type</Table.Head>
					<Table.Head class="font-medium">Product/Group</Table.Head>
					<Table.Head class="font-medium">Qty</Table.Head>
					<Table.Head class="font-medium">Progress</Table.Head>
					<Table.Head class="font-medium">Scheduled</Table.Head>
					<Table.Head class="font-medium">Status</Table.Head>
					<Table.Head class="font-medium">Created</Table.Head>
					<Table.Head class="text-right font-medium">Actions</Table.Head>
				</Table.Row>
			</Table.Header>
			<Table.Body>
				{#each data.workOrders as wo}
					<Table.Row>
						<Table.Cell class="font-mono font-medium">
							<a href="/planner/work-orders/{wo.id}" class="text-primary hover:underline"
								>{wo.wo_number}</a
							>
						</Table.Cell>
						<Table.Cell><StatusBadge status={wo.type} /></Table.Cell>
						<Table.Cell class="font-mono text-xs"
							>{wo.product_code ?? wo.group_name ?? '—'}</Table.Cell
						>
						<Table.Cell>{wo.quantity.toLocaleString()}</Table.Cell>
						<Table.Cell>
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
						</Table.Cell>
						<Table.Cell class="text-muted-foreground">{wo.scheduled_date}</Table.Cell>
						<Table.Cell><StatusBadge status={wo.status} /></Table.Cell>
						<Table.Cell class="text-muted-foreground">{wo.created_at}</Table.Cell>
						<Table.Cell class="text-right">
							{#if wo.status === 'DRAFT'}
								<form method="POST" action="?/cancel" use:enhance class="inline">
									<input type="hidden" name="id" value={wo.id} />
									<Button
										variant="ghost"
										size="sm"
										onclick={(e) => {
											if (!confirm('Cancel this work order?')) e.preventDefault();
										}}
									>
										Cancel
									</Button>
								</form>
							{/if}
						</Table.Cell>
					</Table.Row>
				{:else}
					<Table.Row>
						<Table.Cell colspan={9} class="h-24 text-center text-muted-foreground">
							{#if data.filters.search || data.filters.status || data.filters.type || data.filters.dateFrom || data.filters.dateTo}
								No work orders match your filters.
							{:else}
								No work orders found.
							{/if}
						</Table.Cell>
					</Table.Row>
				{/each}
			</Table.Body>
		</Table.Root>
	</Card.Root>
</div>
