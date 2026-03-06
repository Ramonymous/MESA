<script lang="ts">
	import PageHeader from '$lib/components/page-header.svelte';
	import StatusBadge from '$lib/components/status-badge.svelte';
	import * as Card from '$lib/components/ui/card';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { goto } from '$app/navigation';
	import {
		Search,
		Package,
		Scissors,
		Wrench,
		Box,
		Truck,
		Factory,
		ArrowDownToLine,
		CircleDot,
		Warehouse,
		User
	} from '@lucide/svelte';
	import type { PageData } from './$types';
	import type { TimelineStep } from './+page.server';

	let { data }: { data: PageData } = $props();

	let lotInput = $state('');

	function submitByLot() {
		if (!lotInput.trim()) return;
		goto(`?lot=${encodeURIComponent(lotInput.trim())}`, { keepFocus: true });
	}

	function traceLot(lotNumber: string) {
		goto(`?lot=${encodeURIComponent(lotNumber)}`, { keepFocus: true });
	}

	function getStepIcon(type: TimelineStep['type']) {
		switch (type) {
			case 'shipment':
				return Truck;
			case 'pc_store':
				return Warehouse;
			case 'line_store':
				return Box;
			case 'split':
				return Scissors;
			case 'work_order':
				return Factory;
			case 'issue':
				return ArrowDownToLine;
			case 'raw_material':
				return CircleDot;
			case 'repair':
				return Wrench;
			default:
				return Package;
		}
	}

	function getStepColor(type: TimelineStep['type']) {
		switch (type) {
			case 'shipment':
				return 'bg-emerald-500';
			case 'pc_store':
				return 'bg-blue-500';
			case 'line_store':
				return 'bg-indigo-500';
			case 'split':
				return 'bg-purple-500';
			case 'work_order':
				return 'bg-orange-500';
			case 'issue':
				return 'bg-slate-400';
			case 'raw_material':
				return 'bg-green-600';
			case 'repair':
				return 'bg-amber-500';
			default:
				return 'bg-gray-500';
		}
	}

	function getStepLabel(type: TimelineStep['type']) {
		switch (type) {
			case 'shipment':
				return 'Delivery';
			case 'pc_store':
				return 'PC Store Acceptance';
			case 'line_store':
				return 'Line Store Acceptance';
			case 'split':
				return 'Label Split';
			case 'work_order':
				return 'Production';
			case 'issue':
				return 'Material Issued';
			case 'raw_material':
				return 'Raw Material Received';
			case 'repair':
				return 'Repair';
			default:
				return type;
		}
	}
</script>

<svelte:head>
	<title>Traceability - MESA</title>
</svelte:head>

<PageHeader breadcrumbs={[{ label: 'Admin' }, { label: 'Traceability' }]} />

<div class="flex flex-1 flex-col gap-6 p-4 md:p-6">
	<!-- Search -->
	<Card.Root>
		<Card.Header>
			<div class="space-y-1">
				<Card.Title class="flex items-center gap-2 text-base">
					<Search class="h-4 w-4" />
					Traceability Search
				</Card.Title>
				<Card.Description>
					Trace finished goods from delivery back to raw material receipt
				</Card.Description>
			</div>
		</Card.Header>
		<Card.Content>
			<form
				onsubmit={(e) => {
					e.preventDefault();
					submitByLot();
				}}
				class="flex gap-2"
			>
				<Input
					type="text"
					bind:value={lotInput}
					placeholder="Enter finished goods lot number"
					class="max-w-md font-mono"
				/>
				<Button type="submit">
					<Search class="mr-2 h-4 w-4" />
					Trace
				</Button>
			</form>
		</Card.Content>
	</Card.Root>

	<!-- Error -->
	{#if data.error}
		<Card.Root class="border-destructive">
			<Card.Content class="pt-6">
				<p class="text-destructive">{data.error}</p>
			</Card.Content>
		</Card.Root>
	{/if}

	<!-- Timeline Results -->
	{#if data.results.length > 0}
		{#each data.results as result}
			<Card.Root>
				<Card.Header class="bg-muted/50">
					<div class="space-y-1">
						<Card.Title class="flex items-center gap-3 text-base">
							<Package class="h-4 w-4" />
							<span class="font-mono">{result.lot_number}</span>
							<StatusBadge status={result.product_category} />
						</Card.Title>
						<Card.Description>
							{result.product_code} &middot; Qty: {result.quantity}
						</Card.Description>
					</div>
				</Card.Header>

				<Card.Content class="pt-6">
					{#if result.timeline.length === 0}
						<p class="text-sm text-muted-foreground">No trace data available for this lot.</p>
					{:else}
						<div class="relative">
							{#each result.timeline as step, i}
								{@const Icon = getStepIcon(step.type)}
								{@const color = getStepColor(step.type)}
								{@const isLast = i === result.timeline.length - 1}

								<div class="relative flex gap-4 {isLast ? '' : 'pb-8'}">
									<!-- Vertical line -->
									{#if !isLast}
										<div class="absolute top-[36px] bottom-0 left-[17px] w-0.5 bg-border"></div>
									{/if}

									<!-- Icon dot -->
									<div
										class="relative z-10 flex h-[35px] w-[35px] shrink-0 items-center justify-center rounded-full text-white {color}"
									>
										<Icon class="h-4 w-4" />
									</div>

									<!-- Content -->
									<div class="min-w-0 flex-1 pt-0.5">
										<div class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
											<span class="text-sm font-semibold">{getStepLabel(step.type)}</span>
											{#if step.date}
												<span class="text-xs text-muted-foreground">{step.date}</span>
											{/if}
										</div>

										<div class="mt-1.5 rounded-lg border bg-muted/30 p-3 text-sm">
											<!-- Lot & product info -->
											<div class="flex flex-wrap items-center gap-x-4 gap-y-1">
												{#if step.lot_number !== result.lot_number}
													<button
														class="font-mono text-xs text-blue-600 hover:underline"
														onclick={() => traceLot(step.lot_number)}
													>
														{step.lot_number}
													</button>
												{:else}
													<span class="font-mono text-xs">{step.lot_number}</span>
												{/if}
												<span class="font-mono text-xs text-muted-foreground"
													>{step.product_code}</span
												>
												<StatusBadge status={step.product_category} />
												<span class="text-xs">
													Qty: <span class="font-medium">{step.quantity}</span>
												</span>
											</div>

											<!-- Type-specific details -->
											{#if step.type === 'shipment'}
												<div class="mt-2 flex flex-wrap items-center gap-3 text-xs">
													<span>
														Shipment: <span class="font-mono font-medium"
															>{step.details.shipment_number}</span
														>
													</span>
												</div>
											{:else if step.type === 'pc_store' || step.type === 'line_store'}
												<div class="mt-2 flex flex-wrap items-center gap-3 text-xs">
													{#if step.details.scanned_by}
														<span class="flex items-center gap-1 text-muted-foreground">
															<User class="h-3 w-3" />
															Scanned: {step.details.scanned_by}
														</span>
													{/if}
													{#if step.details.confirmed_by}
														<span class="flex items-center gap-1 text-muted-foreground">
															<User class="h-3 w-3" />
															Confirmed: {step.details.confirmed_by}
														</span>
													{/if}
												</div>
											{:else if step.type === 'split'}
												<div class="mt-2 text-xs text-muted-foreground">
													Split from:
													<button
														class="font-mono text-blue-600 hover:underline"
														onclick={() => traceLot(String(step.details.parent_lot ?? ''))}
													>
														{step.details.parent_lot}
													</button>
												</div>
											{:else if step.type === 'work_order'}
												<div class="mt-2 flex flex-wrap items-center gap-3 text-xs">
													<span>
														WO: <span class="font-mono font-medium">{step.details.wo_number}</span>
													</span>
													<StatusBadge status={String(step.details.wo_type ?? '')} />
													<span
														class="rounded bg-slate-100 px-1.5 py-0.5 font-medium dark:bg-slate-800"
													>
														Shift {step.details.shift}
													</span>
													{#if step.details.recorded_by}
														<span class="flex items-center gap-1 text-muted-foreground">
															<User class="h-3 w-3" />
															{step.details.recorded_by}
														</span>
													{/if}
												</div>
												<div class="mt-1.5 flex gap-3 text-xs">
													<span class="text-green-700 dark:text-green-400"
														>OK: {step.details.quantity_ok}</span
													>
													{#if Number(step.details.quantity_repair) > 0}
														<span class="text-amber-600 dark:text-amber-400"
															>Repair: {step.details.quantity_repair}</span
														>
													{/if}
													{#if Number(step.details.quantity_ng) > 0}
														<span class="text-red-600 dark:text-red-400"
															>NG: {step.details.quantity_ng}</span
														>
														{#if step.details.ng_reason}
															<span class="text-muted-foreground">({step.details.ng_reason})</span>
														{/if}
													{/if}
												</div>
											{:else if step.type === 'repair'}
												<div class="mt-2 flex flex-wrap items-center gap-3 text-xs">
													<span
														class="rounded bg-amber-100 px-1.5 py-0.5 font-medium text-amber-800 dark:bg-amber-900 dark:text-amber-200"
													>
														Shift {step.details.shift}
													</span>
													{#if step.details.recorded_by}
														<span class="flex items-center gap-1 text-muted-foreground">
															<User class="h-3 w-3" />
															{step.details.recorded_by}
														</span>
													{/if}
												</div>
												<div class="mt-1.5 flex gap-3 text-xs">
													{#if step.details.quantity_ok}
														<span class="text-green-700 dark:text-green-400"
															>OK: {step.details.quantity_ok}</span
														>
													{/if}
													{#if step.details.quantity_ng}
														<span class="text-red-600 dark:text-red-400"
															>NG: {step.details.quantity_ng}</span
														>
														{#if step.details.ng_reason}
															<span class="text-muted-foreground">({step.details.ng_reason})</span>
														{/if}
													{/if}
												</div>
											{:else if step.type === 'issue'}
												<div class="mt-2 flex flex-wrap items-center gap-3 text-xs">
													<span class="text-muted-foreground"
														>Issued to WO:
														<span class="font-mono">{step.details.wo_number}</span></span
													>
													{#if step.details.issued_by}
														<span class="flex items-center gap-1 text-muted-foreground">
															<User class="h-3 w-3" />
															Issued: {step.details.issued_by}
														</span>
													{/if}
													{#if step.details.confirmed_by}
														<span class="flex items-center gap-1 text-muted-foreground">
															<User class="h-3 w-3" />
															Confirmed: {step.details.confirmed_by}
														</span>
													{/if}
												</div>
											{:else if step.type === 'raw_material'}
												<div class="mt-2 flex flex-wrap gap-3 text-xs">
													{#if step.details.supplier}
														<span
															>Supplier: <span class="font-medium">{step.details.supplier}</span
															></span
														>
													{/if}
													{#if step.details.supplier_lot_number}
														<span
															>Supplier Lot: <span class="font-mono"
																>{step.details.supplier_lot_number}</span
															></span
														>
													{/if}
												</div>
												{#if step.details.specs}
													<div class="mt-1 text-xs text-muted-foreground">
														{step.details.specs}
														{#if step.details.weight_per_sheet}
															&middot; {step.details.weight_per_sheet}kg/sheet
														{/if}
														{#if step.details.qty_per_sheet}
															&middot; {step.details.qty_per_sheet}pcs/sheet
														{/if}
													</div>
												{/if}
											{/if}
										</div>
									</div>
								</div>
							{/each}
						</div>
					{/if}
				</Card.Content>
			</Card.Root>
		{/each}
	{/if}

	<!-- Recent FG Lots -->
	{#if data.results.length === 0 && !data.error}
		<Card.Root>
			<Card.Header>
				<div class="space-y-1">
					<Card.Title class="flex items-center gap-2 text-base">
						<Package class="h-4 w-4" />
						Finished Goods Lots
					</Card.Title>
					<Card.Description>Click any lot to trace its full journey</Card.Description>
				</div>
			</Card.Header>
			<Card.Content>
				<div class="overflow-x-auto">
					<table class="w-full text-sm">
						<thead>
							<tr class="border-b bg-muted/50">
								<th class="px-3 py-2 text-left font-medium">Lot Number</th>
								<th class="px-3 py-2 text-left font-medium">Product</th>
								<th class="px-3 py-2 text-left font-medium">Source</th>
								<th class="px-3 py-2 text-right font-medium">Qty</th>
								<th class="px-3 py-2 text-left font-medium">Date</th>
							</tr>
						</thead>
						<tbody>
							{#each data.recentLots as lot}
								<tr
									class="cursor-pointer border-b hover:bg-muted/30"
									onclick={() => traceLot(lot.lot_number)}
								>
									<td class="px-3 py-2 font-mono text-xs text-blue-600">{lot.lot_number}</td>
									<td class="px-3 py-2 font-mono text-xs">{lot.product_code}</td>
									<td class="px-3 py-2"><StatusBadge status={lot.source} /></td>
									<td class="px-3 py-2 text-right font-medium">{lot.quantity}</td>
									<td class="px-3 py-2 text-muted-foreground">{lot.received_date ?? '—'}</td>
								</tr>
							{:else}
								<tr>
									<td colspan="5" class="px-3 py-6 text-center text-muted-foreground">
										No finished goods lots found.
									</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			</Card.Content>
		</Card.Root>
	{/if}
</div>
