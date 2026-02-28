<script lang="ts">
	import * as Sidebar from '$lib/components/ui/sidebar';
	import { page } from '$app/state';
	import { derived, writable } from 'svelte/store';

	type User = {
		id: number;
		name: string;
		email: string;
		role: string;
		permissions: string[];
	};

	const { user } = $props<{ user: User | null }>();

	const NAV_BY_ROLE: Record<string, any> = {
		ADMIN: {
			Admin: [
				{ title: 'Product Groups', url: '/admin/product-groups' },
				{ title: 'Products', url: '/admin/products' },
				{ title: 'Bill of Materials', url: '/admin/bom' },
				{ title: 'Users', url: '/admin/users' },
				{ title: 'Traceability', url: '/admin/traceability' }
			],
			Planner: [{ title: 'Work Orders', url: '/planner/work-orders' }],
			MPC: [
				{ title: 'Raw Material Stock', url: '/mpc/stock' },
				{ title: 'Receive Material', url: '/mpc/receive' },
				{ title: 'Issue Material', url: '/mpc/issues' }
			],
			Stamping: [
				{ title: 'Work Orders', url: '/stamping/work-orders' },
				{ title: 'Output History', url: '/stamping/outputs' },
				{ title: 'Repairs', url: '/stamping/repairs' }
			],
			Inventory: [
				{ title: 'Scan Receipt', url: '/inventory/scan' },
				{ title: 'LINE Store', url: '/inventory/store' },
				{ title: 'Issue to WO', url: '/inventory/issues' }
			],
			Delivery: [
				{ title: 'PC Store', url: '/delivery/store' },
				{ title: 'Split Labels', url: '/delivery/split' },
				{ title: 'Shipments', url: '/delivery/shipments' }
			]
		},
		PLANNER: [{ title: 'Work Orders', url: '/planner/work-orders' }],
		MPC: [
			{ title: 'Receive Material', url: '/mpc/receive' },
			{ title: 'Raw Material Stock', url: '/mpc/stock' },
			{ title: 'Issue Material', url: '/mpc/issues' }
		],
		STAMPING: [
			{ title: 'Work Orders', url: '/stamping/work-orders' },
			{ title: 'Repairs', url: '/stamping/repairs' }
		],
		INVENTORY: [
			{ title: 'Scan Receipt', url: '/inventory/scan' },
			{ title: 'LINE Store', url: '/inventory/store' },
			{ title: 'Issue to WO', url: '/inventory/issues' }
		],
		DELIVERY: [
			{ title: 'PC Store', url: '/delivery/store' },
			{ title: 'Split Labels', url: '/delivery/split' },
			{ title: 'Shipments', url: '/delivery/shipments' }
		]
	};

	const ROLE_LABELS: Record<string, string> = {
		ADMIN: 'Administrator',
		PLANNER: 'Planner',
		MPC: 'MPC',
		STAMPING: 'Stamping',
		INVENTORY: 'Inventory',
		DELIVERY: 'Delivery'
	};

	type NavItem = { title: string; url: string };
	type NavAdmin = Record<string, NavItem[]>;

	// Make user a writable store for reactivity
	const userStore = writable<User | null>(null);

	// Update userStore whenever prop changes
	$effect(() => {
		userStore.set(user);
	});

	const navAdminItems = derived(userStore, ($user) => {
		if (!$user || $user.role !== 'ADMIN') return null;
		return NAV_BY_ROLE.ADMIN as NavAdmin;
	});
	const navItems = derived(userStore, ($user) => {
		if (!$user || $user.role === 'ADMIN') return [] as NavItem[];
		return (NAV_BY_ROLE[$user.role] ?? []) as NavItem[];
	});
	const currentPath = $derived(page.url.pathname);
</script>

<Sidebar.Root>
	<Sidebar.Header>
		<div class="flex items-center gap-2 px-2 py-1">
			<div
				class="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-sm font-bold text-primary-foreground"
			>
				M
			</div>
			<div>
				<p class="text-sm leading-tight font-semibold">MESA</p>
				<p class="text-xs leading-tight text-muted-foreground">Manufacturing Execution</p>
			</div>
		</div>
	</Sidebar.Header>

	<Sidebar.Content>
		<Sidebar.Group>
			<Sidebar.GroupLabel>Navigation</Sidebar.GroupLabel>
			<Sidebar.GroupContent>
				<Sidebar.Menu>
					<Sidebar.MenuItem>
						<a href="/" class="w-full">
							<Sidebar.MenuButton isActive={currentPath === '/'}>Dashboard</Sidebar.MenuButton>
						</a>
					</Sidebar.MenuItem>
					{#if $userStore && $userStore.role === 'ADMIN' && $navAdminItems}
						{#each Object.entries($navAdminItems) as [category, items]}
							<Sidebar.GroupLabel class="mt-2">{category}</Sidebar.GroupLabel>
							{#each items as item}
								<Sidebar.MenuItem>
									<a href={item.url} class="w-full">
										<Sidebar.MenuButton isActive={currentPath.startsWith(item.url)}>
											{item.title}
										</Sidebar.MenuButton>
									</a>
								</Sidebar.MenuItem>
							{/each}
						{/each}
					{:else}
						{#each $navItems as itemObj}
							{#if itemObj && typeof itemObj === 'object' && 'url' in itemObj && 'title' in itemObj}
								<Sidebar.MenuItem>
									<a href={itemObj.url} class="w-full">
										<Sidebar.MenuButton isActive={currentPath.startsWith(itemObj.url)}>
											{itemObj.title}
										</Sidebar.MenuButton>
									</a>
								</Sidebar.MenuItem>
							{/if}
						{/each}
					{/if}
				</Sidebar.Menu>
			</Sidebar.GroupContent>
		</Sidebar.Group>
	</Sidebar.Content>

	<Sidebar.Footer>
		{#if $userStore}
			<div class="flex items-center gap-2 px-2 py-2">
				<div
					class="flex h-8 w-8 items-center justify-center rounded-full bg-muted text-sm font-medium"
				>
					{$userStore.name.charAt(0).toUpperCase()}
				</div>
				<div class="min-w-0 flex-1">
					<p class="truncate text-sm font-medium">{$userStore.name}</p>
					<p class="truncate text-xs text-muted-foreground">
						{ROLE_LABELS[$userStore.role] ?? $userStore.role}
					</p>
				</div>
				<form method="POST" action="/logout">
					<button
						type="submit"
						class="text-xs text-muted-foreground transition-colors hover:text-foreground"
					>
						Logout
					</button>
				</form>
			</div>
		{/if}
	</Sidebar.Footer>
	<Sidebar.Rail />
</Sidebar.Root>
