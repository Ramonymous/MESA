<script lang="ts">
	import * as Sidebar from '$lib/components/ui/sidebar';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import * as AlertDialog from '$lib/components/ui/alert-dialog';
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
		Moon,
		GitMerge,
		LogOut,
		ChevronDown
	} from '@lucide/svelte';
	import { toggleMode, mode } from 'mode-watcher';

	let { user } = $props<{ user: User | null }>();
	let showLogoutDialog = $state(false);

	type User = {
		id: number;
		name: string;
		email: string;
		role: string;
		permissions: string[];
	};

	const currentMode = $derived(mode.current);

	const NAV_BY_ROLE: Record<string, any> = {
		ADMIN: {
			Admin: [
				{ title: 'Product Groups', url: '/admin/product-groups', icon: Boxes },
				{ title: 'Products', url: '/admin/products', icon: Package },
				{ title: 'Bill of Materials', url: '/admin/bom', icon: FileText },
				{ title: 'Users', url: '/admin/users', icon: Users }
			],
			Planner: [{ title: 'Work Orders', url: '/planner/work-orders', icon: ClipboardList }],
			'MPC RM': [
				{ title: 'Stock', url: '/mpc/stock', icon: Boxes },
				{ title: 'Receive', url: '/mpc/receive', icon: ScanLine },
				{ title: 'Issue', url: '/mpc/issues', icon: ArrowLeftRight }
			],
			'MPC STD': [
				{ title: 'Stock', url: '/mpc/stock-std', icon: Boxes },
				{ title: 'Receive', url: '/mpc/receive-std', icon: ScanLine },
				{ title: 'Issue', url: '/mpc/issues-std', icon: ArrowLeftRight }
			],
			Stamping: [
				{ title: 'Work Orders', url: '/stamping/work-orders', icon: ClipboardList },
				{ title: 'Output History', url: '/stamping/outputs', icon: FileText },
				{ title: 'Repairs', url: '/stamping/repairs', icon: Settings }
			],
			Inventory: [
				{ title: 'Scan Receipt', url: '/inventory/scan', icon: ScanLine },
				{ title: 'LINE Store', url: '/inventory/store', icon: Boxes },
				{ title: 'Issue to WO', url: '/inventory/issues', icon: ArrowLeftRight }
			],
			Delivery: [
				{ title: 'PC Store', url: '/delivery/store', icon: PackageOpen },
				{ title: 'Split Labels', url: '/delivery/split', icon: ArrowLeftRight },
				{ title: 'Merge Labels', url: '/delivery/merge', icon: GitMerge },
				{ title: 'Shipments', url: '/delivery/shipments', icon: Truck }
			]
		},
		PLANNER: [{ title: 'Work Orders', url: '/planner/work-orders', icon: ClipboardList }],
		'MPC RM': [
			{ title: 'Stock', url: '/mpc/stock', icon: Boxes },
			{ title: 'Receive', url: '/mpc/receive', icon: ScanLine },
			{ title: 'Issue', url: '/mpc/issues', icon: ArrowLeftRight }
		],
		'MPC STD': [
			{ title: 'Stock', url: '/mpc/stock-std', icon: Boxes },
			{ title: 'Receive', url: '/mpc/receive-std', icon: ScanLine },
			{ title: 'Issue', url: '/mpc/issues-std', icon: ArrowLeftRight }
		],
		STAMPING: [
			{ title: 'Work Orders', url: '/stamping/work-orders', icon: ClipboardList },
			{ title: 'Repairs', url: '/stamping/repairs', icon: Settings }
		],
		INVENTORY: [
			{ title: 'Scan Receipt', url: '/inventory/scan', icon: ScanLine },
			{ title: 'LINE Store', url: '/inventory/store', icon: Boxes },
			{ title: 'Issue to WO', url: '/inventory/issues', icon: ArrowLeftRight }
		],
		DELIVERY: [
			{ title: 'PC Store', url: '/delivery/store', icon: PackageOpen },
			{ title: 'Split Labels', url: '/delivery/split', icon: ArrowLeftRight },
			{ title: 'Merge Labels', url: '/delivery/merge', icon: GitMerge },
			{ title: 'Shipments', url: '/delivery/shipments', icon: Truck }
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

	const navGroupedItems = derived(userStore, ($user) => {
		if (!$user) return null;
		const items = NAV_BY_ROLE[$user.role];
		if (!items) return null;
		// Check if it's a grouped object (has nested objects with arrays) or a flat array
		if (Array.isArray(items)) return null;
		return items as NavAdmin;
	});
	const navItems = derived(userStore, ($user) => {
		if (!$user) return [] as NavItem[];
		const items = NAV_BY_ROLE[$user.role];
		if (!items || !Array.isArray(items)) return [] as NavItem[];
		return items as NavItem[];
	});
	const currentPath = $derived(page.url.pathname);
	function isActive(path: string, url: string): boolean {
		return path === url || path.startsWith(url + '/');
	}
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
						<a href="/traceability" class="w-full">
							<Sidebar.MenuButton isActive={isActive(currentPath, '/traceability')}>
								<ArrowLeftRight class="mr-2 h-4 w-4" />
								Traceability
							</Sidebar.MenuButton>
						</a>
					</Sidebar.MenuItem>
					{#if $userStore && $userStore.role === 'ADMIN' && $navGroupedItems}
						{#each Object.entries($navGroupedItems) as [category, items]}
							<Sidebar.GroupLabel class="mt-2">{category}</Sidebar.GroupLabel>
							{#each items as item}
								<Sidebar.MenuItem>
									<a href={item.url} class="w-full">
										<Sidebar.MenuButton isActive={isActive(currentPath, item.url)}>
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
										<Sidebar.MenuButton isActive={isActive(currentPath, itemObj.url)}>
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
			<DropdownMenu.Root>
				<DropdownMenu.Trigger>
					<button
						class="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-muted"
					>
						<div
							class="flex h-8 w-8 items-center justify-center rounded-full bg-muted text-sm font-medium"
						>
							{$userStore.name.charAt(0).toUpperCase()}
						</div>
						<div class="min-w-0 flex-1 text-left">
							<p class="truncate font-medium">{$userStore.name}</p>
							<p class="truncate text-xs text-muted-foreground">
								{ROLE_LABELS[$userStore.role] ?? $userStore.role}
							</p>
						</div>
						<ChevronDown class="h-4 w-4 text-muted-foreground" />
					</button>
				</DropdownMenu.Trigger>
				<DropdownMenu.Content class="w-56" align="start" side="top">
					<DropdownMenu.Item onclick={toggleMode}>
						{#if currentMode === 'light'}
							<Moon class="mr-2 h-4 w-4" />
							<span>Dark Mode</span>
						{:else}
							<Sun class="mr-2 h-4 w-4" />
							<span>Light Mode</span>
						{/if}
					</DropdownMenu.Item>
					<DropdownMenu.Separator />
					<DropdownMenu.Item onclick={() => (showLogoutDialog = true)} class="text-red-600">
						<LogOut class="mr-2 h-4 w-4" />
						<span>Logout</span>
					</DropdownMenu.Item>
				</DropdownMenu.Content>
			</DropdownMenu.Root>

			<AlertDialog.Root open={showLogoutDialog} onOpenChange={(open) => (showLogoutDialog = open)}>
				<AlertDialog.Trigger />
				<AlertDialog.Portal>
					<AlertDialog.Overlay class="fixed inset-0 z-50 bg-black/80" />
					<AlertDialog.Content
						class="fixed top-[50%] left-[50%] z-50 grid w-full max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4 border bg-background p-6 shadow-lg duration-200 sm:rounded-lg"
					>
						<AlertDialog.Header>
							<AlertDialog.Title>Confirm Logout</AlertDialog.Title>
							<AlertDialog.Description>
								Are you sure you want to log out? Any unsaved changes will be lost.
							</AlertDialog.Description>
						</AlertDialog.Header>
						<AlertDialog.Footer>
							<AlertDialog.Cancel>Cancel</AlertDialog.Cancel>
							<form method="POST" action="/logout">
								<AlertDialog.Action type="submit" class="bg-red-600 hover:bg-red-700">
									Logout
								</AlertDialog.Action>
							</form>
						</AlertDialog.Footer>
					</AlertDialog.Content>
				</AlertDialog.Portal>
			</AlertDialog.Root>
		{/if}
	</Sidebar.Footer>
	<Sidebar.Rail />
</Sidebar.Root>
