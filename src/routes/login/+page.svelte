<script lang="ts">
	import { enhance } from '$app/forms';
	import type { ActionData } from './$types';

	let { form }: { form: ActionData } = $props();
</script>

<div class="flex min-h-screen items-center justify-center bg-background">
	<div class="w-full max-w-sm rounded-xl border bg-card p-8 shadow-sm">
		<div class="mb-6 text-center">
			<h1 class="text-2xl font-bold tracking-tight">MESA</h1>
			<p class="text-sm text-muted-foreground">Manufacturing Execution System</p>
		</div>

		<form method="POST" use:enhance class="space-y-4">
			{#if form?.error}
				<div class="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
					{form.error}
				</div>
			{/if}

			<div class="space-y-1">
				<label for="email" class="text-sm font-medium">Email</label>
				<input
					id="email"
					name="email"
					type="email"
					required
					value={form?.email ?? ''}
					class="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none ring-offset-background focus:ring-2 focus:ring-ring"
					placeholder="admin@mesa.com"
				/>
			</div>

			<div class="space-y-1">
				<label for="password" class="text-sm font-medium">Password</label>
				<input
					id="password"
					name="password"
					type="password"
					required
					class="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none ring-offset-background focus:ring-2 focus:ring-ring"
					placeholder="••••••••"
				/>
			</div>

			<button
				type="submit"
				class="w-full rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
			>
				Sign in
			</button>
		</form>
	</div>
</div>
