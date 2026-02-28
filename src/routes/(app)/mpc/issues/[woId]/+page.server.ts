import { db } from '$lib/server/db/index';
import {
	work_orders,
	work_order_issues,
	product_lots,
	products,
	product_groups,
	bill_of_materials
} from '$lib/server/db/schema';
import { eq, and, inArray, sql } from 'drizzle-orm';
import { error, fail } from '@sveltejs/kit';
import { requireRole } from '$lib/server/auth';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params }) => {
	requireRole(locals, 'MPC', 'ADMIN');
	const woId = Number(params.woId);

	const [wo] = await db
		.select({
			id: work_orders.id,
			wo_number: work_orders.wo_number,
			type: work_orders.type,
			status: work_orders.status,
			quantity: work_orders.quantity,
			product_id: work_orders.product_id,
			product_code: products.code,
			group_name: product_groups.name
		})
		.from(work_orders)
		.leftJoin(products, eq(work_orders.product_id, products.id))
		.leftJoin(product_groups, eq(work_orders.group_id, product_groups.id))
		.where(eq(work_orders.id, woId))
		.limit(1);

	if (!wo) error(404, 'Work order not found');

	let requiredProductIds: number[] = [];
	if (wo.product_id) {
		const bomItems = await db
			.select({ component_product_id: bill_of_materials.component_product_id })
			.from(bill_of_materials)
			.where(eq(bill_of_materials.product_id, wo.product_id));
		requiredProductIds = bomItems.map((b) => b.component_product_id).filter(Boolean) as number[];
	}

	const issuedLotIds = await db
		.select({ product_lot_id: work_order_issues.product_lot_id })
		.from(work_order_issues)
		.where(eq(work_order_issues.work_order_id, woId));
	const issuedIds = issuedLotIds.map((r) => r.product_lot_id).filter(Boolean) as number[];

	const issuedQuantities: Record<number, number> = {};
	const issuedResults = await db
		.select({
			product_lot_id: work_order_issues.product_lot_id,
			total_issued: sql<number>`SUM(${work_order_issues.quantity})`
		})
		.from(work_order_issues)
		.where(eq(work_order_issues.status, 'CONFIRMED'))
		.groupBy(work_order_issues.product_lot_id);

	for (const r of issuedResults) {
		issuedQuantities[r.product_lot_id] = Number(r.total_issued);
	}

	const rawMaterialCategories = [
		'RAW_MATERIALS_COIL',
		'RAW_MATERIALS_BLANKING',
		'RAW_MATERIALS_BLANKING_SEPARATING',
		'RAW_MATERIALS_SHEET',
		'RAW_MATERIALS_SHEET_SEPARATING',
		'STANDARD_PARTS'
	];

	let baseCondition = and(
		eq(product_lots.is_active, 1),
		sql`${product_lots.source} IN ('PURCHASED', 'PRODUCED')`
	);

	if (requiredProductIds.length > 0) {
		baseCondition = and(baseCondition, inArray(product_lots.product_id, requiredProductIds));
	}

	const allLots = await db
		.select({
			id: product_lots.id,
			lot_number: product_lots.lot_number,
			quantity: product_lots.quantity,
			received_date: product_lots.received_date,
			product_code: products.code,
			product_category: products.category,
			weight_per_sheet: products.meta_data
		})
		.from(product_lots)
		.innerJoin(products, eq(product_lots.product_id, products.id))
		.where(baseCondition);

	const availableLots: any[] = [];
	for (const lot of allLots) {
		const issuedQty = issuedQuantities[lot.id] || 0;
		const availableQty = lot.quantity - issuedQty;

		if (availableQty <= 0) continue;
		if (issuedIds.includes(lot.id)) continue;

		availableLots.push({
			...lot,
			available_qty: availableQty
		});
	}

	const draftIssues = await db
		.select({
			id: work_order_issues.id,
			quantity: work_order_issues.quantity,
			status: work_order_issues.status,
			lot_number: product_lots.lot_number,
			product_code: products.code,
			product_category: products.category,
			weight_per_sheet: products.meta_data
		})
		.from(work_order_issues)
		.innerJoin(product_lots, eq(work_order_issues.product_lot_id, product_lots.id))
		.innerJoin(products, eq(product_lots.product_id, products.id))
		.where(eq(work_order_issues.work_order_id, woId));

	return { wo, availableLots, draftIssues, requiredProductIds };
};

export const actions: Actions = {
	addIssue: async ({ request, locals, params }) => {
		const user = requireRole(locals, 'MPC', 'ADMIN');
		const woId = Number(params.woId);
		const data = await request.formData();
		const product_lot_id = Number(data.get('product_lot_id'));
		const quantity = Number(data.get('quantity') ?? 0);

		if (!product_lot_id || quantity < 1)
			return fail(400, { error: 'Select a lot and enter quantity' });

		await db.insert(work_order_issues).values({
			work_order_id: woId,
			product_lot_id,
			quantity,
			status: 'DRAFT',
			issued_by: user.id,
			issued_at: new Date().toISOString().slice(0, 10)
		});
		return { success: true };
	},

	removeIssue: async ({ request, locals }) => {
		requireRole(locals, 'MPC', 'ADMIN');
		const data = await request.formData();
		const id = Number(data.get('id'));
		await db.delete(work_order_issues).where(eq(work_order_issues.id, id));
		return { success: true };
	},

	confirmIssue: async ({ locals, params }) => {
		const user = requireRole(locals, 'MPC', 'ADMIN');
		const woId = Number(params.woId);

		const draftIssues = await db
			.select({ id: work_order_issues.id })
			.from(work_order_issues)
			.where(and(eq(work_order_issues.work_order_id, woId), eq(work_order_issues.status, 'DRAFT')));

		if (draftIssues.length === 0) return fail(400, { error: 'No draft issues to confirm' });

		const now = new Date().toISOString().slice(0, 10);
		await db.transaction(async (tx) => {
			await tx
				.update(work_order_issues)
				.set({ status: 'CONFIRMED', confirmed_by: user.id, confirmed_at: now })
				.where(
					and(eq(work_order_issues.work_order_id, woId), eq(work_order_issues.status, 'DRAFT'))
				);

			await tx
				.update(work_orders)
				.set({ status: 'IN_PROGRESS' })
				.where(and(eq(work_orders.id, woId), eq(work_orders.status, 'DRAFT')));
		});
		return { success: true };
	}
};
