<script lang="ts">
	import { enhance } from '$app/forms';
	import PageHeader from '$lib/components/page-header.svelte';
	import StatusBadge from '$lib/components/status-badge.svelte';
	import * as Card from '$lib/components/ui/card';
	import * as Table from '$lib/components/ui/table';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Truck, Search, Plus, CheckCircle, Clock } from '@lucide/svelte';
	import { toast } from 'svelte-sonner';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	let filterStatus = $state('');
	let searchQuery = $state('');

	const filtered = $derived(
		data.shipments.filter((s) => {
			const matchStatus = filterStatus ? s.status === filterStatus : true;
			const q = searchQuery.toLowerCase();
			const matchSearch = q
				? s.shipment_number.toLowerCase().includes(q) ||
					(s.created_by_name ?? '').toLowerCase().includes(q)
				: true;
			return matchStatus && matchSearch;
		})
	);

	const draftCount = $derived(data.shipments.filter((s) => s.status === 'DRAFT').length);
	const confirmedCount = $derived(data.shipments.filter((s) => s.status === 'CONFIRMED').length);
	const shippedCount = $derived(data.shipments.filter((s) => s.status === 'SHIPPED').length);
</script>

<svelte:head>
	<title>Shipments - MESA</title>
</svelte:head>

<PageHeader breadcrumbs={[{ label: 'Delivery' }, { label: 'Shipments' }]} />

<div class="flex flex-1 flex-col gap-4 p-4">
	<!-- Stat Cards -->
	<div class="grid grid-cols-3 gap-4">
		<Card.Root>
			<Card.Content class="flex items-center gap-4 p-4">
				<div class="rounded-lg bg-amber-500/10 p-2.5">
					<Clock class="h-5 w-5 text-amber-600" />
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
					<CheckCircle class="h-5 w-5 text-blue-600" />
				</div>
				<div>
					<p class="text-2xl font-bold">{confirmedCount}</p>
					<p class="text-xs text-muted-foreground">Confirmed</p>
				</div>
			</Card.Content>
		</Card.Root>
		<Card.Root>
			<Card.Content class="flex items-center gap-4 p-4">
				<div class="rounded-lg bg-green-500/10 p-2.5">
					<Truck class="h-5 w-5 text-green-600" />
				</div>
				<div>
					<p class="text-2xl font-bold">{shippedCount}</p>
					<p class="text-xs text-muted-foreground">Shipped</p>
				</div>
			</Card.Content>
		</Card.Root>
	</div>

	<!-- Search + Filter + New -->
	<div class="flex flex-wrap items-center gap-3">
		<div class="relative flex-1">
			<Search class="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
			<Input placeholder="Search shipment number..." class="pl-9" bind:value={searchQuery} />
		</div>
		<div class="flex gap-1.5">
			{#each [{ value: '', label: 'All' }, { value: 'DRAFT', label: 'Draft' }, { value: 'CONFIRMED', label: 'Confirmed' }, { value: 'SHIPPED', label: 'Shipped' }] as s}
				<Button
					variant={filterStatus === s.value ? 'default' : 'outline'}
					size="sm"
					onclick={() => (filterStatus = s.value)}
				>
					{s.label}
				</Button>
			{/each}
		</div>
		<form
			method="POST"
			action="?/createShipment"
			use:enhance={() => {
				return async ({ result, update }) => {
					if (result.type === 'success') {
						toast.success('Shipment created');
					}
					await update();
				};
			}}
		>
			<Button type="submit">
				<Plus class="mr-1.5 h-4 w-4" />
				New Shipment
			</Button>
		</form>
	</div>

	<!-- Table -->
	<Card.Root>
		<Card.Content class="p-0">
			<Table.Root>
				<Table.Header>
					<Table.Row>
						<Table.Head>Shipment #</Table.Head>
						<Table.Head>Status</Table.Head>
						<Table.Head>Created By</Table.Head>
						<Table.Head>Created</Table.Head>
						<Table.Head>Shipped</Table.Head>
						<Table.Head class="text-right">Action</Table.Head>
					</Table.Row>
				</Table.Header>
				<Table.Body>
					{#each filtered as s}
						<Table.Row>
							<Table.Cell class="font-mono text-xs">
								<a href="/delivery/shipments/{s.id}" class="text-primary hover:underline"
									>{s.shipment_number}</a
								>
							</Table.Cell>
							<Table.Cell><StatusBadge status={s.status} /></Table.Cell>
							<Table.Cell>{s.created_by_name ?? '—'}</Table.Cell>
							<Table.Cell class="text-muted-foreground">{s.created_at}</Table.Cell>
							<Table.Cell class="text-muted-foreground">{s.shipped_at ?? '—'}</Table.Cell>
							<Table.Cell class="text-right">
								<Button variant="ghost" size="sm" href="/delivery/shipments/{s.id}">View</Button>
							</Table.Cell>
						</Table.Row>
					{:else}
						<Table.Row>
							<Table.Cell colspan={6} class="h-24 text-center">
								<div class="flex flex-col items-center gap-2 text-muted-foreground">
									<Truck class="h-8 w-8 opacity-40" />
									<p>No shipments yet.</p>
								</div>
							</Table.Cell>
						</Table.Row>
					{/each}
				</Table.Body>
			</Table.Root>
		</Card.Content>
	</Card.Root>
</div>
