<script lang="ts">
	import PageHeader from '$lib/components/page-header.svelte';
	import StatusBadge from '$lib/components/status-badge.svelte';
	import * as Card from '$lib/components/ui/card';
	import * as Table from '$lib/components/ui/table';
	import * as Dialog from '$lib/components/ui/dialog';
	import {
		ClipboardList,
		PackageOpen,
		ListOrdered,
		BarChart3,
		CheckCircle,
		AlertTriangle,
		XCircle,
		Activity,
		Printer
	} from '@lucide/svelte';
	import { printPlannedLabels } from '$lib/utils/print';
	import Button from '$lib/components/ui/button/button.svelte';
	import { toast } from 'svelte-sonner';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	const wo = $derived(data.wo);

	let showPrintDialog = $state(false);
	let printing = $state(false);

	const totalRepairEvaluated = $derived(
		data.outputs.reduce(
			(s, o) => s + (o.repair_status === 'COMPLETED' ? o.final_ok - o.quantity_ok : 0),
			0
		)
	);
	const totalNgEvaluated = $derived(
		data.outputs.reduce(
			(s, o) => s + (o.repair_status === 'COMPLETED' ? o.final_ng - o.quantity_ng : 0),
			0
		)
	);
</script>

<svelte:head>
	<title>{wo.wo_number} - MESA</title>
</svelte:head>

<PageHeader
	breadcrumbs={[
		{ label: 'Planner' },
		{ label: 'Work Orders', href: '/planner/work-orders' },
		{ label: wo.wo_number }
	]}
/>

<div class="flex flex-1 flex-col gap-6 p-4">
	<!-- WO Info Header -->
	<Card.Root>
		<Card.Header>
			<div class="flex items-start justify-between">
				<div>
					<Card.Title class="font-mono text-2xl">{wo.wo_number}</Card.Title>
					<Card.Description>Created by {wo.created_by_name} on {wo.created_at}</Card.Description>
				</div>
				<StatusBadge status={wo.status} />
			</div>
		</Card.Header>
		<Card.Content>
			<div class="grid grid-cols-2 gap-4 md:grid-cols-4">
				<div class="rounded-lg bg-muted/50 p-4">
					<p class="text-sm text-muted-foreground">Type</p>
					<p class="text-lg font-semibold"><StatusBadge status={wo.type} /></p>
				</div>
				<div class="rounded-lg bg-muted/50 p-4">
					<p class="text-sm text-muted-foreground">Product/Group</p>
					<p class="font-mono font-semibold">{wo.product_code ?? wo.group_name ?? '—'}</p>
				</div>
				<div class="rounded-lg bg-muted/50 p-4">
					<p class="text-sm text-muted-foreground">Target Qty</p>
					<p class="text-lg font-semibold">{wo.quantity.toLocaleString()}</p>
				</div>
				<div class="rounded-lg bg-muted/50 p-4">
					<p class="text-sm text-muted-foreground">Scheduled</p>
					<p class="font-semibold">{wo.scheduled_date}</p>
				</div>
			</div>

			{#if wo.type === 'WELDING'}
				{@const plannedCount = data.plannedLots.length}
				{@const issuedCount = data.issues.length}
				<div class="mt-4 rounded-lg border border-blue-200 bg-blue-50 p-4">
					<p class="text-sm font-medium text-blue-800">WELDING Work Order</p>
					<p class="text-sm text-blue-600">
						{plannedCount} planned lot(s) generated • {issuedCount} lot(s) issued
					</p>
				</div>
			{/if}
		</Card.Content>
	</Card.Root>

	<!-- Progress Section -->
	{#if wo.status !== 'DRAFT' && wo.status !== 'CANCELLED'}
		<Card.Root>
			<Card.Header>
				<Card.Title class="flex items-center gap-2">
					<BarChart3 class="h-4 w-4" />
					Production Progress
				</Card.Title>
			</Card.Header>
			<Card.Content>
				<div class="mb-4">
					<div class="mb-1 flex justify-between text-sm">
						<span>Progress</span>
						<span class="font-medium">{data.summary.progress}%</span>
					</div>
					<div class="h-4 w-full overflow-hidden rounded-full bg-muted">
						<div
							class="h-full transition-all {data.summary.progress === 100
								? 'bg-green-500'
								: 'bg-blue-500'}"
							style="width: {data.summary.progress}%"
						></div>
					</div>
				</div>
				<div class="grid grid-cols-4 gap-4 text-center">
					<div class="rounded-lg border p-3">
						<div class="mx-auto mb-1 w-fit rounded-full bg-green-500/10 p-1.5">
							<CheckCircle class="h-4 w-4 text-green-600" />
						</div>
						<p class="text-2xl font-bold text-green-600">
							{data.summary.totalOk.toLocaleString()}
						</p>
						<p class="text-xs text-muted-foreground">OK</p>
					</div>
					<div class="rounded-lg border p-3">
						<div class="mx-auto mb-1 w-fit rounded-full bg-amber-500/10 p-1.5">
							<AlertTriangle class="h-4 w-4 text-amber-600" />
						</div>
						<p class="text-2xl font-bold text-amber-600">
							{data.summary.totalRepair.toLocaleString()}
						</p>
						<p class="text-xs text-muted-foreground">Repair</p>
					</div>
					<div class="rounded-lg border p-3">
						<div class="mx-auto mb-1 w-fit rounded-full bg-red-500/10 p-1.5">
							<XCircle class="h-4 w-4 text-red-600" />
						</div>
						<p class="text-2xl font-bold text-red-600">
							{data.summary.totalNg.toLocaleString()}
						</p>
						<p class="text-xs text-muted-foreground">NG</p>
					</div>
					<div class="rounded-lg border p-3">
						<div class="mx-auto mb-1 w-fit rounded-full bg-primary/10 p-1.5">
							<Activity class="h-4 w-4 text-primary" />
						</div>
						<p class="text-2xl font-bold">{data.summary.totalOutput.toLocaleString()}</p>
						<p class="text-xs text-muted-foreground">Total</p>
					</div>
				</div>
				{#if totalRepairEvaluated > 0 || totalNgEvaluated > 0}
					<div class="mt-4 rounded-lg border border-blue-200 bg-blue-50 p-3">
						<p class="text-sm font-medium text-blue-800">Repair Evaluation Results</p>
						<p class="text-sm text-blue-600">
							Evaluated: OK {totalRepairEvaluated} / NG {totalNgEvaluated}
							{#if data.summary.totalRepair + data.summary.totalNg > totalRepairEvaluated + totalNgEvaluated}
								<span class="ml-2 text-orange-600">
									(Pending: {data.summary.totalRepair +
										data.summary.totalNg -
										(totalRepairEvaluated + totalNgEvaluated)})
								</span>
							{/if}
						</p>
					</div>
				{/if}
			</Card.Content>
		</Card.Root>
	{/if}

	<!-- Material Issues -->
	<Card.Root>
		<Card.Header>
			<Card.Title class="flex items-center gap-2">
				<PackageOpen class="h-4 w-4" />
				Material Issues
			</Card.Title>
			<Card.Description>Materials issued to this work order</Card.Description>
		</Card.Header>
		<Card.Content class="p-0">
			<Table.Root>
				<Table.Header>
					<Table.Row>
						<Table.Head>Lot Number</Table.Head>
						<Table.Head>Product</Table.Head>
						<Table.Head>Category</Table.Head>
						<Table.Head class="text-right">Qty</Table.Head>
						<Table.Head>Status</Table.Head>
						<Table.Head>Issued At</Table.Head>
					</Table.Row>
				</Table.Header>
				<Table.Body>
					{#each data.issues as issue}
						<Table.Row>
							<Table.Cell class="font-mono text-xs">{issue.lot_number}</Table.Cell>
							<Table.Cell class="font-mono text-xs">{issue.product_code}</Table.Cell>
							<Table.Cell><StatusBadge status={issue.category} /></Table.Cell>
							<Table.Cell class="text-right">{issue.quantity.toLocaleString()}</Table.Cell>
							<Table.Cell><StatusBadge status={issue.status} /></Table.Cell>
							<Table.Cell class="text-muted-foreground">{issue.issued_at}</Table.Cell>
						</Table.Row>
					{:else}
						<Table.Row>
							<Table.Cell colspan={6} class="h-24 text-center">
								<div class="flex flex-col items-center gap-2 text-muted-foreground">
									<PackageOpen class="h-8 w-8 opacity-40" />
									<p>No materials issued yet.</p>
								</div>
							</Table.Cell>
						</Table.Row>
					{/each}
				</Table.Body>
			</Table.Root>
		</Card.Content>
	</Card.Root>

	<!-- Planned Lots (WELDING only) -->
	{#if data.plannedLots.length > 0}
		<Card.Root>
			<Card.Header>
				<div class="flex items-center justify-between">
					<div>
						<Card.Title class="flex items-center gap-2">
							<ListOrdered class="h-4 w-4" />
							Planned Lots
						</Card.Title>
						<Card.Description>Pre-generated output labels for this WELDING WO</Card.Description>
					</div>
					<Button variant="outline" size="sm" onclick={() => (showPrintDialog = true)}>
						<Printer class="mr-2 h-4 w-4" />
						Print Labels
					</Button>
				</div>
			</Card.Header>
			<Card.Content class="p-0">
				<Table.Root>
					<Table.Header>
						<Table.Row>
							<Table.Head>Lot Number</Table.Head>
							<Table.Head>Product</Table.Head>
							<Table.Head class="text-right">Qty</Table.Head>
							<Table.Head>Status</Table.Head>
						</Table.Row>
					</Table.Header>
					<Table.Body>
						{#each data.plannedLots as lot}
							<Table.Row>
								<Table.Cell class="font-mono text-xs">{lot.lot_number}</Table.Cell>
								<Table.Cell class="font-mono text-xs">{lot.product_code}</Table.Cell>
								<Table.Cell class="text-right">{lot.quantity.toLocaleString()}</Table.Cell>
								<Table.Cell>
									{#if lot.is_printed}
										<span class="text-xs font-medium text-green-600">Printed</span>
									{:else}
										<span class="text-xs text-muted-foreground">Pending</span>
									{/if}
								</Table.Cell>
							</Table.Row>
						{/each}
					</Table.Body>
				</Table.Root>
			</Card.Content>
		</Card.Root>
	{/if}

	<Dialog.Root bind:open={showPrintDialog}>
		<Dialog.Content>
			<Dialog.Header>
				<Dialog.Title>Print Labels</Dialog.Title>
				<Dialog.Description>
					This will print all planned lot labels. Already printed labels will be printed again.
				</Dialog.Description>
			</Dialog.Header>
			<Dialog.Footer>
				<Button variant="outline" onclick={() => (showPrintDialog = false)}>Cancel</Button>
				<Button
					disabled={printing}
					onclick={async () => {
						showPrintDialog = false;
						printing = true;
						const result = await printPlannedLabels(wo.id);
						if (result.success) {
							toast.success('Labels printed successfully');
							window.location.reload();
						} else if (result.error) {
							toast.error(result.error);
						}
						printing = false;
					}}
				>
					{printing ? 'Printing...' : 'Print'}
				</Button>
			</Dialog.Footer>
		</Dialog.Content>
	</Dialog.Root>

	<!-- Production Outputs -->
	<Card.Root>
		<Card.Header>
			<Card.Title class="flex items-center gap-2">
				<ClipboardList class="h-4 w-4" />
				Production Outputs
			</Card.Title>
			<Card.Description>Actual production results per shift</Card.Description>
		</Card.Header>
		<Card.Content class="p-0">
			<Table.Root>
				<Table.Header>
					<Table.Row>
						<Table.Head>Output Lot</Table.Head>
						<Table.Head>Product</Table.Head>
						<Table.Head class="text-center">Shift</Table.Head>
						<Table.Head class="text-right">OK</Table.Head>
						<Table.Head class="text-right">Repair</Table.Head>
						<Table.Head class="text-right">NG</Table.Head>
						<Table.Head>Repair Status</Table.Head>
						<Table.Head>Recorded</Table.Head>
					</Table.Row>
				</Table.Header>
				<Table.Body>
					{#each data.outputs as out}
						<Table.Row>
							<Table.Cell class="font-mono text-xs">{out.lot_number}</Table.Cell>
							<Table.Cell class="font-mono text-xs">{out.product_code ?? '—'}</Table.Cell>
							<Table.Cell class="text-center">
								<span class="rounded bg-muted px-2 py-1 text-xs">{out.shift}</span>
							</Table.Cell>
							<Table.Cell class="text-right font-medium text-green-600">
								{out.final_ok.toLocaleString()}
							</Table.Cell>
							<Table.Cell class="text-right font-medium text-amber-600">
								{out.pending_repair > 0 ? out.pending_repair.toLocaleString() : '—'}
							</Table.Cell>
							<Table.Cell class="text-right font-medium text-red-600">
								{out.final_ng > 0 ? out.final_ng.toLocaleString() : '—'}
							</Table.Cell>
							<Table.Cell>
								{#if out.repair_status && out.repair_status !== 'COMPLETED'}
									<span
										class="rounded px-2 py-1 text-xs {out.repair_status === 'IN_REPAIR'
											? 'bg-blue-100 text-blue-800'
											: 'bg-yellow-100 text-yellow-800'}"
									>
										{out.repair_status}
									</span>
								{:else}
									<span class="text-muted-foreground">—</span>
								{/if}
							</Table.Cell>
							<Table.Cell class="text-muted-foreground">{out.recorded_at}</Table.Cell>
						</Table.Row>
					{:else}
						<Table.Row>
							<Table.Cell colspan={8} class="h-24 text-center">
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
</div>
