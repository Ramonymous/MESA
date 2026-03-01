<script lang="ts">
	import PageHeader from '$lib/components/page-header.svelte';
	import * as Card from '$lib/components/ui/card';
	import { Button } from '$lib/components/ui/button';
	import {
		FileText,
		Package,
		ClipboardList,
		Wrench,
		ScanLine,
		Truck,
		Box,
		ArrowRight
	} from '@lucide/svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	const user = $derived(data.user);
	const stats = $derived(data.stats ?? {});

	const statCards = $derived(
		[
			{
				key: 'draft_wo',
				label: 'Draft Work Orders',
				icon: FileText,
				color: 'text-slate-600',
				href: user.role === 'PLANNER' ? '/planner/work-orders' : '/mpc/issues',
				show: 'draft_wo' in stats
			},
			{
				key: 'inprogress_wo',
				label: 'In Progress WO',
				icon: ClipboardList,
				color: 'text-blue-600',
				href: user.role === 'PLANNER' ? '/planner/work-orders' : '/stamping/work-orders',
				show: 'inprogress_wo' in stats
			},
			{
				key: 'pending_repairs',
				label: 'Pending Repairs',
				icon: Wrench,
				color: 'text-amber-600',
				href: '/stamping/repairs',
				show: 'pending_repairs' in stats
			},
			{
				key: 'pending_scan',
				label: 'Pending Scans',
				icon: ScanLine,
				color: 'text-yellow-600',
				href: '/inventory/scan',
				show: 'pending_scan' in stats
			},
			{
				key: 'active_store',
				label: 'LINE Store Lots',
				icon: Box,
				color: 'text-green-600',
				href: '/inventory/store',
				show: 'active_store' in stats
			},
			{
				key: 'pc_store',
				label: 'PC Store Lots',
				icon: Package,
				color: 'text-emerald-600',
				href: '/delivery/store',
				show: 'pc_store' in stats
			},
			{
				key: 'draft_shipments',
				label: 'Draft Shipments',
				icon: Truck,
				color: 'text-purple-600',
				href: '/delivery/shipments',
				show: 'draft_shipments' in stats
			}
		].filter((c) => c.show)
	);
</script>

<PageHeader breadcrumbs={[{ label: 'Dashboard' }]} />

<div class="flex flex-1 flex-col gap-6 p-4 md:p-6">
	<div class="flex flex-col gap-2">
		<h1 class="text-2xl font-bold tracking-tight">Welcome back, {user.name}</h1>
		<p class="text-muted-foreground">
			{user.role === 'ADMIN' ? 'Administrator Dashboard' : `Role: ${user.role}`}
		</p>
	</div>

	<div class="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
		{#each statCards as card}
			<a href={card.href}>
				<Card.Root class="transition-all hover:border-primary/50 hover:shadow-md">
					<Card.Header class="flex flex-row items-center justify-between pb-2">
						<Card.Title class="text-sm font-medium text-muted-foreground">{card.label}</Card.Title>
						<card.icon class="h-4 w-4 {card.color}" />
					</Card.Header>
					<Card.Content>
						<div class="text-2xl font-bold {card.color}">{stats[card.key]}</div>
						<p class="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
							View details <ArrowRight class="h-3 w-3" />
						</p>
					</Card.Content>
				</Card.Root>
			</a>
		{/each}
	</div>

	<div class="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
		<Card.Root>
			<Card.Header>
				<Card.Title class="text-base">Quick Actions</Card.Title>
				<Card.Description>Frequently used actions</Card.Description>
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
					<a href="/delivery/shipments">
						<Button variant="outline" class="w-full justify-start">
							<Truck class="mr-2 h-4 w-4" />
							Create Shipment
						</Button>
					</a>
				{/if}
			</Card.Content>
		</Card.Root>

		<Card.Root class="md:col-span-2">
			<Card.Header>
				<Card.Title class="text-base">Getting Started</Card.Title>
				<Card.Description>System overview</Card.Description>
			</Card.Header>
			<Card.Content>
				<div class="space-y-4 text-sm">
					<div class="flex items-start gap-3">
						<div class="mt-0.5 rounded-full bg-primary/10 p-1.5">
							<Box class="h-3 w-3 text-primary" />
						</div>
						<div>
							<p class="font-medium">Raw Materials</p>
							<p class="text-muted-foreground">
								MPC receives and manages raw materials (coils, sheets, blanking)
							</p>
						</div>
					</div>
					<div class="flex items-start gap-3">
						<div class="mt-0.5 rounded-full bg-primary/10 p-1.5">
							<ClipboardList class="h-3 w-3 text-primary" />
						</div>
						<div>
							<p class="font-medium">Work Orders</p>
							<p class="text-muted-foreground">
								Planner creates work orders for Blanking, Stamping, and Welding
							</p>
						</div>
					</div>
					<div class="flex items-start gap-3">
						<div class="mt-0.5 rounded-full bg-primary/10 p-1.5">
							<Package class="h-3 w-3 text-primary" />
						</div>
						<div>
							<p class="font-medium">Production & Delivery</p>
							<p class="text-muted-foreground">
								Stamping produces parts → Inventory scans → Delivery ships to customers
							</p>
						</div>
					</div>
				</div>
			</Card.Content>
		</Card.Root>
	</div>
</div>
