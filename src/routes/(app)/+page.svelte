<script lang="ts">
	import PageHeader from '$lib/components/page-header.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	const user = $derived(data.user);
	const stats = $derived(data.stats ?? {});
</script>

<PageHeader breadcrumbs={[{ label: 'Dashboard' }]} />

<div class="flex flex-1 flex-col gap-6 p-4">
	<div>
		<h1 class="text-2xl font-bold">Welcome, {user.name}</h1>
		<p class="text-muted-foreground">Role: {user.role}</p>
	</div>

	<div class="grid grid-cols-2 gap-4 md:grid-cols-4">
		{#if 'draft_wo' in stats}
			<a href={user.role === 'PLANNER' ? '/planner/work-orders' : '/mpc/issues'} class="rounded-lg border p-4 hover:bg-muted/50 transition-colors">
				<p class="text-3xl font-bold">{stats.draft_wo}</p>
				<p class="text-sm text-muted-foreground">Draft Work Orders</p>
			</a>
		{/if}
		{#if 'inprogress_wo' in stats}
			<a href={user.role === 'PLANNER' ? '/planner/work-orders' : '/stamping/work-orders'} class="rounded-lg border p-4 hover:bg-muted/50 transition-colors">
				<p class="text-3xl font-bold text-blue-600">{stats.inprogress_wo}</p>
				<p class="text-sm text-muted-foreground">In Progress WO</p>
			</a>
		{/if}
		{#if 'pending_repairs' in stats}
			<a href="/stamping/repairs" class="rounded-lg border p-4 hover:bg-muted/50 transition-colors">
				<p class="text-3xl font-bold text-amber-600">{stats.pending_repairs}</p>
				<p class="text-sm text-muted-foreground">Pending Repairs</p>
			</a>
		{/if}
		{#if 'pending_scan' in stats}
			<a href="/inventory/scan" class="rounded-lg border p-4 hover:bg-muted/50 transition-colors">
				<p class="text-3xl font-bold text-yellow-600">{stats.pending_scan}</p>
				<p class="text-sm text-muted-foreground">Pending Scans</p>
			</a>
		{/if}
		{#if 'active_store' in stats}
			<a href="/inventory/store" class="rounded-lg border p-4 hover:bg-muted/50 transition-colors">
				<p class="text-3xl font-bold text-green-600">{stats.active_store}</p>
				<p class="text-sm text-muted-foreground">LINE Store Lots</p>
			</a>
		{/if}
		{#if 'pc_store' in stats}
			<a href="/delivery/store" class="rounded-lg border p-4 hover:bg-muted/50 transition-colors">
				<p class="text-3xl font-bold text-emerald-600">{stats.pc_store}</p>
				<p class="text-sm text-muted-foreground">PC Store Lots</p>
			</a>
		{/if}
		{#if 'draft_shipments' in stats}
			<a href="/delivery/shipments" class="rounded-lg border p-4 hover:bg-muted/50 transition-colors">
				<p class="text-3xl font-bold text-purple-600">{stats.draft_shipments}</p>
				<p class="text-sm text-muted-foreground">Draft Shipments</p>
			</a>
		{/if}
	</div>
</div>
