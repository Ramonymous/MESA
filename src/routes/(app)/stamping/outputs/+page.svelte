<script lang="ts">
	import PageHeader from '$lib/components/page-header.svelte';
	import StatusBadge from '$lib/components/status-badge.svelte';
	import * as Card from '$lib/components/ui/card';
	import * as Table from '$lib/components/ui/table';
	import * as AlertDialog from '$lib/components/ui/alert-dialog';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import {
		ClipboardList,
		Search,
		CheckCircle,
		AlertTriangle,
		XCircle,
		Printer
	} from '@lucide/svelte';
	import { printLot } from '$lib/utils/print';
	import { toast } from 'svelte-sonner';

	let { data } = $props();

	let searchQuery = $state('');
	let printError = $state<string | null>(null);
	let showPrintError = $state(false);

	const filtered = $derived(
		searchQuery
			? data.outputs.filter((out: any) => {
					const q = searchQuery.toLowerCase();
					return (
						out.wo_number.toLowerCase().includes(q) ||
						out.lot_number.toLowerCase().includes(q) ||
						out.product_code.toLowerCase().includes(q)
					);
				})
			: data.outputs
	);

	const totalOk = $derived(data.outputs.reduce((s: number, o: any) => s + o.quantity_ok, 0));
	const totalRepair = $derived(
		data.outputs.reduce((s: number, o: any) => s + o.quantity_repair, 0)
	);
	const totalNg = $derived(data.outputs.reduce((s: number, o: any) => s + o.quantity_ng, 0));

	async function handlePrintLot(lotId: number) {
		const result = await printLot(lotId);
		if (result.success) {
			toast.success('Print job sent');
		} else {
			printError = result.error ?? 'Failed to print';
			showPrintError = true;
		}
	}
</script>

<svelte:head>
	<title>Production Outputs - MESA</title>
</svelte:head>

<PageHeader breadcrumbs={[{ label: 'Stamping' }, { label: 'Output History' }]} />

<div class="flex flex-1 flex-col gap-4 p-4">
	<!-- Stat Cards -->
	<div class="grid grid-cols-3 gap-4">
		<Card.Root>
			<Card.Content class="flex items-center gap-4 p-4">
				<div class="rounded-lg bg-green-500/10 p-2.5">
					<CheckCircle class="h-5 w-5 text-green-600" />
				</div>
				<div>
					<p class="text-2xl font-bold text-green-600">{totalOk.toLocaleString()}</p>
					<p class="text-xs text-muted-foreground">Total OK</p>
				</div>
			</Card.Content>
		</Card.Root>
		<Card.Root>
			<Card.Content class="flex items-center gap-4 p-4">
				<div class="rounded-lg bg-amber-500/10 p-2.5">
					<AlertTriangle class="h-5 w-5 text-amber-600" />
				</div>
				<div>
					<p class="text-2xl font-bold text-amber-600">{totalRepair.toLocaleString()}</p>
					<p class="text-xs text-muted-foreground">Total Repair</p>
				</div>
			</Card.Content>
		</Card.Root>
		<Card.Root>
			<Card.Content class="flex items-center gap-4 p-4">
				<div class="rounded-lg bg-red-500/10 p-2.5">
					<XCircle class="h-5 w-5 text-red-600" />
				</div>
				<div>
					<p class="text-2xl font-bold text-red-600">{totalNg.toLocaleString()}</p>
					<p class="text-xs text-muted-foreground">Total NG</p>
				</div>
			</Card.Content>
		</Card.Root>
	</div>

	<!-- Search -->
	<div class="relative">
		<Search class="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
		<Input placeholder="Search WO number, lot, product..." class="pl-9" bind:value={searchQuery} />
	</div>

	<!-- Table -->
	<Card.Root>
		<Card.Content class="p-0">
			<Table.Root>
				<Table.Header>
					<Table.Row>
						<Table.Head>Date</Table.Head>
						<Table.Head>WO Number</Table.Head>
						<Table.Head>Type</Table.Head>
						<Table.Head>Lot Number</Table.Head>
						<Table.Head>Product</Table.Head>
						<Table.Head class="text-center">Shift</Table.Head>
						<Table.Head class="text-right">OK</Table.Head>
						<Table.Head class="text-right">Repair</Table.Head>
						<Table.Head class="text-right">NG</Table.Head>
						<Table.Head class="w-10"></Table.Head>
					</Table.Row>
				</Table.Header>
				<Table.Body>
					{#each filtered as out}
						<Table.Row>
							<Table.Cell class="text-muted-foreground">{out.recorded_at}</Table.Cell>
							<Table.Cell class="font-mono text-xs">{out.wo_number}</Table.Cell>
							<Table.Cell><StatusBadge status={out.wo_type} /></Table.Cell>
							<Table.Cell class="font-mono text-xs">{out.lot_number}</Table.Cell>
							<Table.Cell>
								<div class="flex items-center gap-2">
									<StatusBadge status={out.product_category} />
									<span class="font-mono text-xs">{out.product_code}</span>
								</div>
							</Table.Cell>
							<Table.Cell class="text-center">
								<span class="rounded bg-muted px-2 py-1 text-xs">{out.shift}</span>
							</Table.Cell>
							<Table.Cell class="text-right font-medium text-green-600">
								{out.quantity_ok.toLocaleString()}
							</Table.Cell>
							<Table.Cell class="text-right text-amber-600">
								{out.quantity_repair.toLocaleString()}
							</Table.Cell>
							<Table.Cell class="text-right text-red-600">
								{out.quantity_ng.toLocaleString()}
							</Table.Cell>
							<Table.Cell>
								{#if out.lot_id}
									<Button variant="ghost" size="icon" onclick={() => handlePrintLot(out.lot_id)}>
										<Printer class="h-4 w-4" />
									</Button>
								{/if}
							</Table.Cell>
						</Table.Row>
					{:else}
						<Table.Row>
							<Table.Cell colspan={10} class="h-24 text-center">
								<div class="flex flex-col items-center gap-2 text-muted-foreground">
									<ClipboardList class="h-8 w-8 opacity-40" />
									<p>No outputs recorded yet.</p>
								</div>
							</Table.Cell>
						</Table.Row>
					{/each}
				</Table.Body>
			</Table.Root>
		</Card.Content>
	</Card.Root>

	<AlertDialog.Root open={showPrintError} onOpenChange={(open) => (showPrintError = open)}>
		<AlertDialog.Content>
			<AlertDialog.Header>
				<AlertDialog.Title>Cannot Print</AlertDialog.Title>
				<AlertDialog.Description>{printError}</AlertDialog.Description>
			</AlertDialog.Header>
			<AlertDialog.Footer>
				<AlertDialog.Action onclick={() => (showPrintError = false)}>OK</AlertDialog.Action>
			</AlertDialog.Footer>
		</AlertDialog.Content>
	</AlertDialog.Root>
</div>
