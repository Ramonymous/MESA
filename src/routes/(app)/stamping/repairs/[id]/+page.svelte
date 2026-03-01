<script lang="ts">
	import { enhance } from '$app/forms';
	import PageHeader from '$lib/components/page-header.svelte';
	import StatusBadge from '$lib/components/status-badge.svelte';
	import * as Card from '$lib/components/ui/card';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import { Wrench, CheckCircle } from '@lucide/svelte';
	import { toast } from 'svelte-sonner';
	import type { PageData, ActionData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	const r = $derived(data.repair);
</script>

<svelte:head>
	<title>Repair #{r.id} - MESA</title>
</svelte:head>

<PageHeader
	breadcrumbs={[
		{ label: 'Stamping' },
		{ label: 'Repairs', href: '/stamping/repairs' },
		{ label: `Repair #${r.id}` }
	]}
/>

<div class="flex max-w-xl flex-1 flex-col gap-6 p-4">
	<!-- Repair Info -->
	<Card.Root>
		<Card.Header>
			<div class="flex items-center justify-between">
				<Card.Title class="flex items-center gap-2">
					<Wrench class="h-4 w-4" />
					Repair #{r.id}
				</Card.Title>
				<StatusBadge status={r.status} />
			</div>
		</Card.Header>
		<Card.Content>
			<div class="grid grid-cols-2 gap-4 text-sm">
				<div class="rounded-lg bg-muted/50 p-3">
					<p class="text-muted-foreground">Work Order</p>
					<p class="font-mono font-semibold">{r.wo_number}</p>
				</div>
				<div class="rounded-lg bg-muted/50 p-3">
					<p class="text-muted-foreground">Product</p>
					<p class="font-mono font-semibold">{r.product_code ?? '—'}</p>
				</div>
				<div class="rounded-lg bg-muted/50 p-3">
					<p class="text-muted-foreground">Shift</p>
					<p class="font-semibold">{r.shift}</p>
				</div>
				<div class="rounded-lg bg-muted/50 p-3">
					<p class="text-muted-foreground">Qty In</p>
					<p class="font-semibold">{r.quantity_in}</p>
				</div>
			</div>
		</Card.Content>
	</Card.Root>

	{#if r.status === 'IN_REPAIR'}
		<Card.Root>
			<Card.Header>
				<Card.Title class="flex items-center gap-2">
					<CheckCircle class="h-4 w-4" />
					Complete Repair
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
					action="?/completeRepair"
					use:enhance={() => {
						return async ({ result, update }) => {
							if (result.type === 'success') {
								toast.success('Repair completed');
							}
							await update();
						};
					}}
					class="space-y-4"
				>
					<div class="grid grid-cols-2 gap-3">
						<div class="space-y-1.5">
							<Label for="qty-ok" class="text-green-600">Quantity OK</Label>
							<Input id="qty-ok" name="quantity_ok" type="number" min="0" value="0" required />
						</div>
						<div class="space-y-1.5">
							<Label for="qty-ng" class="text-red-600">Quantity NG</Label>
							<Input id="qty-ng" name="quantity_ng" type="number" min="0" value="0" required />
						</div>
					</div>
					<p class="text-xs text-muted-foreground">OK + NG must equal {r.quantity_in}</p>
					<div class="space-y-1.5">
						<Label for="ng-reason">NG Reason (optional)</Label>
						<Input id="ng-reason" name="ng_reason" type="text" />
					</div>
					<div class="flex justify-end">
						<Button type="submit" class="bg-green-600 hover:bg-green-700">
							<CheckCircle class="mr-1.5 h-4 w-4" />
							Complete Repair
						</Button>
					</div>
				</form>
			</Card.Content>
		</Card.Root>
	{:else if r.status === 'COMPLETED'}
		<Card.Root>
			<Card.Header>
				<Card.Title>Result</Card.Title>
			</Card.Header>
			<Card.Content>
				<div class="grid grid-cols-2 gap-4 text-sm">
					<div class="rounded-lg bg-green-50 p-3">
						<p class="text-muted-foreground">OK</p>
						<p class="text-lg font-semibold text-green-600">{r.quantity_ok}</p>
					</div>
					<div class="rounded-lg bg-red-50 p-3">
						<p class="text-muted-foreground">NG</p>
						<p class="text-lg font-semibold text-red-600">{r.quantity_ng}</p>
					</div>
					{#if r.ng_reason}
						<div class="col-span-2 rounded-lg bg-muted/50 p-3">
							<p class="text-muted-foreground">NG Reason</p>
							<p class="font-medium">{r.ng_reason}</p>
						</div>
					{/if}
				</div>
			</Card.Content>
		</Card.Root>
	{/if}
</div>
