import { db } from '$lib/server/db/index';
import { work_order_outputs, work_orders, products, product_lots } from '$lib/server/db/schema';
import { eq, desc, inArray } from 'drizzle-orm';
import { requireRole } from '$lib/server/auth';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	requireRole(locals, 'STAMPING', 'ADMIN');

	const outputs = await db
		.select({
			id: work_order_outputs.id,
			lot_id: product_lots.id,
			lot_number: work_order_outputs.lot_number,
			shift: work_order_outputs.shift,
			quantity_ok: work_order_outputs.quantity_ok,
			quantity_repair: work_order_outputs.quantity_repair,
			quantity_ng: work_order_outputs.quantity_ng,
			recorded_at: work_order_outputs.recorded_at,
			wo_number: work_orders.wo_number,
			wo_type: work_orders.type,
			product_code: products.code,
			product_category: products.category
		})
		.from(work_order_outputs)
		.innerJoin(work_orders, eq(work_order_outputs.work_order_id, work_orders.id))
		.innerJoin(products, eq(work_order_outputs.product_id, products.id))
		.leftJoin(product_lots, eq(product_lots.work_order_output_id, work_order_outputs.id))
		.where(inArray(work_orders.type, ['BLANKING', 'STAMPING'] as any[]))
		.orderBy(desc(work_order_outputs.id));

	return { outputs };
};
