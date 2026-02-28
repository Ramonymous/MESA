import { db } from '$lib/server/db/index';
import { work_orders, repairs, inventories, shipments } from '$lib/server/db/schema';
import { eq, and, count } from 'drizzle-orm';
import { requireRole } from '$lib/server/auth';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) return { stats: {} };
	const role = locals.user.role;
	const stats: Record<string, number> = {};

	if (role === 'ADMIN' || role === 'PLANNER') {
		const [r] = await db.select({ value: count() }).from(work_orders).where(eq(work_orders.status, 'DRAFT'));
		stats.draft_wo = r.value;
		const [r2] = await db.select({ value: count() }).from(work_orders).where(eq(work_orders.status, 'IN_PROGRESS'));
		stats.inprogress_wo = r2.value;
	}
	if (role === 'STAMPING') {
		const [r] = await db.select({ value: count() }).from(work_orders).where(eq(work_orders.status, 'IN_PROGRESS'));
		stats.inprogress_wo = r.value;
		const [r2] = await db.select({ value: count() }).from(repairs).where(eq(repairs.status, 'PENDING'));
		stats.pending_repairs = r2.value;
	}
	if (role === 'MPC') {
		const [r] = await db.select({ value: count() }).from(work_orders).where(eq(work_orders.status, 'DRAFT'));
		stats.draft_wo = r.value;
	}
	if (role === 'INVENTORY') {
		const [r] = await db.select({ value: count() }).from(inventories).where(and(eq(inventories.store, 'LINE_STORE'), eq(inventories.status, 'PENDING')));
		stats.pending_scan = r.value;
		const [r2] = await db.select({ value: count() }).from(inventories).where(and(eq(inventories.store, 'LINE_STORE'), eq(inventories.status, 'ACTIVE')));
		stats.active_store = r2.value;
	}
	if (role === 'DELIVERY') {
		const [r] = await db.select({ value: count() }).from(inventories).where(and(eq(inventories.store, 'PC_STORE'), eq(inventories.status, 'ACTIVE')));
		stats.pc_store = r.value;
		const [r2] = await db.select({ value: count() }).from(shipments).where(eq(shipments.status, 'DRAFT'));
		stats.draft_shipments = r2.value;
	}

	return { stats };
};
