<script lang="ts">
	import { enhance } from '$app/forms';
	import PageHeader from '$lib/components/page-header.svelte';
	import StatusBadge from '$lib/components/status-badge.svelte';
	import * as Card from '$lib/components/ui/card';
	import * as Table from '$lib/components/ui/table';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Wrench, Search, Clock, Play, CheckCircle } from '@lucide/svelte';
	import { toast } from 'svelte-sonner';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	let filterStatus = $state('');
	let searchQuery = $state('');

	const filtered = $derived(
		data.repairs.filter((r) => {
			const matchStatus = filterStatus ? r.status === filterStatus : true;
			const q = searchQuery.toLowerCase();
			const matchSearch = q
				? r.wo_number.toLowerCase().includes(q) || (r.product_code ?? '').toLowerCase().includes(q)
				: true;
			return matchStatus && matchSearch;
		})
	);

	const pendingCount = $derived(data.repairs.filter((r) => r.status === 'PENDING').length);
	const inRepairCount = $derived(data.repairs.filter((r) => r.status === 'IN_REPAIR').length);
	const completedCount = $derived(data.repairs.filter((r) => r.status === 'COMPLETED').length);
</script>

<svelte:head>
	<title>Repairs - MESA</title>
</svelte:head>

<PageHeader breadcrumbs={[{ label: 'Stamping' }, { label: 'Repairs' }]} />

<div class="flex flex-1 flex-col gap-6 p-4 md:p-6">
	<!-- Stat Cards -->
	<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
		<Card.Root>
			<Card.Content class="flex items-center gap-4 p-6">
				<div class="rounded-lg bg-amber-50 p-3 dark:bg-amber-950">
					<Clock class="h-5 w-5 text-amber-600" />
				</div>
				<div>
					<p class="text-2xl font-bold tracking-tight">{pendingCount}</p>
					<p class="text-sm text-muted-foreground">Pending</p>
				</div>
			</Card.Content>
		</Card.Root>
		<Card.Root>
			<Card.Content class="flex items-center gap-4 p-6">
				<div class="rounded-lg bg-blue-50 p-3 dark:bg-blue-950">
					<Wrench class="h-5 w-5 text-blue-600" />
				</div>
				<div>
					<p class="text-2xl font-bold tracking-tight">{inRepairCount}</p>
					<p class="text-sm text-muted-foreground">In Repair</p>
				</div>
			</Card.Content>
		</Card.Root>
		<Card.Root>
			<Card.Content class="flex items-center gap-4 p-6">
				<div class="rounded-lg bg-green-50 p-3 dark:bg-green-950">
					<CheckCircle class="h-5 w-5 text-green-600" />
				</div>
				<div>
					<p class="text-2xl font-bold tracking-tight">{completedCount}</p>
					<p class="text-sm text-muted-foreground">Completed</p>
				</div>
			</Card.Content>
		</Card.Root>
	</div>

	<!-- Search + Filter -->
	<div class="flex flex-wrap items-center gap-3">
		<div class="relative flex-1">
			<Search class="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
			<Input placeholder="Search WO number, product..." class="pl-9" bind:value={searchQuery} />
		</div>
		<div class="flex gap-1.5">
			{#each [{ value: '', label: 'All' }, { value: 'PENDING', label: 'Pending' }, { value: 'IN_REPAIR', label: 'In Repair' }, { value: 'COMPLETED', label: 'Completed' }] as s}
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
						<Table.Head>Work Order</Table.Head>
						<Table.Head>Product</Table.Head>
						<Table.Head>Shift</Table.Head>
						<Table.Head>Qty In</Table.Head>
						<Table.Head>Date</Table.Head>
						<Table.Head>Status</Table.Head>
						<Table.Head class="text-right">Actions</Table.Head>
					</Table.Row>
				</Table.Header>
				<Table.Body>
					{#each filtered as r}
						<Table.Row>
							<Table.Cell>
								<a
									href="/stamping/work-orders/{r.work_order_id}"
									class="font-mono text-xs text-primary hover:underline">{r.wo_number}</a
								>
							</Table.Cell>
							<Table.Cell class="font-mono text-xs">{r.product_code ?? '—'}</Table.Cell>
							<Table.Cell>
								<span class="rounded bg-muted px-2 py-1 text-xs">{r.shift}</span>
							</Table.Cell>
							<Table.Cell>{r.quantity_in}</Table.Cell>
							<Table.Cell class="text-muted-foreground">{r.recorded_at ?? '—'}</Table.Cell>
							<Table.Cell><StatusBadge status={r.status} /></Table.Cell>
							<Table.Cell class="text-right">
								<div class="flex justify-end gap-1">
									{#if r.status === 'PENDING'}
										<form
											method="POST"
											action="?/startRepair"
											use:enhance={() => {
												return async ({ result, update }) => {
													if (result.type === 'success') {
														toast.success('Repair started');
													}
													await update();
												};
											}}
											class="inline"
										>
											<input type="hidden" name="id" value={r.id} />
											<Button variant="ghost" size="sm" type="submit">
												<Play class="mr-1.5 h-3.5 w-3.5" />
												Start
											</Button>
										</form>
									{/if}
									{#if r.status === 'IN_REPAIR'}
										<Button variant="ghost" size="sm" href="/stamping/repairs/{r.id}">
											<CheckCircle class="mr-1.5 h-3.5 w-3.5" />
											Complete
										</Button>
									{/if}
								</div>
							</Table.Cell>
						</Table.Row>
					{:else}
						<Table.Row>
							<Table.Cell colspan={7} class="h-24 text-center">
								<div class="flex flex-col items-center gap-2 text-muted-foreground">
									<Wrench class="h-8 w-8 opacity-40" />
									<p>No repairs found.</p>
								</div>
							</Table.Cell>
						</Table.Row>
					{/each}
				</Table.Body>
			</Table.Root>
		</Card.Content>
	</Card.Root>
</div>
