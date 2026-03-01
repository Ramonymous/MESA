<script lang="ts">
	import { enhance } from '$app/forms';
	import { Factory } from '@lucide/svelte';
	import type { ActionData } from './$types';

	let { form }: { form: ActionData } = $props();
	let loading = $state(false);
</script>

<svelte:head>
	<title>Sign In - MESA</title>
</svelte:head>

<div
	class="relative flex min-h-screen items-center justify-center overflow-hidden bg-neutral-950 bg-white dark:bg-neutral-950"
>
	<!-- Animated background beams (CSS only, dark mode) -->
	<div class="pointer-events-none absolute inset-0 hidden overflow-hidden dark:block">
		<!-- Grid pattern -->
		<div
			class="absolute inset-0 opacity-[0.03]"
			style="background-image: radial-gradient(circle, rgba(255,255,255,0.15) 1px, transparent 1px); background-size: 32px 32px;"
		></div>

		<!-- Gradient orb -->
		<div
			class="absolute -top-[40%] left-1/2 h-[80%] w-[80%] -translate-x-1/2 rounded-full opacity-20 blur-[120px]"
			style="background: radial-gradient(circle, rgba(56,189,248,0.4) 0%, rgba(99,102,241,0.2) 40%, transparent 70%);"
		></div>

		<!-- Beam lines -->
		<svg class="absolute inset-0 h-full w-full" xmlns="http://www.w3.org/2000/svg">
			<defs>
				<linearGradient id="beam1" x1="0%" y1="0%" x2="100%" y2="100%">
					<stop offset="0%" stop-color="transparent" />
					<stop offset="30%" stop-color="rgba(56,189,248,0.3)" />
					<stop offset="50%" stop-color="rgba(99,102,241,0.4)" />
					<stop offset="70%" stop-color="rgba(168,85,247,0.3)" />
					<stop offset="100%" stop-color="transparent" />
				</linearGradient>
				<linearGradient id="beam2" x1="100%" y1="0%" x2="0%" y2="100%">
					<stop offset="0%" stop-color="transparent" />
					<stop offset="40%" stop-color="rgba(56,189,248,0.2)" />
					<stop offset="60%" stop-color="rgba(168,85,247,0.2)" />
					<stop offset="100%" stop-color="transparent" />
				</linearGradient>
			</defs>
			{#each Array(8) as _, i}
				<line
					x1="{-10 + i * 15}%"
					y1="-10%"
					x2="{60 + i * 15}%"
					y2="110%"
					stroke="url(#beam1)"
					stroke-width="0.5"
					class="beam-line"
					style="animation-delay: {i * 1.2}s"
				/>
			{/each}
			{#each Array(6) as _, i}
				<line
					x1="{110 - i * 12}%"
					y1="-10%"
					x2="{40 - i * 12}%"
					y2="110%"
					stroke="url(#beam2)"
					stroke-width="0.5"
					class="beam-line-reverse"
					style="animation-delay: {i * 1.5 + 0.5}s"
				/>
			{/each}
		</svg>

		<!-- Moving glow particles -->
		<div class="glow-particle" style="left: 20%; animation-delay: 0s;"></div>
		<div class="glow-particle" style="left: 50%; animation-delay: 3s;"></div>
		<div class="glow-particle" style="left: 80%; animation-delay: 6s;"></div>
	</div>

	<!-- Login Card -->
	<div class="relative z-10 w-full max-w-md px-4">
		<div
			class="rounded-2xl border border-neutral-200 bg-white p-8 shadow-2xl dark:border-neutral-800 dark:bg-neutral-950/80 dark:backdrop-blur-xl"
		>
			<!-- Logo & Title -->
			<div class="mb-8 text-center">
				<div
					class="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 shadow-lg shadow-indigo-500/25"
				>
					<Factory class="h-7 w-7 text-white" />
				</div>
				<h1
					class="bg-gradient-to-b from-neutral-700 to-neutral-900 bg-clip-text text-3xl font-bold tracking-tight text-transparent dark:from-neutral-100 dark:to-neutral-400"
				>
					MESA
				</h1>
				<p class="mt-1 text-sm text-neutral-400 dark:text-neutral-500">
					Manufacturing Execution System
				</p>
			</div>

			<!-- Error -->
			{#if form?.error}
				<div
					class="mb-6 rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400"
				>
					{form.error}
				</div>
			{/if}

			<!-- Form -->
			<form
				method="POST"
				use:enhance={() => {
					loading = true;
					return async ({ update }) => {
						loading = false;
						await update();
					};
				}}
				class="space-y-5"
			>
				<div class="space-y-1.5">
					<label for="email" class="text-sm font-medium text-neutral-700 dark:text-neutral-300"
						>Email</label
					>
					<div class="glow-input-wrapper group">
						<input
							id="email"
							name="email"
							type="email"
							required
							value={form?.email ?? ''}
							class="glow-input"
							placeholder="admin@mesa.com"
							autocomplete="email"
						/>
					</div>
				</div>

				<div class="space-y-1.5">
					<label for="password" class="text-sm font-medium text-neutral-700 dark:text-neutral-300"
						>Password</label
					>
					<div class="glow-input-wrapper group">
						<input
							id="password"
							name="password"
							type="password"
							required
							class="glow-input"
							placeholder="••••••••"
							autocomplete="current-password"
						/>
					</div>
				</div>

				<button
					type="submit"
					disabled={loading}
					class="group/btn relative mt-2 flex h-11 w-full items-center justify-center rounded-lg bg-gradient-to-br from-sky-500 to-indigo-600 text-sm font-medium text-white shadow-lg shadow-indigo-500/25 transition-all hover:shadow-indigo-500/40 disabled:opacity-50"
				>
					{#if loading}
						<svg class="h-5 w-5 animate-spin" viewBox="0 0 24 24" fill="none">
							<circle
								class="opacity-25"
								cx="12"
								cy="12"
								r="10"
								stroke="currentColor"
								stroke-width="4"
							></circle>
							<path
								class="opacity-75"
								fill="currentColor"
								d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
							></path>
						</svg>
					{:else}
						Sign in
					{/if}
					<span
						class="absolute inset-x-0 -bottom-px block h-px w-full bg-gradient-to-r from-transparent via-cyan-400 to-transparent opacity-0 transition duration-500 group-hover/btn:opacity-100"
					></span>
					<span
						class="absolute inset-x-10 -bottom-px mx-auto block h-px w-1/2 bg-gradient-to-r from-transparent via-indigo-400 to-transparent opacity-0 blur-sm transition duration-500 group-hover/btn:opacity-100"
					></span>
				</button>
			</form>

			<!-- Footer -->
			<div class="mt-6 text-center">
				<p class="text-xs text-neutral-400 dark:text-neutral-600">
					Secure access to production management
				</p>
			</div>
		</div>
	</div>
</div>

<style>
	/* Glowing input effect */
	.glow-input-wrapper {
		position: relative;
		border-radius: 0.5rem;
		padding: 1px;
		background: transparent;
		transition: all 0.3s ease;
	}

	:global(.dark) .glow-input-wrapper:focus-within {
		background: linear-gradient(135deg, rgba(56, 189, 248, 0.4), rgba(99, 102, 241, 0.4));
	}

	.glow-input {
		width: 100%;
		border-radius: 0.5rem;
		border: 1px solid rgb(229, 231, 235);
		background: white;
		padding: 0.625rem 0.75rem;
		font-size: 0.875rem;
		color: rgb(23, 23, 23);
		outline: none;
		transition: all 0.3s ease;
	}

	:global(.dark) .glow-input {
		border-color: rgb(38, 38, 38);
		background: rgb(23, 23, 23);
		color: white;
	}

	.glow-input::placeholder {
		color: rgb(156, 163, 175);
	}

	:global(.dark) .glow-input::placeholder {
		color: rgb(82, 82, 82);
	}

	.glow-input:focus {
		border-color: rgb(99, 102, 241);
		box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.1);
	}

	:global(.dark) .glow-input:focus {
		border-color: transparent;
		box-shadow:
			0 0 0 1px rgba(99, 102, 241, 0.3),
			0 0 20px -5px rgba(99, 102, 241, 0.15);
	}

	/* Beam animations */
	.beam-line {
		opacity: 0;
		animation: beam-fade 8s ease-in-out infinite;
	}

	.beam-line-reverse {
		opacity: 0;
		animation: beam-fade 10s ease-in-out infinite;
	}

	@keyframes beam-fade {
		0%,
		100% {
			opacity: 0;
		}
		30%,
		70% {
			opacity: 0.6;
		}
	}

	/* Glow particles */
	.glow-particle {
		position: absolute;
		width: 4px;
		height: 4px;
		border-radius: 50%;
		background: rgba(99, 102, 241, 0.8);
		box-shadow: 0 0 20px 4px rgba(99, 102, 241, 0.3);
		animation: particle-drift 12s ease-in-out infinite;
		opacity: 0;
	}

	@keyframes particle-drift {
		0% {
			transform: translateY(100vh);
			opacity: 0;
		}
		10% {
			opacity: 1;
		}
		90% {
			opacity: 1;
		}
		100% {
			transform: translateY(-10vh);
			opacity: 0;
		}
	}
</style>
