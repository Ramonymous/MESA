<script lang="ts">
	import { enhance } from '$app/forms';
	import PageHeader from '$lib/components/page-header.svelte';
	import * as Sheet from '$lib/components/ui/sheet';
	import { Combobox } from '$lib/components/ui/combobox';
	import type { PageData, ActionData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	const ROLES = ['ADMIN', 'PLANNER', 'MPC', 'STAMPING', 'INVENTORY', 'DELIVERY'];
	const roleOptions = ROLES.map((r) => ({ value: r, label: r }));

	let sheetOpen = $state(false);
	let editUser: any = $state(null);
	let selectedRole = $state('');

	function openCreate() {
		editUser = null;
		selectedRole = '';
		sheetOpen = true;
	}

	function openEdit(u: any) {
		editUser = { ...u };
		selectedRole = u.role;
		sheetOpen = true;
	}
</script>

<svelte:head>
	<title>Users - MESA</title>
</svelte:head>

<PageHeader breadcrumbs={[{ label: 'Admin' }, { label: 'Users' }]} />

<div class="flex flex-1 flex-col gap-4 p-4">
	<div class="flex items-center justify-between">
		<div>
			<h2 class="text-lg font-semibold">Users</h2>
			<p class="text-sm text-muted-foreground">{data.users.length} users total</p>
		</div>
		<button
			onclick={openCreate}
			class="rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
		>
			Add User
		</button>
	</div>

	{#if form?.error}
		<div class="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{form.error}</div>
	{/if}

	<div class="rounded-lg border">
		<table class="w-full text-sm">
			<thead>
				<tr class="border-b bg-muted/50">
					<th class="px-4 py-3 text-left font-medium">Name</th>
					<th class="px-4 py-3 text-left font-medium">Email</th>
					<th class="px-4 py-3 text-left font-medium">Role</th>
					<th class="px-4 py-3 text-right font-medium">Actions</th>
				</tr>
			</thead>
			<tbody>
				{#each data.users as user}
					<tr class="border-b last:border-0 hover:bg-muted/30">
						<td class="px-4 py-3 font-medium">{user.name}</td>
						<td class="px-4 py-3 text-muted-foreground">{user.email}</td>
						<td class="px-4 py-3">
							<span
								class="inline-flex items-center rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700"
							>
								{user.role}
							</span>
						</td>
						<td class="px-4 py-3 text-right">
							<button
								onclick={() => openEdit(user)}
								class="mr-2 text-xs text-blue-600 hover:underline">Edit</button
							>
							<form method="POST" action="?/delete" use:enhance class="inline">
								<input type="hidden" name="id" value={user.id} />
								<button
									type="submit"
									onclick={(e) => {
										if (!confirm('Delete this user?')) e.preventDefault();
									}}
									class="text-xs text-red-600 hover:underline">Delete</button
								>
							</form>
						</td>
					</tr>
				{:else}
					<tr>
						<td colspan="4" class="px-4 py-8 text-center text-muted-foreground">No users yet.</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</div>

<Sheet.Root bind:open={sheetOpen}>
	<Sheet.Content side="right" class="w-96">
		<Sheet.Header>
			<Sheet.Title>{editUser ? 'Edit User' : 'New User'}</Sheet.Title>
		</Sheet.Header>
		<form
			method="POST"
			action={editUser ? '?/update' : '?/create'}
			use:enhance={() => {
				return async ({ result, update }) => {
					if (result.type === 'success') sheetOpen = false;
					await update();
				};
			}}
			class="mt-4 space-y-4 px-6"
		>
			{#if editUser}
				<input type="hidden" name="id" value={editUser.id} />
			{/if}
			<div class="space-y-1">
				<label class="text-sm font-medium"
					>Name
					<input
						name="name"
						type="text"
						required
						value={editUser?.name ?? ''}
						class="w-full rounded-md border border-input bg-background px-3 py-2 text-sm transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30 dark:focus-visible:border-indigo-500/40 dark:focus-visible:shadow-[0_0_15px_-3px_rgba(99,102,241,0.3)] dark:focus-visible:ring-indigo-500/20"
					/>
				</label>
			</div>
			<div class="space-y-1">
				<label class="text-sm font-medium"
					>Email
					<input
						name="email"
						type="email"
						required
						value={editUser?.email ?? ''}
						class="w-full rounded-md border border-input bg-background px-3 py-2 text-sm transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30 dark:focus-visible:border-indigo-500/40 dark:focus-visible:shadow-[0_0_15px_-3px_rgba(99,102,241,0.3)] dark:focus-visible:ring-indigo-500/20"
					/>
				</label>
			</div>
			<div class="space-y-1">
				<label class="text-sm font-medium"
					>{editUser ? 'New Password (leave blank to keep)' : 'Password'}
					<input
						name="password"
						type="password"
						{...editUser ? {} : { required: true }}
						class="w-full rounded-md border border-input bg-background px-3 py-2 text-sm transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30 dark:focus-visible:border-indigo-500/40 dark:focus-visible:shadow-[0_0_15px_-3px_rgba(99,102,241,0.3)] dark:focus-visible:ring-indigo-500/20"
					/>
				</label>
			</div>
			<div class="space-y-1">
				<label class="text-sm font-medium" for="role">Role</label>
				<Combobox
					id="role"
					options={roleOptions}
					bind:value={selectedRole}
					name="role"
					placeholder="Select role..."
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
					{editUser ? 'Update' : 'Create'}
				</button>
			</Sheet.Footer>
		</form>
	</Sheet.Content>
</Sheet.Root>
