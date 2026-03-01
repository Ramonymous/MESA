<script lang="ts">
	import { enhance } from '$app/forms';
	import PageHeader from '$lib/components/page-header.svelte';
	import StatusBadge from '$lib/components/status-badge.svelte';
	import * as Card from '$lib/components/ui/card';
	import * as Table from '$lib/components/ui/table';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import { ClipboardList, Stamp } from '@lucide/svelte';
	import { toast } from 'svelte-sonner';
	import type { PageData, ActionData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	const wo = $derived(data.wo);
	const isSeparating = $derived(!!wo.group_id && data.groupProducts.length > 0);
	const totalOk = $derived(data.outputs.reduce((s, o) => s + o.quantity_ok, 0));
</script>

<PageHeader
	breadcrumbs={[
		{ label: 'Stamping' },
		{ label: 'Work Orders', href: '/stamping/work-orders' },
		{ label: wo.wo_number }
	]}
/>

<div class="flex flex-1 flex-col gap-6 p-4">
	<!-- WO Info -->
	<Card.Root>
		<Card.Header>
			<div class="flex items-center justify-between">
				<div>
					<Card.Title class="font-mono text-xl">{wo.wo_number}</Card.Title>
					<Card.Description>
						{wo.type} · {wo.product_code ?? wo.group_name ?? '—'}
					</Card.Description>
				</div>
				<StatusBadge status={wo.status} />
			</div>
		</Card.Header>
		<Card.Content>
			<div class="grid grid-cols-2 gap-4 text-sm md:grid-cols-4">
				<div class="rounded-lg bg-muted/50 p-3">
					<p class="text-muted-foreground">Type</p>
					<p class="font-semibold">{wo.type}</p>
				</div>
				<div class="rounded-lg bg-muted/50 p-3">
					<p class="text-muted-foreground">Product/Group</p>
					<p class="font-mono font-semibold">{wo.product_code ?? wo.group_name ?? '—'}</p>
				</div>
				<div class="rounded-lg bg-muted/50 p-3">
					<p class="text-muted-foreground">Target Qty</p>
					<p class="font-semibold">{wo.quantity}</p>
				</div>
				<div class="rounded-lg bg-muted/50 p-3">
					<p class="text-muted-foreground">Achieved OK</p>
					<p class="font-semibold text-green-600">{totalOk}</p>
				</div>
			</div>
			{#if isSeparating}
				<div class="mt-4 border-t pt-4">
					<p class="mb-2 text-xs text-muted-foreground">Products in group:</p>
					<div class="flex flex-wrap gap-2">
						{#each data.groupProducts as p}
							<StatusBadge status={p.category ?? 'SINGLE_PARTS'} />
							<span class="font-mono text-xs">{p.code}</span>
						{/each}
					</div>
				</div>
			{/if}
		</Card.Content>
	</Card.Root>

	<!-- Record Output Form -->
	{#if wo.status === 'IN_PROGRESS' || wo.status === 'DRAFT'}
		<Card.Root>
			<Card.Header>
				<Card.Title class="flex items-center gap-2">
					<Stamp class="h-4 w-4" />
					Record Output
				</Card.Title>
			</Card.Header>
			<Card.Content>
				{#if form?.error}
					<div class="mb-3 rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
						{form.error}
					</div>
				{/if}
				<form
					method="POST"
					action="?/recordOutput"
					use:enhance={() => {
						return async ({ result, update }) => {
							if (result.type === 'success') {
								toast.success('Output recorded successfully');
							}
							await update();
						};
					}}
					class="space-y-4"
				>
					<input type="hidden" name="is_separating" value={isSeparating ? 'true' : 'false'} />

					{#if isSeparating}
						<div class="max-w-xs space-y-1.5">
							<Label for="shift-sep">Shift</Label>
							<select
								id="shift-sep"
								name="shift"
								required
								class="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] dark:focus-visible:border-indigo-500/40 dark:focus-visible:ring-indigo-500/20 dark:focus-visible:shadow-[0_0_15px_-3px_rgba(99,102,241,0.3)] transition-[color,box-shadow]"
							>
								<option value="">Select shift...</option>
								<option value="A">A</option>
								<option value="B">B</option>
								<option value="C">C</option>
							</select>
						</div>

						<div class="rounded-md border">
							<Table.Root>
								<Table.Header>
									<Table.Row>
										<Table.Head>Product</Table.Head>
										<Table.Head class="text-right text-green-600">OK</Table.Head>
										<Table.Head class="text-right text-amber-600">Repair</Table.Head>
										<Table.Head class="text-right text-red-600">NG</Table.Head>
									</Table.Row>
								</Table.Header>
								<Table.Body>
									{#each data.groupProducts as p}
										<Table.Row>
											<Table.Cell>
												<span class="font-mono text-xs">{p.code}</span>
											</Table.Cell>
											<Table.Cell>
												<Input
													name="qty_ok_{p.id}"
													type="number"
													min="0"
													value="0"
													required
													class="text-right"
												/>
											</Table.Cell>
											<Table.Cell>
												<Input
													name="qty_repair_{p.id}"
													type="number"
													min="0"
													value="0"
													required
													class="text-right"
												/>
											</Table.Cell>
											<Table.Cell>
												<Input
													name="qty_ng_{p.id}"
													type="number"
													min="0"
													value="0"
													required
													class="text-right"
												/>
											</Table.Cell>
										</Table.Row>
									{/each}
								</Table.Body>
							</Table.Root>
						</div>
					{:else}
						<input type="hidden" name="product_id" value={wo.product_id ?? ''} />

						<div class="max-w-xs space-y-1.5">
							<Label for="shift-single">Shift</Label>
							<select
								id="shift-single"
								name="shift"
								required
								class="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] dark:focus-visible:border-indigo-500/40 dark:focus-visible:ring-indigo-500/20 dark:focus-visible:shadow-[0_0_15px_-3px_rgba(99,102,241,0.3)] transition-[color,box-shadow]"
							>
								<option value="">Select shift...</option>
								<option value="A">A</option>
								<option value="B">B</option>
								<option value="C">C</option>
							</select>
						</div>

						<div class="grid grid-cols-3 gap-3">
							<div class="space-y-1.5">
								<Label for="qty-ok" class="text-green-600">Quantity OK</Label>
								<Input
									id="qty-ok"
									name="quantity_ok"
									type="number"
									min="0"
									value="0"
									required
								/>
							</div>
							<div class="space-y-1.5">
								<Label for="qty-repair" class="text-amber-600">Quantity Repair</Label>
								<Input
									id="qty-repair"
									name="quantity_repair"
									type="number"
									min="0"
									value="0"
									required
								/>
							</div>
							<div class="space-y-1.5">
								<Label for="qty-ng" class="text-red-600">Quantity NG</Label>
								<Input
									id="qty-ng"
									name="quantity_ng"
									type="number"
									min="0"
									value="0"
									required
								/>
							</div>
						</div>
					{/if}

					<div class="flex justify-end">
						<Button type="submit">Record Output</Button>
					</div>
				</form>
			</Card.Content>
		</Card.Root>
	{/if}

	<!-- Outputs History -->
	<Card.Root>
		<Card.Header>
			<Card.Title class="flex items-center gap-2">
				<ClipboardList class="h-4 w-4" />
				Output History
			</Card.Title>
		</Card.Header>
		<Card.Content class="p-0">
			<Table.Root>
				<Table.Header>
					<Table.Row>
						<Table.Head>Lot</Table.Head>
						<Table.Head>Product</Table.Head>
						<Table.Head>Shift</Table.Head>
						<Table.Head class="text-right">OK</Table.Head>
						<Table.Head class="text-right">Repair</Table.Head>
						<Table.Head class="text-right">NG</Table.Head>
						<Table.Head>Repair Status</Table.Head>
						<Table.Head>Date</Table.Head>
					</Table.Row>
				</Table.Header>
				<Table.Body>
					{#each data.outputs as out}
						<Table.Row>
							<Table.Cell class="font-mono text-xs">{out.lot_number}</Table.Cell>
							<Table.Cell class="font-mono text-xs">{out.product_code ?? '—'}</Table.Cell>
							<Table.Cell>
								<span class="rounded bg-muted px-2 py-1 text-xs">{out.shift}</span>
							</Table.Cell>
							<Table.Cell class="text-right font-medium text-green-600"
								>{out.final_ok}</Table.Cell
							>
							<Table.Cell class="text-right font-medium text-amber-600">
								{out.pending_repair > 0 ? out.pending_repair : '—'}
							</Table.Cell>
							<Table.Cell class="text-right font-medium text-red-600">
								{out.final_ng > 0 ? out.final_ng : '—'}
							</Table.Cell>
							<Table.Cell>
								{#if out.repair_status && out.repair_status !== 'COMPLETED'}
									<span
										class="rounded px-2 py-1 text-xs {out.repair_status === 'IN_REPAIR'
											? 'bg-blue-100 text-blue-700'
											: 'bg-yellow-100 text-yellow-700'}"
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
