<script lang="ts">
	import { enhance } from '$app/forms';
	import PageHeader from '$lib/components/page-header.svelte';
	import * as Sheet from '$lib/components/ui/sheet';
	import type { PageData, ActionData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	let sheetOpen = $state(false);
	let editGroup: { id: number; name: string } | null = $state(null);

	function openCreate() {
		editGroup = null;
		sheetOpen = true;
	}

	function openEdit(group: { id: number; name: string }) {
		editGroup = { ...group };
		sheetOpen = true;
	}
</script>

<svelte:head>
	<title>Product Groups - MESA</title>
</svelte:head>

<PageHeader breadcrumbs={[{ label: 'Admin' }, { label: 'Product Groups' }]} />

<div class="flex flex-1 flex-col gap-4 p-4">
	<div class="flex items-center justify-between">
		<div>
			<h2 class="text-lg font-semibold">Product Groups</h2>
			<p class="text-sm text-muted-foreground">{data.groups.length} groups total</p>
		</div>
		<button
			onclick={openCreate}
			class="rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
		>
			Add Group
		</button>
	</div>

	{#if form?.error}
		<div class="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{form.error}</div>
	{/if}

	<div class="rounded-lg border">
		<table class="w-full text-sm">
			<thead>
				<tr class="border-b bg-muted/50">
					<th class="px-4 py-3 text-left font-medium">ID</th>
					<th class="px-4 py-3 text-left font-medium">Name</th>
					<th class="px-4 py-3 text-right font-medium">Actions</th>
				</tr>
			</thead>
			<tbody>
				{#each data.groups as group}
					<tr class="border-b last:border-0 hover:bg-muted/30">
						<td class="px-4 py-3 text-muted-foreground">{group.id}</td>
						<td class="px-4 py-3 font-medium">{group.name}</td>
						<td class="px-4 py-3 text-right">
							<button
								onclick={() => openEdit(group)}
								class="mr-2 text-xs text-blue-600 hover:underline">Edit</button
							>
							<form method="POST" action="?/delete" use:enhance class="inline">
								<input type="hidden" name="id" value={group.id} />
								<button
									type="submit"
									onclick={(e) => {
										if (!confirm('Delete this group?')) e.preventDefault();
									}}
									class="text-xs text-red-600 hover:underline">Delete</button
								>
							</form>
						</td>
					</tr>
				{:else}
					<tr>
						<td colspan="3" class="px-4 py-8 text-center text-muted-foreground"
							>No product groups yet.</td
						>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</div>

<Sheet.Root bind:open={sheetOpen}>
	<Sheet.Content side="right" class="w-96">
		<Sheet.Header>
			<Sheet.Title>{editGroup ? 'Edit Group' : 'New Product Group'}</Sheet.Title>
		</Sheet.Header>
		<form
			method="POST"
			action={editGroup ? '?/update' : '?/create'}
			use:enhance={() => {
				return async ({ result, update }) => {
					if (result.type === 'success') sheetOpen = false;
					await update();
				};
			}}
			class="mt-4 space-y-4 px-6"
		>
			{#if editGroup}
				<input type="hidden" name="id" value={editGroup.id} />
			{/if}
			<div class="space-y-1">
				<label for="name" class="text-sm font-medium">Name</label>
				<input
					id="name"
					name="name"
					type="text"
					required
					value={editGroup?.name ?? ''}
					class="w-full rounded-md border border-input bg-background px-3 py-2 text-sm transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30 dark:focus-visible:border-indigo-500/40 dark:focus-visible:shadow-[0_0_15px_-3px_rgba(99,102,241,0.3)] dark:focus-visible:ring-indigo-500/20"
					placeholder="e.g. DOOR PANEL GROUP"
				/>
			</div>
			<Sheet.Footer>
				<button
					type="button"
					onclick={() => (sheetOpen = false)}
					class="rounded-md border px-3 py-2 text-sm hover:bg-muted">Cancel</button
				>
				<button
					type="submit"
					class="rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
				>
					{editGroup ? 'Update' : 'Create'}
				</button>
			</Sheet.Footer>
		</form>
	</Sheet.Content>
</Sheet.Root>
