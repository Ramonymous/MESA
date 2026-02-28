<script lang="ts">
	const STATUS_COLORS: Record<string, string> = {
		DRAFT: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
		IN_PROGRESS: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300',
		CONFIRMING: 'bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300',
		COMPLETED: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300',
		CANCELLED: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300',
		PENDING: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300',
		SHIPPED: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300',
		CONFIRMED: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300',
		ACTIVE: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300',
		ISSUED: 'bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300',
		IN_REPAIR: 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300',
	};

	let { status }: { status: string } = $props();
	const colorClass = $derived(STATUS_COLORS[status] ?? 'bg-gray-100 text-gray-700');
</script>

<span class="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium {colorClass}">
	{status.replace(/_/g, ' ')}
</span>
