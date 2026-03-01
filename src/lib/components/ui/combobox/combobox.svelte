<script lang="ts">
	import { cn } from '$lib/utils.js';
	import * as Command from '$lib/components/ui/command';
	import * as Popover from '$lib/components/ui/popover';
	import { Button } from '$lib/components/ui/button';
	import Check from '@lucide/svelte/icons/check';
	import ChevronsUpDown from '@lucide/svelte/icons/chevrons-up-down';

	type Option = { value: string; label: string };

	let {
		options = [],
		value = $bindable(''),
		placeholder = 'Select...',
		searchPlaceholder = 'Search...',
		disabled = false,
		name,
		id,
		class: className
	}: {
		options: Option[];
		value?: string;
		placeholder?: string;
		searchPlaceholder?: string;
		disabled?: boolean;
		name?: string;
		id?: string;
		class?: string;
	} = $props();

	let open = $state(false);
	let search = $state('');

	const selectedLabel = $derived(options.find((o) => o.value === value)?.label ?? '');

	const filtered = $derived(
		search ? options.filter((o) => o.label.toLowerCase().includes(search.toLowerCase())) : options
	);

	function select(optionValue: string) {
		value = optionValue === value ? '' : optionValue;
		open = false;
		search = '';
	}
</script>

<Popover.Root bind:open>
	<Popover.Trigger>
		{#snippet child({ props })}
			<Button
				variant="outline"
				{...props}
				{id}
				class={cn(
					'w-full justify-between font-normal',
					!value && 'text-muted-foreground',
					'dark:focus-visible:border-indigo-500/40 dark:focus-visible:shadow-[0_0_15px_-3px_rgba(99,102,241,0.3)] dark:focus-visible:ring-indigo-500/20',
					className
				)}
				{disabled}
			>
				<span class="truncate">{selectedLabel || placeholder}</span>
				<ChevronsUpDown class="ml-2 h-4 w-4 shrink-0 opacity-50" />
			</Button>
		{/snippet}
	</Popover.Trigger>
	<Popover.Content class="w-[--bits-popover-anchor-width] p-0" align="start" sideOffset={4}>
		<Command.Root shouldFilter={false}>
			<Command.Input placeholder={searchPlaceholder} bind:value={search} />
			<Command.List>
				<Command.Empty>No results found.</Command.Empty>
				<Command.Group>
					{#each filtered as option}
						<Command.Item value={option.value} onSelect={() => select(option.value)}>
							<Check
								class={cn('mr-2 h-4 w-4', value === option.value ? 'opacity-100' : 'opacity-0')}
							/>
							{option.label}
						</Command.Item>
					{/each}
				</Command.Group>
			</Command.List>
		</Command.Root>
	</Popover.Content>
</Popover.Root>

{#if name}
	<input type="hidden" {name} {value} />
{/if}
