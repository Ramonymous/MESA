<script lang="ts">
	import PageHeader from '$lib/components/page-header.svelte';
	import BackgroundBeams from '$lib/components/background-beams.svelte';
	import StatusBadge from '$lib/components/status-badge.svelte';
	import * as Card from '$lib/components/ui/card';
	import { Button } from '$lib/components/ui/button';
	import { Separator } from '$lib/components/ui/separator';
	import {
		FileText,
		Package,
		ClipboardList,
		Wrench,
		ScanLine,
		Truck,
		Box,
		CircleDot,
		Factory,
		Warehouse,
		ChevronRight,
		Activity
	} from '@lucide/svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	const user = $derived(data.user);
	const stats = $derived(data.stats ?? {});
	const recentWOs = $derived(data.recentWOs ?? []);
	const flowCounts = $derived(data.flowCounts);

	const statCards = $derived(
		[
			{
				key: 'draft_wo',
				label: 'Draft WO',
				icon: FileText,
				color: 'text-slate-600',
				bg: 'bg-slate-100 dark:bg-slate-900',
				href: user.role === 'PLANNER' ? '/planner/work-orders' : '/mpc/issues',
				show: 'draft_wo' in stats
			},
			{
				key: 'inprogress_wo',
				label: 'In Progress WO',
				icon: ClipboardList,
				color: 'text-blue-600',
				bg: 'bg-blue-50 dark:bg-blue-950',
				href: user.role === 'PLANNER' ? '/planner/work-orders' : '/stamping/work-orders',
				show: 'inprogress_wo' in stats
			},
			{
				key: 'completed_wo',
				label: 'Completed WO',
				icon: Factory,
				color: 'text-green-600',
				bg: 'bg-green-50 dark:bg-green-950',
				href: user.role === 'PLANNER' ? '/planner/work-orders' : '#',
				show: 'completed_wo' in stats
			},
			{
				key: 'pending_repairs',
				label: 'Pending Repairs',
				icon: Wrench,
				color: 'text-amber-600',
				bg: 'bg-amber-50 dark:bg-amber-950',
				href: '/stamping/repairs',
				show: 'pending_repairs' in stats
			},
			{
				key: 'pending_scan',
				label: 'Pending Scans',
				icon: ScanLine,
				color: 'text-yellow-600',
				bg: 'bg-yellow-50 dark:bg-yellow-950',
				href: '/inventory/scan',
				show: 'pending_scan' in stats
			},
			{
				key: 'active_store',
				label: 'LINE Store',
				icon: Box,
				color: 'text-indigo-600',
				bg: 'bg-indigo-50 dark:bg-indigo-950',
				href: '/inventory/store',
				show: 'active_store' in stats
			},
			{
				key: 'pc_store',
				label: 'PC Store',
				icon: Warehouse,
				color: 'text-emerald-600',
				bg: 'bg-emerald-50 dark:bg-emerald-950',
				href: '/delivery/store',
				show: 'pc_store' in stats
			},
			{
				key: 'draft_shipments',
				label: 'Draft Shipments',
				icon: Truck,
				color: 'text-purple-600',
				bg: 'bg-purple-50 dark:bg-purple-950',
				href: '/delivery/shipments',
				show: 'draft_shipments' in stats
			}
		].filter((c) => c.show)
	);

	const flowSteps = $derived(
		flowCounts
			? [
					{
						label: 'Raw Materials',
						count: flowCounts.raw_materials,
						icon: CircleDot,
						color: 'text-green-600',
						bg: 'bg-green-500'
					},
					{
						label: 'Work Orders',
						count: flowCounts.work_orders,
						icon: Factory,
						color: 'text-orange-600',
						bg: 'bg-orange-500'
					},
					{
						label: 'LINE Store',
						count: flowCounts.line_store,
						icon: Box,
						color: 'text-indigo-600',
						bg: 'bg-indigo-500'
					},
					{
						label: 'PC Store',
						count: flowCounts.pc_store,
						icon: Warehouse,
						color: 'text-blue-600',
						bg: 'bg-blue-500'
					},
					{
						label: 'Shipped',
						count: flowCounts.shipped,
						icon: Truck,
						color: 'text-emerald-600',
						bg: 'bg-emerald-500'
					}
				]
			: []
	);
</script>

<svelte:head>
	<title>Dashboard - MESA</title>
</svelte:head>

<PageHeader breadcrumbs={[{ label: 'Dashboard' }]} />

<div class="relative flex flex-1 flex-col gap-6 p-4 md:p-6">
	<div class="hidden dark:block">
		<BackgroundBeams />
	</div>
	<!-- Greeting -->
	<div>
		<h1 class="text-2xl font-bold tracking-tight">Welcome back, {user.name}</h1>
		<p class="mt-1 text-sm text-muted-foreground">
			{user.role === 'ADMIN' ? 'Administrator Dashboard' : `Role: ${user.role}`}
		</p>
	</div>

	<!-- Stat Cards -->
	<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
		{#each statCards as card}
			<a href={card.href}>
				<Card.Root
					class="transition-all hover:border-primary/50 hover:shadow-md dark:hover:border-indigo-500/30 dark:hover:shadow-[0_0_25px_-5px_rgba(99,102,241,0.15)]"
				>
					<Card.Content class="flex items-center gap-4 p-4">
						<div class="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg {card.bg}">
							<card.icon class="h-5 w-5 {card.color}" />
						</div>
						<div class="min-w-0">
							<p class="text-2xl font-bold tabular-nums {card.color}">{stats[card.key]}</p>
							<p class="truncate text-xs text-muted-foreground">{card.label}</p>
						</div>
					</Card.Content>
				</Card.Root>
			</a>
		{/each}
	</div>

	<!-- Production Flow (ADMIN/PLANNER only) -->
	{#if flowSteps.length > 0}
		<Card.Root>
			<Card.Header class="pb-3">
				<Card.Title class="flex items-center gap-2 text-base">
					<Activity class="h-4 w-4" />
					Production Flow
				</Card.Title>
			</Card.Header>
			<Card.Content>
				<div class="flex items-center justify-between gap-2 overflow-x-auto py-2">
					{#each flowSteps as step, i}
						<div class="flex min-w-0 flex-1 flex-col items-center gap-2 text-center">
							<div
								class="flex h-14 w-14 items-center justify-center rounded-full text-white {step.bg}"
							>
								<step.icon class="h-6 w-6" />
							</div>
							<div>
								<p class="text-lg font-bold tabular-nums {step.color}">{step.count}</p>
								<p class="text-xs text-muted-foreground">{step.label}</p>
							</div>
						</div>
						{#if i < flowSteps.length - 1}
							<ChevronRight class="h-5 w-5 shrink-0 text-muted-foreground/40" />
						{/if}
					{/each}
				</div>
			</Card.Content>
		</Card.Root>
	{/if}

	<div class="grid gap-4 lg:grid-cols-3">
		<!-- Recent Work Orders -->
		<Card.Root class="lg:col-span-2">
			<Card.Header class="pb-3">
				<Card.Title class="flex items-center gap-2 text-base">
					<ClipboardList class="h-4 w-4" />
					Recent Work Orders
				</Card.Title>
			</Card.Header>
			<Card.Content>
				{#if recentWOs.length > 0}
					<div class="space-y-1">
						{#each recentWOs as wo}
							<div
								class="flex items-center justify-between rounded-md px-3 py-2 text-sm hover:bg-muted/50"
							>
								<div class="flex items-center gap-3">
									<div class="flex flex-col gap-0.5">
										<span class="font-mono text-xs font-medium">{wo.wo_number}</span>
										{#if wo.product_code}
											<span class="text-xs text-muted-foreground">{wo.product_code}</span>
										{/if}
									</div>
								</div>
								<div class="flex items-center gap-3">
									<StatusBadge status={wo.type} />
									<StatusBadge status={wo.status} />
									<span class="w-14 text-right text-xs text-muted-foreground tabular-nums"
										>x{wo.quantity}</span
									>
								</div>
							</div>
						{/each}
					</div>
				{:else}
					<p class="py-6 text-center text-sm text-muted-foreground">No work orders yet.</p>
				{/if}
			</Card.Content>
		</Card.Root>

		<!-- Quick Actions -->
		<Card.Root>
			<Card.Header class="pb-3">
				<Card.Title class="text-base">Quick Actions</Card.Title>
			</Card.Header>
			<Card.Content class="grid gap-2">
				{#if user.role === 'PLANNER' || user.role === 'ADMIN'}
					<a href="/planner/work-orders/new/blanking">
						<Button variant="outline" class="w-full justify-start">
							<FileText class="mr-2 h-4 w-4" />
							Create Blanking WO
						</Button>
					</a>
					<a href="/planner/work-orders/new/stamping">
						<Button variant="outline" class="w-full justify-start">
							<Package class="mr-2 h-4 w-4" />
							Create Stamping WO
						</Button>
					</a>
					<a href="/planner/work-orders/new/welding">
						<Button variant="outline" class="w-full justify-start">
							<Wrench class="mr-2 h-4 w-4" />
							Create Welding WO
						</Button>
					</a>
				{/if}
				{#if user.role === 'MPC' || user.role === 'ADMIN'}
					<a href="/mpc/receive">
						<Button variant="outline" class="w-full justify-start">
							<ScanLine class="mr-2 h-4 w-4" />
							Receive Material
						</Button>
					</a>
				{/if}
				{#if user.role === 'INVENTORY' || user.role === 'ADMIN'}
					<a href="/inventory/scan">
						<Button variant="outline" class="w-full justify-start">
							<ScanLine class="mr-2 h-4 w-4" />
							Scan to LINE Store
						</Button>
					</a>
				{/if}
				{#if user.role === 'DELIVERY' || user.role === 'ADMIN'}
					<a href="/delivery/scan">
						<Button variant="outline" class="w-full justify-start">
							<ScanLine class="mr-2 h-4 w-4" />
							Scan to PC Store
						</Button>
					</a>
					<a href="/delivery/shipments">
						<Button variant="outline" class="w-full justify-start">
							<Truck class="mr-2 h-4 w-4" />
							Manage Shipments
						</Button>
					</a>
				{/if}
				{#if user.role === 'ADMIN'}
					<Separator class="my-1" />
					<a href="/admin/traceability">
						<Button variant="outline" class="w-full justify-start">
							<Activity class="mr-2 h-4 w-4" />
							Traceability
						</Button>
					</a>
				{/if}
			</Card.Content>
		</Card.Root>
	</div>
</div>
