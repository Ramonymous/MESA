<script lang="ts">
	import { goto } from '$app/navigation';
	import { WavyBackground } from '$lib/components/ui/wavy-background';
	import { fade, scale } from 'svelte/transition';
	import Button from '$lib/components/ui/button/button.svelte';

	let showContent = $state(false);
	let showButton = $state(false);

	setTimeout(() => {
		showContent = true;
	}, 300);

	setTimeout(() => {
		showButton = true;
	}, 1200);

	function handleContinue() {
		goto('/');
	}
</script>

<svelte:head>
	<title>MESA - Manufacturing Execution System</title>
</svelte:head>

<WavyBackground
	containerClassName="bg-slate-950"
	colors={['#38bdf8', '#818cf8', '#c084fc', '#e879f9', '#22d3ee']}
	waveWidth={50}
	backgroundFill="#0f172a"
	blur={10}
	speed="fast"
	waveOpacity={0.5}
>
	<div class="flex h-screen w-full flex-col items-center justify-between px-4 py-8 text-center">
		<div class="flex-1"></div>

		<div class="flex flex-col items-center justify-center">
			{#if showContent}
				<div in:scale={{ duration: 800, start: 0.8 }} class="mb-4">
					<h1
						class="bg-gradient-to-r from-sky-400 via-purple-400 to-cyan-400 bg-clip-text text-6xl font-bold tracking-tight text-transparent drop-shadow-lg sm:text-7xl md:text-8xl lg:text-9xl"
					>
						MESA
					</h1>
				</div>
				<div in:fade={{ duration: 800, delay: 300 }} class="mb-8 sm:mb-12">
					<p class="text-base text-slate-400 sm:text-lg md:text-xl">
						Manufacturing Execution System
					</p>
				</div>
			{/if}

			{#if showButton}
				<div in:scale={{ duration: 400, start: 0.9 }}>
					<Button
						onclick={handleContinue}
						class="h-12 min-w-[160px] border border-purple-500 bg-gradient-to-r from-purple-600 to-cyan-600 px-8 text-base text-white backdrop-blur-sm transition-all duration-300 hover:scale-105 hover:from-purple-500 hover:to-cyan-500 sm:h-14 sm:min-w-[200px] sm:px-10 sm:text-lg"
					>
						Continue
					</Button>
				</div>
			{/if}
		</div>

		<div class="flex-1"></div>

		{#if showContent}
			<div in:fade={{ duration: 600, delay: 600 }} class="pb-2">
				<p class="text-sm text-slate-500 sm:text-base">by Ramonymous Dev</p>
			</div>
		{/if}
	</div>
</WavyBackground>
