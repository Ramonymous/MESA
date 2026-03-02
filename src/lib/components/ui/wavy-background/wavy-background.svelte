<script lang="ts">
	import { cn } from '$lib/utils/cn';
	import { createNoise3D } from 'simplex-noise';
	import { onMount } from 'svelte';

	let {
		className = '',
		containerClassName = '',
		colors = ['#38bdf8', '#818cf8', '#c084fc', '#e879f9', '#22d3ee'],
		waveWidth = 50,
		backgroundFill = '#0f172a',
		blur = 10,
		speed = 'fast',
		waveOpacity = 0.5,
		children
	}: {
		className?: string;
		containerClassName?: string;
		colors?: string[];
		waveWidth?: number;
		backgroundFill?: string;
		blur?: number;
		speed?: 'slow' | 'fast';
		waveOpacity?: number;
		children?: any;
	} = $props();

	const noise = createNoise3D();
	let w = $state(0);
	let h = $state(0);
	let nt = $state(0);
	let canvasRef: HTMLCanvasElement;
	let ctx: CanvasRenderingContext2D | null = null;
	let isMobile = $state(false);

	const getSpeed = () => {
		switch (speed) {
			case 'slow':
				return 0.001;
			case 'fast':
				return 0.002;
			default:
				return 0.001;
		}
	};

	const init = () => {
		if (!canvasRef) return;
		ctx = canvasRef.getContext('2d');
		if (!ctx) return;

		isMobile = window.innerWidth < 768;

		w = ctx.canvas.width = window.innerWidth;
		h = ctx.canvas.height = window.innerHeight;

		const currentBlur = isMobile ? Math.min(blur, 5) : blur;
		const currentWaveWidth = isMobile ? Math.floor(waveWidth * 0.6) : waveWidth;

		ctx.filter = `blur(${currentBlur}px)`;
		nt = 0;
		render(currentWaveWidth);
	};

	const drawWave = (n: number, currentWaveWidth: number) => {
		if (!ctx) return;
		nt += getSpeed();
		for (let i = 0; i < n; i++) {
			ctx.beginPath();
			ctx.lineWidth = currentWaveWidth;
			ctx.strokeStyle = colors[i % colors.length];

			const frequency = isMobile ? 600 : 800;
			const amplitude = isMobile ? 60 : 100;

			for (let x = 0; x < w; x += isMobile ? 8 : 5) {
				const y = noise(x / frequency, 0.3 * i, nt) * amplitude;
				ctx.lineTo(x, y + h * 0.5);
			}
			ctx.stroke();
			ctx.closePath();
		}
	};

	let animationId: number;
	const render = (currentWaveWidth: number) => {
		if (!ctx) return;
		ctx.fillStyle = backgroundFill;
		ctx.globalAlpha = waveOpacity;
		ctx.fillRect(0, 0, w, h);
		drawWave(5, currentWaveWidth);
		animationId = requestAnimationFrame(() => render(currentWaveWidth));
	};

	const handleResize = () => {
		if (!ctx) return;
		isMobile = window.innerWidth < 768;
		w = ctx.canvas.width = window.innerWidth;
		h = ctx.canvas.height = window.innerHeight;

		const currentBlur = isMobile ? Math.min(blur, 5) : blur;
		ctx.filter = `blur(${currentBlur}px)`;
	};

	onMount(() => {
		init();
		window.addEventListener('resize', handleResize);
		return () => {
			cancelAnimationFrame(animationId);
			window.removeEventListener('resize', handleResize);
		};
	});
</script>

<div
	class={cn(
		'flex h-screen flex-col items-center justify-center overflow-hidden',
		containerClassName
	)}
>
	<canvas bind:this={canvasRef} class="absolute inset-0 z-0 h-full w-full" id="canvas"></canvas>
	<div
		class={cn('relative z-10 flex h-full w-full flex-col items-center justify-center', className)}
	>
		{@render children?.()}
	</div>
</div>
