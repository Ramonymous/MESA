import { db } from '$lib/server/db/index';
import { repairs, work_order_outputs, work_orders, products } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { fail } from '@sveltejs/kit';
import { requireRole } from '$lib/server/auth';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	requireRole(locals, 'STAMPING', 'ADMIN');
	const rows = await db
		.select({
			id: repairs.id,
			shift: repairs.shift,
			quantity_in: repairs.quantity_in,
			status: repairs.status,
			recorded_at: repairs.recorded_at,
			wo_number: work_orders.wo_number,
			product_code: products.code,
			work_order_id: work_orders.id
		})
		.from(repairs)
		.innerJoin(work_order_outputs, eq(repairs.work_order_output_id, work_order_outputs.id))
		.innerJoin(work_orders, eq(work_order_outputs.work_order_id, work_orders.id))
		.leftJoin(products, eq(work_order_outputs.product_id, products.id));
	return { repairs: rows };
};

export const actions: Actions = {
	startRepair: async ({ request, locals }) => {
		requireRole(locals, 'STAMPING', 'ADMIN');
		const data = await request.formData();
		const id = Number(data.get('id'));
		await db.update(repairs).set({ status: 'IN_REPAIR' }).where(eq(repairs.id, id));
		return { success: true };
	}
};
