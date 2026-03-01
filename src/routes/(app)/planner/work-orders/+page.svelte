<script lang="ts">
	import { enhance } from '$app/forms';
	import PageHeader from '$lib/components/page-header.svelte';
	import StatusBadge from '$lib/components/status-badge.svelte';
	import * as Table from '$lib/components/ui/table';
	import * as AlertDialog from '$lib/components/ui/alert-dialog';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Combobox } from '$lib/components/ui/combobox';
	import {
		Plus,
		X,
		ClipboardList,
		Scissors,
		Stamp,
		Flame,
		Search,
		SlidersHorizontal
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

	// svelte-ignore state_referenced_locally
	let filterStatus = $state(data.filters.status || '');
	// svelte-ignore state_referenced_locally
	let filterType = $state(data.filters.type || '');
	// svelte-ignore state_referenced_locally
	let searchQuery = $state(data.filters.search || '');
	// svelte-ignore state_referenced_locally
	let dateFrom = $state(data.filters.dateFrom || '');
	// svelte-ignore state_referenced_locally
	let dateTo = $state(data.filters.dateTo || '');
	let showFilters = $state(false);
	let cancelWoId: number | null = $state(null);

	const totalCount = $derived(data.workOrders.length);
	const draftCount = $derived(data.workOrders.filter((w) => w.status === 'DRAFT').length);
	const inProgressCount = $derived(
		data.workOrders.filter((w) => w.status === 'IN_PROGRESS').length
	);
	const completedCount = $derived(data.workOrders.filter((w) => w.status === 'COMPLETED').length);

	const hasActiveFilters = $derived(
		!!(
			data.filters.search ||
			data.filters.status ||
			data.filters.type ||
			data.filters.dateFrom ||
			data.filters.dateTo
		)
	);

	const STATUSES = ['DRAFT', 'CONFIRMING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'];
	const TYPES = ['BLANKING', 'STAMPING', 'WELDING'];

	const typeOptions = TYPES.map((t) => ({ value: t, label: t }));
	const statusOptions = STATUSES.map((s) => ({ value: s, label: s }));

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
</script>

<svelte:head>
	<title>Work Orders - MESA</title>
</svelte:head>

<PageHeader breadcrumbs={[{ label: 'Planner' }, { label: 'Work Orders' }]} />

<div class="flex flex-1 flex-col gap-4 p-4 md:p-6">
	<!-- Stats + Actions -->
	<div class="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
		<div class="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:gap-4">
			<div class="flex items-center gap-3 rounded-lg border bg-card p-3">
				<div class="rounded-md bg-primary/10 p-2">
					<ClipboardList class="h-4 w-4 text-primary" />
				</div>
				<div>
					<p class="text-xl leading-none font-bold">{totalCount}</p>
					<p class="text-[11px] text-muted-foreground">Total</p>
				</div>
			</div>
			<div class="flex items-center gap-3 rounded-lg border bg-card p-3">
				<div class="rounded-md bg-amber-500/10 p-2">
					<Scissors class="h-4 w-4 text-amber-600" />
				</div>
				<div>
					<p class="text-xl leading-none font-bold">{draftCount}</p>
					<p class="text-[11px] text-muted-foreground">Draft</p>
				</div>
			</div>
			<div class="flex items-center gap-3 rounded-lg border bg-card p-3">
				<div class="rounded-md bg-blue-500/10 p-2">
					<Stamp class="h-4 w-4 text-blue-600" />
				</div>
				<div>
					<p class="text-xl leading-none font-bold">{inProgressCount}</p>
					<p class="text-[11px] text-muted-foreground">In Progress</p>
				</div>
			</div>
			<div class="flex items-center gap-3 rounded-lg border bg-card p-3">
				<div class="rounded-md bg-green-500/10 p-2">
					<Flame class="h-4 w-4 text-green-600" />
				</div>
				<div>
					<p class="text-xl leading-none font-bold">{completedCount}</p>
					<p class="text-[11px] text-muted-foreground">Completed</p>
				</div>
			</div>
		</div>

		<div class="flex flex-wrap gap-2">
			<Button size="sm" href="/planner/work-orders/blanking">
				<Plus class="mr-1.5 h-4 w-4" />
				Blanking
			</Button>
			<Button size="sm" href="/planner/work-orders/stamping">
				<Plus class="mr-1.5 h-4 w-4" />
				Stamping
			</Button>
			<Button size="sm" href="/planner/work-orders/welding">
				<Plus class="mr-1.5 h-4 w-4" />
				Welding
			</Button>
		</div>
	</div>

	<!-- Toolbar: Search + Filter Toggle -->
	<div class="flex flex-wrap items-center gap-2">
		<div class="relative flex-1 sm:max-w-xs">
			<Search class="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
			<Input
				type="text"
				bind:value={searchQuery}
				placeholder="Search WO number..."
				class="pl-9"
				onkeydown={(e) => {
					if (e.key === 'Enter') applyFilters();
				}}
			/>
		</div>
		<Button
			variant={showFilters || hasActiveFilters ? 'secondary' : 'outline'}
			size="sm"
			onclick={() => (showFilters = !showFilters)}
		>
			<SlidersHorizontal class="mr-2 h-4 w-4" />
			Filters
			{#if hasActiveFilters}
				<span
					class="ml-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground"
				>
					{[
						data.filters.status,
						data.filters.type,
						data.filters.dateFrom,
						data.filters.dateTo
					].filter(Boolean).length}
				</span>
			{/if}
		</Button>
		{#if hasActiveFilters}
			<Button variant="ghost" size="sm" onclick={clearFilters}>
				<X class="mr-1 h-4 w-4" />
				Clear
			</Button>
		{/if}
	</div>

	{#if showFilters}
		<div class="rounded-lg border bg-card p-4">
			<div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
				<div class="space-y-1.5">
					<label class="text-xs font-medium text-muted-foreground" for="filterType">Type</label>
					<Combobox
						id="filterType"
						options={typeOptions}
						bind:value={filterType}
						placeholder="All Types"
					/>
				</div>
				<div class="space-y-1.5">
					<label class="text-xs font-medium text-muted-foreground" for="filterStatus">Status</label>
					<Combobox
						id="filterStatus"
						options={statusOptions}
						bind:value={filterStatus}
						placeholder="All Statuses"
					/>
				</div>
				<div class="space-y-1.5">
					<label class="text-xs font-medium text-muted-foreground" for="dateFrom">From</label>
					<Input id="dateFrom" type="date" bind:value={dateFrom} />
				</div>
				<div class="space-y-1.5">
					<label class="text-xs font-medium text-muted-foreground" for="dateTo">To</label>
					<Input id="dateTo" type="date" bind:value={dateTo} />
				</div>
			</div>
			<div class="mt-3 flex justify-end">
				<Button size="sm" onclick={applyFilters}>Apply Filters</Button>
			</div>
		</div>
	{/if}

	<!-- Table -->
	<div class="rounded-lg border bg-card">
		<Table.Root>
			<Table.Header>
				<Table.Row>
					<Table.Head>WO Number</Table.Head>
					<Table.Head>Type</Table.Head>
					<Table.Head>Product/Group</Table.Head>
					<Table.Head class="text-right">Qty</Table.Head>
					<Table.Head>Progress</Table.Head>
					<Table.Head>Scheduled</Table.Head>
					<Table.Head>Status</Table.Head>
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
						<Table.Cell class="text-right tabular-nums">{wo.quantity.toLocaleString()}</Table.Cell>
						<Table.Cell>
							{#if wo.status === 'IN_PROGRESS' || wo.status === 'COMPLETED'}
								<div class="flex items-center gap-2">
									<div class="h-1.5 w-14 overflow-hidden rounded-full bg-muted">
										<div
											class="h-full rounded-full transition-all {wo.progress === 100
												? 'bg-green-500'
												: 'bg-blue-500'}"
											style="width: {wo.progress}%"
										></div>
									</div>
									<span class="text-xs text-muted-foreground tabular-nums">{wo.progress}%</span>
								</div>
							{:else}
								<span class="text-xs text-muted-foreground">—</span>
							{/if}
						</Table.Cell>
						<Table.Cell class="text-muted-foreground">{wo.scheduled_date}</Table.Cell>
						<Table.Cell><StatusBadge status={wo.status} /></Table.Cell>
						<Table.Cell class="text-right">
							{#if wo.status === 'DRAFT'}
								<Button
									variant="ghost"
									size="sm"
									class="h-7 text-xs text-destructive hover:text-destructive"
									onclick={() => (cancelWoId = wo.id)}
								>
									Cancel
								</Button>
							{/if}
						</Table.Cell>
					</Table.Row>
				{:else}
					<Table.Row>
						<Table.Cell colspan={8} class="h-32 text-center">
							<div class="flex flex-col items-center gap-2 text-muted-foreground">
								<ClipboardList class="h-8 w-8 opacity-40" />
								{#if hasActiveFilters}
									<p>No work orders match your filters.</p>
									<Button variant="link" size="sm" onclick={clearFilters}>Clear filters</Button>
								{:else}
									<p>No work orders found.</p>
									<p class="text-xs">Create a new work order to get started.</p>
								{/if}
							</div>
						</Table.Cell>
					</Table.Row>
				{/each}
			</Table.Body>
		</Table.Root>
	</div>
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
