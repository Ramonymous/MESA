<script lang="ts">
	import * as Breadcrumb from '$lib/components/ui/breadcrumb';
	import { Separator } from '$lib/components/ui/separator';
	import * as Sidebar from '$lib/components/ui/sidebar';

	let {
		breadcrumbs = []
	}: {
		breadcrumbs?: { label: string; href?: string }[];
	} = $props();
</script>

<header
	class="relative sticky top-0 z-10 flex h-16 shrink-0 items-center gap-2 overflow-hidden border-b bg-background px-4 dark:after:absolute dark:after:inset-0 dark:after:-z-10 dark:after:bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,rgba(99,102,241,0.08),transparent)]"
>
	<Sidebar.Trigger class="-ms-1" />
	<Separator orientation="vertical" class="me-2 h-4" />
	<Breadcrumb.Root>
		<Breadcrumb.List>
			{#each breadcrumbs as crumb, i}
				{#if i > 0}
					<Breadcrumb.Separator />
				{/if}
				<Breadcrumb.Item>
					{#if crumb.href && i < breadcrumbs.length - 1}
						<Breadcrumb.Link href={crumb.href}>{crumb.label}</Breadcrumb.Link>
					{:else}
						<Breadcrumb.Page>{crumb.label}</Breadcrumb.Page>
					{/if}
				</Breadcrumb.Item>
			{/each}
		</Breadcrumb.List>
	</Breadcrumb.Root>
</header>
