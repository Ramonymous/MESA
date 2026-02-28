import { db } from '$lib/server/db/index';
import {
	work_orders,
	products,
	product_groups,
	users,
	work_order_outputs,
	work_order_issues
} from '$lib/server/db/schema';
import { eq, desc, like, and, sql } from 'drizzle-orm';
import { fail } from '@sveltejs/kit';
import { requireRole } from '$lib/server/auth';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => {
	requireRole(locals, 'PLANNER', 'ADMIN');

	const search = url.searchParams.get('search')?.trim() || '';
	const status = url.searchParams.get('status')?.trim() || '';
	const type = url.searchParams.get('type')?.trim() || '';
	const dateFrom = url.searchParams.get('dateFrom')?.trim() || '';
	const dateTo = url.searchParams.get('dateTo')?.trim() || '';

	const conditions = [];

	if (search) {
		conditions.push(like(work_orders.wo_number, `%${search}%`));
	}
	if (status) {
		conditions.push(eq(work_orders.status, status as any));
	}
	if (type) {
		conditions.push(eq(work_orders.type, type as any));
	}
	if (dateFrom) {
		conditions.push(sql`${work_orders.scheduled_date} >= ${dateFrom}`);
	}
	if (dateTo) {
		conditions.push(sql`${work_orders.scheduled_date} <= ${dateTo}`);
	}

	const rows = await db
		.select({
			id: work_orders.id,
			wo_number: work_orders.wo_number,
			type: work_orders.type,
			status: work_orders.status,
			quantity: work_orders.quantity,
			scheduled_date: work_orders.scheduled_date,
			created_at: work_orders.created_at,
			product_code: products.code,
			product_category: products.category,
			group_name: product_groups.name,
			created_by_name: users.name
		})
		.from(work_orders)
		.leftJoin(products, eq(work_orders.product_id, products.id))
		.leftJoin(product_groups, eq(work_orders.group_id, product_groups.id))
		.leftJoin(users, eq(work_orders.created_by, users.id))
		.where(conditions.length > 0 ? and(...conditions) : undefined)
		.orderBy(desc(work_orders.id));

	const enrichedRows = await Promise.all(
		rows.map(async (row) => {
			let totalOk = 0;
			let totalOutput = 0;

			if (row.status === 'COMPLETED' || row.status === 'IN_PROGRESS') {
				const outputs = await db
					.select({
						ok: sql<number>`COALESCE(SUM(${work_order_outputs.quantity_ok}), 0)`,
						repair: sql<number>`COALESCE(SUM(${work_order_outputs.quantity_repair}), 0)`
					})
					.from(work_order_outputs)
					.where(eq(work_order_outputs.work_order_id, row.id));

				if (outputs.length > 0) {
					totalOk = Number(outputs[0].ok) + Number(outputs[0].repair);
				}

				if (row.status === 'COMPLETED') {
					totalOutput = row.quantity;
				}
			}

			const progress = row.quantity > 0 ? Math.round((totalOk / row.quantity) * 100) : 0;

			return { ...row, totalOk, progress };
		})
	);

	return {
		workOrders: enrichedRows,
		filters: { search, status, type, dateFrom, dateTo }
	};
};

export const actions: Actions = {
	cancel: async ({ request, locals }) => {
		requireRole(locals, 'PLANNER', 'ADMIN');
		const data = await request.formData();
		const id = Number(data.get('id'));
		const [wo] = await db
			.select({ status: work_orders.status })
			.from(work_orders)
			.where(eq(work_orders.id, id))
			.limit(1);
		if (!wo) return fail(404, { error: 'Work order not found' });
		if (wo.status !== 'DRAFT')
			return fail(400, { error: 'Only DRAFT work orders can be cancelled' });
		await db.update(work_orders).set({ status: 'CANCELLED' }).where(eq(work_orders.id, id));
		return { success: true };
	}
};
