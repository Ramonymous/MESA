<script lang="ts">
	import { enhance } from '$app/forms';
	import PageHeader from '$lib/components/page-header.svelte';
	import StatusBadge from '$lib/components/status-badge.svelte';
	import * as Card from '$lib/components/ui/card';
	import * as Table from '$lib/components/ui/table';
	import * as AlertDialog from '$lib/components/ui/alert-dialog';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import {
		Plus,
		Filter,
		X,
		ClipboardList,
		Scissors,
		Stamp,
		Flame,
		Search
	} from '@lucide/svelte';
	import { toast } from 'svelte-sonner';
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
	let cancelWoId: number | null = $state(null);

	const totalCount = $derived(data.workOrders.length);
	const draftCount = $derived(data.workOrders.filter((w) => w.status === 'DRAFT').length);
	const inProgressCount = $derived(data.workOrders.filter((w) => w.status === 'IN_PROGRESS').length);
	const completedCount = $derived(data.workOrders.filter((w) => w.status === 'COMPLETED').length);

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
	<!-- Stat Cards -->
	<div class="grid grid-cols-2 gap-4 lg:grid-cols-4">
		<Card.Root>
			<Card.Content class="flex items-center gap-4 p-4">
				<div class="rounded-lg bg-primary/10 p-2.5">
					<ClipboardList class="h-5 w-5 text-primary" />
				</div>
				<div>
					<p class="text-2xl font-bold">{totalCount}</p>
					<p class="text-xs text-muted-foreground">Total WOs</p>
				</div>
			</Card.Content>
		</Card.Root>
		<Card.Root>
			<Card.Content class="flex items-center gap-4 p-4">
				<div class="rounded-lg bg-amber-500/10 p-2.5">
					<Scissors class="h-5 w-5 text-amber-600" />
				</div>
				<div>
					<p class="text-2xl font-bold">{draftCount}</p>
					<p class="text-xs text-muted-foreground">Draft</p>
				</div>
			</Card.Content>
		</Card.Root>
		<Card.Root>
			<Card.Content class="flex items-center gap-4 p-4">
				<div class="rounded-lg bg-blue-500/10 p-2.5">
					<Stamp class="h-5 w-5 text-blue-600" />
				</div>
				<div>
					<p class="text-2xl font-bold">{inProgressCount}</p>
					<p class="text-xs text-muted-foreground">In Progress</p>
				</div>
			</Card.Content>
		</Card.Root>
		<Card.Root>
			<Card.Content class="flex items-center gap-4 p-4">
				<div class="rounded-lg bg-green-500/10 p-2.5">
					<Flame class="h-5 w-5 text-green-600" />
				</div>
				<div>
					<p class="text-2xl font-bold">{completedCount}</p>
					<p class="text-xs text-muted-foreground">Completed</p>
				</div>
			</Card.Content>
		</Card.Root>
	</div>

	<!-- Actions Row -->
	<div class="flex flex-wrap items-center justify-between gap-3">
		<div class="flex flex-wrap gap-2">
			<Button variant="secondary" size="sm" href="/planner/work-orders/new/blanking">
				<Plus class="mr-1.5 h-4 w-4" />
				Blanking
			</Button>
			<Button variant="secondary" size="sm" href="/planner/work-orders/new/stamping">
				<Plus class="mr-1.5 h-4 w-4" />
				Stamping
			</Button>
			<Button variant="secondary" size="sm" href="/planner/work-orders/new/welding">
				<Plus class="mr-1.5 h-4 w-4" />
				Welding
			</Button>
		</div>
		<Button variant="outline" size="sm" onclick={() => (showFilters = !showFilters)}>
			<Filter class="mr-2 h-4 w-4" />
			{showFilters ? 'Hide' : 'Show'} Filters
		</Button>
	</div>

	{#if showFilters}
		<Card.Root>
			<Card.Content class="pt-6">
				<div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
					<div class="space-y-2">
						<label class="text-xs font-medium text-muted-foreground" for="search">Search</label>
						<div class="relative">
							<Search
								class="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
							/>
							<Input
								id="search"
								type="text"
								bind:value={searchQuery}
								placeholder="WO number..."
								class="pl-9"
							/>
						</div>
					</div>
					<div class="space-y-2">
						<label class="text-xs font-medium text-muted-foreground" for="type">Type</label>
						<select
							id="type"
							bind:value={filterType}
							class="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] dark:focus-visible:border-indigo-500/40 dark:focus-visible:ring-indigo-500/20 dark:focus-visible:shadow-[0_0_15px_-3px_rgba(99,102,241,0.3)] transition-[color,box-shadow]"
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
							class="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] dark:focus-visible:border-indigo-500/40 dark:focus-visible:ring-indigo-500/20 dark:focus-visible:shadow-[0_0_15px_-3px_rgba(99,102,241,0.3)] transition-[color,box-shadow]"
						>
							<option value="">All Statuses</option>
							{#each STATUSES as s}
								<option value={s}>{s}</option>
							{/each}
						</select>
					</div>
					<div class="space-y-2">
						<label class="text-xs font-medium text-muted-foreground" for="dateFrom"
							>Date From</label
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

	<!-- Table -->
	<Card.Root>
		<Card.Content class="p-0">
			<Table.Root>
				<Table.Header>
					<Table.Row>
						<Table.Head>WO Number</Table.Head>
						<Table.Head>Type</Table.Head>
						<Table.Head>Product/Group</Table.Head>
						<Table.Head>Qty</Table.Head>
						<Table.Head>Progress</Table.Head>
						<Table.Head>Scheduled</Table.Head>
						<Table.Head>Status</Table.Head>
						<Table.Head>Created</Table.Head>
						<Table.Head class="text-right">Actions</Table.Head>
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
									<Button
										variant="ghost"
										size="sm"
										class="text-destructive hover:text-destructive"
										onclick={() => (cancelWoId = wo.id)}
									>
										Cancel
									</Button>
								{/if}
							</Table.Cell>
						</Table.Row>
					{:else}
						<Table.Row>
							<Table.Cell colspan={9} class="h-24 text-center">
								<div class="flex flex-col items-center gap-2 text-muted-foreground">
									<ClipboardList class="h-8 w-8 opacity-40" />
									{#if data.filters.search || data.filters.status || data.filters.type || data.filters.dateFrom || data.filters.dateTo}
										<p>No work orders match your filters.</p>
									{:else}
										<p>No work orders found.</p>
									{/if}
								</div>
							</Table.Cell>
						</Table.Row>
					{/each}
				</Table.Body>
			</Table.Root>
		</Card.Content>
	</Card.Root>
</div>

<AlertDialog.Root
	open={cancelWoId !== null}
	onOpenChange={(open) => {
		if (!open) cancelWoId = null;
	}}
>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>Cancel Work Order</AlertDialog.Title>
			<AlertDialog.Description>
				Are you sure you want to cancel this work order? This action cannot be undone.
			</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel>No, keep it</AlertDialog.Cancel>
			<form
				method="POST"
				action="?/cancel"
				use:enhance={() => {
					return async ({ result, update }) => {
						cancelWoId = null;
						if (result.type === 'success') {
							toast.success('Work order cancelled');
						}
						await update();
					};
				}}
			>
				<input type="hidden" name="id" value={cancelWoId} />
				<AlertDialog.Action type="submit">Yes, cancel it</AlertDialog.Action>
			</form>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
