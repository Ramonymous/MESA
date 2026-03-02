import { db } from '$lib/server/db/index';
import {
	work_orders,
	work_order_issues,
	inventories,
	product_lots,
	products,
	product_groups
} from '$lib/server/db/schema';
import { eq, and } from 'drizzle-orm';
import { error, fail } from '@sveltejs/kit';
import { requireRole } from '$lib/server/auth';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params }) => {
	requireRole(locals, 'INVENTORY', 'ADMIN');
	const woId = Number(params.woId);

	const [wo] = await db
		.select({
			id: work_orders.id,
			wo_number: work_orders.wo_number,
			type: work_orders.type,
			status: work_orders.status,
			quantity: work_orders.quantity,
			product_code: products.code,
			group_name: product_groups.name
		})
		.from(work_orders)
		.leftJoin(products, eq(work_orders.product_id, products.id))
		.leftJoin(product_groups, eq(work_orders.group_id, product_groups.id))
		.where(eq(work_orders.id, woId))
		.limit(1);

	if (!wo) error(404, 'Work order not found');

	// ACTIVE LINE_STORE inventories
	const lineStoreLots = await db
		.select({
			id: inventories.id,
			quantity: inventories.quantity,
			lot_number: product_lots.lot_number,
			product_code: products.code,
			product_lot_id: inventories.product_lot_id
		})
		.from(inventories)
		.innerJoin(product_lots, eq(inventories.product_lot_id, product_lots.id))
		.innerJoin(products, eq(product_lots.product_id, products.id))
		.where(and(eq(inventories.store, 'LINE_STORE'), eq(inventories.status, 'ACTIVE')));

	const issues = await db
		.select({
			id: work_order_issues.id,
			quantity: work_order_issues.quantity,
			status: work_order_issues.status,
			lot_number: product_lots.lot_number,
			product_code: products.code
		})
		.from(work_order_issues)
		.innerJoin(product_lots, eq(work_order_issues.product_lot_id, product_lots.id))
		.innerJoin(products, eq(product_lots.product_id, products.id))
		.where(eq(work_order_issues.work_order_id, woId));

	return { wo, lineStoreLots, issues };
};

export const actions: Actions = {
	addIssue: async ({ request, locals, params }) => {
		const user = requireRole(locals, 'INVENTORY', 'ADMIN');
		const woId = Number(params.woId);
		const data = await request.formData();
		const product_lot_id = Number(data.get('product_lot_id'));
		const quantity = Number(data.get('quantity') ?? 0);

		if (!product_lot_id || quantity < 1) return fail(400, { error: 'Select a lot and quantity' });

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
		requireRole(locals, 'INVENTORY', 'ADMIN');
		const data = await request.formData();
		const id = Number(data.get('id'));
		await db.delete(work_order_issues).where(eq(work_order_issues.id, id));
		return { success: true };
	},

	confirmIssue: async ({ locals, params }) => {
		const user = requireRole(locals, 'INVENTORY', 'ADMIN');
		const woId = Number(params.woId);

		const draftIssues = await db
			.select({
				id: work_order_issues.id,
				product_lot_id: work_order_issues.product_lot_id,
				quantity: work_order_issues.quantity
			})
			.from(work_order_issues)
			.where(and(eq(work_order_issues.work_order_id, woId), eq(work_order_issues.status, 'DRAFT')));

		if (draftIssues.length === 0) return fail(400, { error: 'No draft issues to confirm' });

		const now = new Date().toISOString().slice(0, 10);
		await db.transaction(async (tx) => {
			// Confirm issues
			await tx
				.update(work_order_issues)
				.set({ status: 'CONFIRMED', confirmed_by: user.id, confirmed_at: now })
				.where(
					and(eq(work_order_issues.work_order_id, woId), eq(work_order_issues.status, 'DRAFT'))
				);

			// Update inventory: partial reduce or full ISSUED
			for (const issue of draftIssues) {
				if (issue.product_lot_id) {
					const [inv] = await tx
						.select({ id: inventories.id, quantity: inventories.quantity })
						.from(inventories)
						.where(
							and(
								eq(inventories.product_lot_id, issue.product_lot_id),
								eq(inventories.store, 'LINE_STORE'),
								eq(inventories.status, 'ACTIVE')
							)
						)
						.limit(1);

					if (!inv) continue;

					if (issue.quantity >= inv.quantity) {
						await tx
							.update(inventories)
							.set({ status: 'ISSUED' })
							.where(eq(inventories.id, inv.id));
					} else {
						await tx
							.update(inventories)
							.set({ quantity: inv.quantity - issue.quantity })
							.where(eq(inventories.id, inv.id));
					}
				}
			}

			// WO → IN_PROGRESS
			await tx
				.update(work_orders)
				.set({ status: 'IN_PROGRESS' })
				.where(and(eq(work_orders.id, woId), eq(work_orders.status, 'DRAFT')));
		});
		return { success: true };
	}
};
