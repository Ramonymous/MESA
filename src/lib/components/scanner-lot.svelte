<script lang="ts">
	import { Button } from '$lib/components/ui/button';
	import { X } from '@lucide/svelte';
	import { toast } from 'svelte-sonner';
	import { onDestroy } from 'svelte';

	let {
		onScan,
		onClose
	}: {
		onScan: (lotNumber: string) => void;
		onClose: () => void;
	} = $props();

	let scanner: any = null;
	let readerEl: HTMLDivElement | undefined = $state();

	$effect(() => {
		if (readerEl) {
			startScanner();
		}
		return () => {
			stopScanner();
		};
	});

	async function startScanner() {
		if (!readerEl) return;
		const { Html5Qrcode } = await import('html5-qrcode');
		scanner = new Html5Qrcode(readerEl.id);
		try {
			await scanner.start(
				{ facingMode: 'environment' },
				{ fps: 10, qrbox: { width: 250, height: 250 } },
				(decodedText: string) => {
					const trimmed = decodedText.trim();
					if (trimmed) {
						onScan(trimmed);
						stopScanner();
						onClose();
					}
				},
				() => {}
			);
		} catch {
			toast.error('Could not start camera');
			onClose();
		}
	}

	async function stopScanner() {
		if (scanner) {
			try {
				await scanner.stop();
			} catch {}
			scanner = null;
		}
	}

	onDestroy(() => {
		stopScanner();
	});
</script>

<div class="space-y-2">
	<div
		id="qr-reader-lot"
		bind:this={readerEl}
		class="overflow-hidden rounded-md border"
	></div>
	<Button variant="outline" size="sm" class="w-full" onclick={() => { stopScanner(); onClose(); }}>
		<X class="mr-1.5 h-3.5 w-3.5" />
		Hide Scanner
	</Button>
</div>
