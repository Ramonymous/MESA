<script lang="ts">
	import * as Sidebar from '$lib/components/ui/sidebar';
	import { page } from '$app/state';
	import { derived, writable } from 'svelte/store';
	import {
		LayoutDashboard,
		Package,
		Boxes,
		FileText,
		Users,
		Settings,
		ScanLine,
		Truck,
		ClipboardList,
		PackageOpen,
		ArrowLeftRight,
		Sun,
		Moon
	} from '@lucide/svelte';
	import { toggleMode, mode } from 'mode-watcher';

	const currentMode = $derived(mode.current);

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
				{ title: 'Product Groups', url: '/admin/product-groups', icon: Boxes },
				{ title: 'Products', url: '/admin/products', icon: Package },
				{ title: 'Bill of Materials', url: '/admin/bom', icon: FileText },
				{ title: 'Users', url: '/admin/users', icon: Users },
				{ title: 'Traceability', url: '/admin/traceability', icon: ArrowLeftRight }
			],
			Planner: [
				{ title: 'Work Orders', url: '/planner/work-orders', icon: ClipboardList },
				{ title: 'Traceability', url: '/admin/traceability', icon: ArrowLeftRight }
			],
			MPC: [
				{ title: 'Raw Material Stock', url: '/mpc/stock', icon: Boxes },
				{ title: 'Receive Material', url: '/mpc/receive', icon: ScanLine },
				{ title: 'Issue Material', url: '/mpc/issues', icon: ArrowLeftRight },
				{ title: 'Traceability', url: '/admin/traceability', icon: ArrowLeftRight }
			],
			Stamping: [
				{ title: 'Work Orders', url: '/stamping/work-orders', icon: ClipboardList },
				{ title: 'Output History', url: '/stamping/outputs', icon: FileText },
				{ title: 'Repairs', url: '/stamping/repairs', icon: Settings },
				{ title: 'Traceability', url: '/admin/traceability', icon: ArrowLeftRight }
			],
			Inventory: [
				{ title: 'Scan Receipt', url: '/inventory/scan', icon: ScanLine },
				{ title: 'LINE Store', url: '/inventory/store', icon: Boxes },
				{ title: 'Issue to WO', url: '/inventory/issues', icon: ArrowLeftRight },
				{ title: 'Traceability', url: '/admin/traceability', icon: ArrowLeftRight }
			],
			Delivery: [
				{ title: 'PC Store', url: '/delivery/store', icon: PackageOpen },
				{ title: 'Split Labels', url: '/delivery/split', icon: ArrowLeftRight },
				{ title: 'Shipments', url: '/delivery/shipments', icon: Truck },
				{ title: 'Traceability', url: '/admin/traceability', icon: ArrowLeftRight }
			]
		},
		PLANNER: [
			{ title: 'Work Orders', url: '/planner/work-orders', icon: ClipboardList },
			{ title: 'Traceability', url: '/admin/traceability', icon: ArrowLeftRight }
		],
		MPC: [
			{ title: 'Receive Material', url: '/mpc/receive', icon: ScanLine },
			{ title: 'Raw Material Stock', url: '/mpc/stock', icon: Boxes },
			{ title: 'Issue Material', url: '/mpc/issues', icon: ArrowLeftRight },
			{ title: 'Traceability', url: '/admin/traceability', icon: ArrowLeftRight }
		],
		STAMPING: [
			{ title: 'Work Orders', url: '/stamping/work-orders', icon: ClipboardList },
			{ title: 'Repairs', url: '/stamping/repairs', icon: Settings },
			{ title: 'Traceability', url: '/admin/traceability', icon: ArrowLeftRight }
		],
		INVENTORY: [
			{ title: 'Scan Receipt', url: '/inventory/scan', icon: ScanLine },
			{ title: 'LINE Store', url: '/inventory/store', icon: Boxes },
			{ title: 'Issue to WO', url: '/inventory/issues', icon: ArrowLeftRight },
			{ title: 'Traceability', url: '/admin/traceability', icon: ArrowLeftRight }
		],
		DELIVERY: [
			{ title: 'PC Store', url: '/delivery/store', icon: PackageOpen },
			{ title: 'Split Labels', url: '/delivery/split', icon: ArrowLeftRight },
			{ title: 'Shipments', url: '/delivery/shipments', icon: Truck },
			{ title: 'Traceability', url: '/admin/traceability', icon: ArrowLeftRight }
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

	type NavItem = { title: string; url: string; icon?: any };
	type NavAdmin = Record<string, NavItem[]>;

	const userStore = writable<User | null>(null);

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
				class="flex h-8 w-8 items-center justify-center rounded-md bg-gradient-to-br from-sky-500 to-indigo-600 text-sm font-bold text-white shadow-md dark:shadow-indigo-500/20"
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
							<Sidebar.MenuButton isActive={currentPath === '/'}>
								<LayoutDashboard class="mr-2 h-4 w-4" />
								Dashboard
							</Sidebar.MenuButton>
						</a>
					</Sidebar.MenuItem>
					{#if $userStore && $userStore.role === 'ADMIN' && $navAdminItems}
						{#each Object.entries($navAdminItems) as [category, items]}
							<Sidebar.GroupLabel class="mt-2">{category}</Sidebar.GroupLabel>
							{#each items as item}
								<Sidebar.MenuItem>
									<a href={item.url} class="w-full">
										<Sidebar.MenuButton isActive={currentPath.startsWith(item.url)}>
											{#if item.icon}
												<item.icon class="mr-2 h-4 w-4" />
											{/if}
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
											{#if itemObj.icon}
												<itemObj.icon class="mr-2 h-4 w-4" />
											{/if}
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
				<button
					onclick={toggleMode}
					class="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
					aria-label="Toggle theme"
				>
					{#if currentMode === 'light'}
						<Moon class="h-4 w-4" />
					{:else}
						<Sun class="h-4 w-4" />
					{/if}
				</button>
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
