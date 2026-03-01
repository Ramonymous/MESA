<script lang="ts">
	import PageHeader from '$lib/components/page-header.svelte';
	import StatusBadge from '$lib/components/status-badge.svelte';
	import * as Card from '$lib/components/ui/card';
	import * as Table from '$lib/components/ui/table';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { ClipboardList, Search, ArrowRight, Eye, Package } from '@lucide/svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	let filterStatus = $state('');
	let searchQuery = $state('');

	const filtered = $derived(
		data.workOrders.filter((w) => {
			const matchStatus = filterStatus ? w.status === filterStatus : true;
			const q = searchQuery.toLowerCase();
			const matchSearch = q
				? w.wo_number.toLowerCase().includes(q) ||
					(w.product_code ?? '').toLowerCase().includes(q) ||
					(w.group_name ?? '').toLowerCase().includes(q)
				: true;
			return matchStatus && matchSearch;
		})
	);

	const totalCount = $derived(data.workOrders.length);
	const draftCount = $derived(data.workOrders.filter((w) => w.status === 'DRAFT').length);
	const inProgressCount = $derived(
		data.workOrders.filter((w) => w.status === 'IN_PROGRESS').length
	);
</script>

<svelte:head>
	<title>Material Issues - MESA</title>
</svelte:head>

<PageHeader breadcrumbs={[{ label: 'MPC' }, { label: 'Issue Material' }]} />

<div class="flex flex-1 flex-col gap-4 p-4">
	<!-- Stat Cards -->
	<div class="grid grid-cols-3 gap-4">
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
					<Package class="h-5 w-5 text-amber-600" />
				</div>
				<div>
					<p class="text-2xl font-bold">{draftCount}</p>
					<p class="text-xs text-muted-foreground">Draft</p>
				</div>
			</Card.Content>
		</Card.Root>
		<Card.Root>
			<Card.Content class="flex items-center gap-4 p-4">
				<div class="rounded-lg bg-green-500/10 p-2.5">
					<ArrowRight class="h-5 w-5 text-green-600" />
				</div>
				<div>
					<p class="text-2xl font-bold">{inProgressCount}</p>
					<p class="text-xs text-muted-foreground">In Progress</p>
				</div>
			</Card.Content>
		</Card.Root>
	</div>

	<!-- Search + Filter -->
	<div class="flex flex-wrap items-center gap-3">
		<div class="relative flex-1">
			<Search class="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
			<Input
				placeholder="Search WO number, product code..."
				class="pl-9"
				bind:value={searchQuery}
			/>
		</div>
		<div class="flex gap-1.5">
			{#each [{ value: '', label: 'All' }, { value: 'DRAFT', label: 'Draft' }, { value: 'IN_PROGRESS', label: 'In Progress' }] as s}
				<Button
					variant={filterStatus === s.value ? 'default' : 'outline'}
					size="sm"
					onclick={() => (filterStatus = s.value)}
				>
					{s.label}
				</Button>
			{/each}
		</div>
	</div>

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
						<Table.Head>Scheduled</Table.Head>
						<Table.Head>Status</Table.Head>
						<Table.Head class="text-right">Action</Table.Head>
					</Table.Row>
				</Table.Header>
				<Table.Body>
					{#each filtered as wo}
						<Table.Row>
							<Table.Cell class="font-mono text-xs">{wo.wo_number}</Table.Cell>
							<Table.Cell>{wo.type}</Table.Cell>
							<Table.Cell class="font-mono text-xs"
								>{wo.product_code ?? wo.group_name ?? '—'}</Table.Cell
							>
							<Table.Cell>{wo.quantity}</Table.Cell>
							<Table.Cell class="text-muted-foreground">{wo.scheduled_date}</Table.Cell>
							<Table.Cell><StatusBadge status={wo.status} /></Table.Cell>
							<Table.Cell class="text-right">
								{#if wo.status === 'DRAFT'}
									<Button variant="ghost" size="sm" href="/mpc/issues/{wo.id}">
										<Package class="mr-1.5 h-3.5 w-3.5" />
										Manage
									</Button>
								{:else if wo.status === 'IN_PROGRESS' || wo.status === 'COMPLETED'}
									<Button variant="ghost" size="sm" href="/mpc/issues/{wo.id}">
										<Eye class="mr-1.5 h-3.5 w-3.5" />
										View
									</Button>
								{/if}
							</Table.Cell>
						</Table.Row>
					{:else}
						<Table.Row>
							<Table.Cell colspan={7} class="h-24 text-center">
								<div class="flex flex-col items-center gap-2 text-muted-foreground">
									<ClipboardList class="h-8 w-8 opacity-40" />
									<p>No work orders found.</p>
								</div>
							</Table.Cell>
						</Table.Row>
					{/each}
				</Table.Body>
			</Table.Root>
		</Card.Content>
	</Card.Root>
</div>
