import { db } from '$lib/server/db/index';
import {
	repairs,
	work_order_outputs,
	work_orders,
	product_lots,
	products
} from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { error, fail } from '@sveltejs/kit';
import { requireRole } from '$lib/server/auth';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params }) => {
	requireRole(locals, 'STAMPING', 'ADMIN');
	const id = Number(params.id);

	const [repair] = await db
		.select({
			id: repairs.id,
			shift: repairs.shift,
			quantity_in: repairs.quantity_in,
			quantity_ok: repairs.quantity_ok,
			quantity_ng: repairs.quantity_ng,
			ng_reason: repairs.ng_reason,
			status: repairs.status,
			recorded_at: repairs.recorded_at,
			wo_number: work_orders.wo_number,
			product_code: products.code,
			product_id: work_order_outputs.product_id
		})
		.from(repairs)
		.innerJoin(work_order_outputs, eq(repairs.work_order_output_id, work_order_outputs.id))
		.innerJoin(work_orders, eq(work_order_outputs.work_order_id, work_orders.id))
		.leftJoin(products, eq(work_order_outputs.product_id, products.id))
		.where(eq(repairs.id, id))
		.limit(1);

	if (!repair) error(404, 'Repair not found');
	return { repair };
};

export const actions: Actions = {
	completeRepair: async ({ request, locals, params }) => {
		const user = requireRole(locals, 'STAMPING', 'ADMIN');
		const id = Number(params.id);
		const data = await request.formData();
		const quantity_ok = Number(data.get('quantity_ok') ?? 0);
		const quantity_ng = Number(data.get('quantity_ng') ?? 0);
		const ng_reason = String(data.get('ng_reason') ?? '') || null;

		const [repair] = await db
			.select({
				id: repairs.id,
				quantity_in: repairs.quantity_in,
				status: repairs.status,
				shift: repairs.shift,
				work_order_output_id: repairs.work_order_output_id
			})
			.from(repairs)
			.where(eq(repairs.id, id))
			.limit(1);

		if (!repair) return fail(404, { error: 'Repair not found' });
		if (repair.status !== 'IN_REPAIR') return fail(400, { error: 'Repair is not IN_REPAIR' });
		if (quantity_ok + quantity_ng !== repair.quantity_in) {
			return fail(400, { error: `OK + NG must equal ${repair.quantity_in}` });
		}

		// Get product_id from work_order_output
		const [output] = await db
			.select({ product_id: work_order_outputs.product_id })
			.from(work_order_outputs)
			.where(eq(work_order_outputs.id, repair.work_order_output_id!))
			.limit(1);

		const dateStr = new Date().toISOString().slice(0, 10);

		await db.transaction(async (tx) => {
			await tx
				.update(repairs)
				.set({
					quantity_ok,
					quantity_ng,
					ng_reason,
					status: 'COMPLETED',
					recorded_by: user.id,
					recorded_at: dateStr
				})
				.where(eq(repairs.id, id));

			if (quantity_ok > 0 && output?.product_id) {
				// Find existing lot for this output (created during stamping achievement)
				const [existingLot] = await tx
					.select({ id: product_lots.id, quantity: product_lots.quantity })
					.from(product_lots)
					.where(eq(product_lots.work_order_output_id, repair.work_order_output_id!))
					.limit(1);

				if (existingLot) {
					// Update existing lot quantity (e.g. 500 + 90 = 590)
					const { sql } = await import('drizzle-orm');
					await tx
						.update(product_lots)
						.set({ quantity: sql`${product_lots.quantity} + ${quantity_ok}` })
						.where(eq(product_lots.id, existingLot.id));
				} else {
					// Edge case: no lot exists (original ok was 0), get lot_number from output
					const [wo_output] = await tx
						.select({ lot_number: work_order_outputs.lot_number })
						.from(work_order_outputs)
						.where(eq(work_order_outputs.id, repair.work_order_output_id!))
						.limit(1);

					await tx.insert(product_lots).values({
						product_id: output.product_id,
						lot_number: wo_output.lot_number,
						quantity: quantity_ok,
						source: 'PRODUCED',
						received_date: dateStr,
						work_order_output_id: repair.work_order_output_id ?? undefined,
						is_active: 1
					});
				}
			}
		});

		return { success: true };
	}
};
