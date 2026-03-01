import { db } from '$lib/server/db/index';
import {
	work_orders,
	work_order_outputs,
	repairs,
	inventories,
	shipments,
	product_lots,
	products
} from '$lib/server/db/schema';
import { eq, and, count, sql, desc, inArray } from 'drizzle-orm';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) return { stats: {}, recentWOs: [], flowCounts: null };
	const role = locals.user.role;
	const stats: Record<string, number> = {};

	// Role-specific stats
	if (role === 'ADMIN' || role === 'PLANNER') {
		const [r] = await db
			.select({ value: count() })
			.from(work_orders)
			.where(eq(work_orders.status, 'DRAFT'));
		stats.draft_wo = r.value;
		const [r2] = await db
			.select({ value: count() })
			.from(work_orders)
			.where(eq(work_orders.status, 'IN_PROGRESS'));
		stats.inprogress_wo = r2.value;
		const [r3] = await db
			.select({ value: count() })
			.from(work_orders)
			.where(eq(work_orders.status, 'COMPLETED'));
		stats.completed_wo = r3.value;
	}
	if (role === 'STAMPING' || role === 'ADMIN') {
		const [r] = await db
			.select({ value: count() })
			.from(work_orders)
			.where(eq(work_orders.status, 'IN_PROGRESS'));
		stats.inprogress_wo = r.value;
		const [r2] = await db
			.select({ value: count() })
			.from(repairs)
			.where(eq(repairs.status, 'PENDING'));
		stats.pending_repairs = r2.value;
	}
	if (role === 'MPC' || role === 'ADMIN') {
		const [r] = await db
			.select({ value: count() })
			.from(work_orders)
			.where(eq(work_orders.status, 'DRAFT'));
		stats.draft_wo = r.value;
	}
	if (role === 'INVENTORY' || role === 'ADMIN') {
		const [r] = await db
			.select({ value: count() })
			.from(inventories)
			.where(
				and(eq(inventories.store, 'LINE_STORE'), eq(inventories.status, 'PENDING'))
			);
		stats.pending_scan = r.value;
		const [r2] = await db
			.select({ value: count() })
			.from(inventories)
			.where(
				and(eq(inventories.store, 'LINE_STORE'), eq(inventories.status, 'ACTIVE'))
			);
		stats.active_store = r2.value;
	}
	if (role === 'DELIVERY' || role === 'ADMIN') {
		const [r] = await db
			.select({ value: count() })
			.from(inventories)
			.where(
				and(eq(inventories.store, 'PC_STORE'), eq(inventories.status, 'ACTIVE'))
			);
		stats.pc_store = r.value;
		const [r2] = await db
			.select({ value: count() })
			.from(shipments)
			.where(eq(shipments.status, 'DRAFT'));
		stats.draft_shipments = r2.value;
	}

	// Recent work orders (all roles can see)
	const recentWOs = await db
		.select({
			wo_number: work_orders.wo_number,
			type: work_orders.type,
			status: work_orders.status,
			quantity: work_orders.quantity,
			scheduled_date: work_orders.scheduled_date,
			created_at: work_orders.created_at,
			product_code: products.code
		})
		.from(work_orders)
		.leftJoin(products, eq(work_orders.product_id, products.id))
		.orderBy(desc(work_orders.created_at))
		.limit(8);

	// Production flow counts (for ADMIN/PLANNER overview)
	let flowCounts = null;
	if (role === 'ADMIN' || role === 'PLANNER') {
		const [rawMat] = await db
			.select({ value: count() })
			.from(product_lots)
			.where(eq(product_lots.source, 'PURCHASED'));

		const [woTotal] = await db.select({ value: count() }).from(work_orders);

		const [lineStore] = await db
			.select({ value: count() })
			.from(inventories)
			.where(
				and(
					eq(inventories.store, 'LINE_STORE'),
					inArray(inventories.status, ['PENDING', 'ACTIVE'])
				)
			);

		const [pcStore] = await db
			.select({ value: count() })
			.from(inventories)
			.where(
				and(
					eq(inventories.store, 'PC_STORE'),
					inArray(inventories.status, ['PENDING', 'ACTIVE'])
				)
			);

		const [shipped] = await db
			.select({ value: count() })
			.from(shipments)
			.where(eq(shipments.status, 'SHIPPED'));

		flowCounts = {
			raw_materials: rawMat.value,
			work_orders: woTotal.value,
			line_store: lineStore.value,
			pc_store: pcStore.value,
			shipped: shipped.value
		};
	}

	return { stats, recentWOs, flowCounts };
};
