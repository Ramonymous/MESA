import { db } from '$lib/server/db/index';
import { work_orders, products, product_groups } from '$lib/server/db/schema';
import { eq, inArray, ne, and } from 'drizzle-orm';
import { requireRole } from '$lib/server/auth';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	requireRole(locals, 'STAMPING', 'ADMIN');
	const rows = await db
		.select({
			id: work_orders.id,
			wo_number: work_orders.wo_number,
			type: work_orders.type,
			status: work_orders.status,
			quantity: work_orders.quantity,
			scheduled_date: work_orders.scheduled_date,
			product_code: products.code,
			group_name: product_groups.name
		})
		.from(work_orders)
		.leftJoin(products, eq(work_orders.product_id, products.id))
		.leftJoin(product_groups, eq(work_orders.group_id, product_groups.id))
		.where(
			and(
				inArray(work_orders.type, ['BLANKING', 'STAMPING'] as any[]),
				ne(work_orders.status, 'DRAFT')
			)
		);
	return { workOrders: rows };
};
