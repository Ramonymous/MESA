<div class="pointer-events-none absolute inset-0 overflow-hidden">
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

<style>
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
