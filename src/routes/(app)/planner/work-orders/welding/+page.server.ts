import { db } from '$lib/server/db/index';
import { work_orders, work_order_planned_lots, products } from '$lib/server/db/schema';
import { eq, like, desc } from 'drizzle-orm';
import { fail, redirect } from '@sveltejs/kit';
import { requireRole } from '$lib/server/auth';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	requireRole(locals, 'PLANNER', 'ADMIN');

	const allFinishGoods = await db
		.select({
			id: products.id,
			code: products.code,
			category: products.category,
			meta_data: products.meta_data
		})
		.from(products)
		.where(eq(products.category, 'FINISH_GOODS'))
		.orderBy(products.code);

	const productsList = allFinishGoods.filter((p) => p.meta_data?.is_assembly === 1);

	return { products: productsList };
};

export const actions: Actions = {
	create: async ({ request, locals }) => {
		const user = requireRole(locals, 'PLANNER', 'ADMIN');
		const data = await request.formData();

		const scheduled_date = String(data.get('scheduled_date') ?? '').trim();
		if (!scheduled_date) {
			return fail(400, { error: 'Scheduled date is required' });
		}

		const items: { product_id: number; quantity: number }[] = [];
		let i = 0;
		while (true) {
			const productIdStr = data.get(`items[${i}][product_id]`);
			const qtyStr = data.get(`items[${i}][quantity]`);

			if (!productIdStr) break;

			const product_id = Number(productIdStr);
			const quantity = Number(qtyStr);

			if (!product_id || quantity < 1) {
				return fail(400, { error: `Invalid data in row ${i + 1}` });
			}

			items.push({ product_id, quantity });
			i++;
		}

		if (items.length === 0) {
			return fail(400, { error: 'At least one item is required' });
		}

		const today = new Date();
		const yy = String(today.getFullYear()).slice(2);
		const mm = String(today.getMonth() + 1).padStart(2, '0');
		const dd = String(today.getDate()).padStart(2, '0');
		const prefix = `WO-${yy}${mm}${dd}-`;

		const created_at = today.toISOString().slice(0, 10);
		let lastWoId: number | null = null;

		for (const item of items) {
			const existing = await db
				.select({ wo_number: work_orders.wo_number })
				.from(work_orders)
				.where(like(work_orders.wo_number, `${prefix}%`))
				.orderBy(desc(work_orders.wo_number));

			const seq = existing.length > 0 ? Number(existing[0].wo_number.split('-').pop()) + 1 : 1;
			const wo_number = `${prefix}${String(seq).padStart(3, '0')}`;

			const [newWo] = await db
				.insert(work_orders)
				.values({
					wo_number,
					type: 'WELDING',
					product_id: item.product_id,
					group_id: null,
					quantity: item.quantity,
					status: 'DRAFT',
					created_by: user.id,
					scheduled_date,
					created_at
				})
				.returning({ id: work_orders.id });

			lastWoId = newWo.id;

			const [product] = await db
				.select({ meta_data: products.meta_data, code: products.code, id: products.id })
				.from(products)
				.where(eq(products.id, item.product_id))
				.limit(1);

			if (product) {
				const meta = product.meta_data;
				const standardPacking = Number(meta?.standard_packing ?? 1);
				const lotCount = Math.ceil(item.quantity / standardPacking);

				for (let lotIdx = 1; lotIdx <= lotCount; lotIdx++) {
					const lotQty =
						lotIdx === lotCount
							? item.quantity - (lotCount - 1) * standardPacking
							: standardPacking;
					const lotSeq = String(lotIdx).padStart(3, '0');

					await db.insert(work_order_planned_lots).values({
						work_order_id: newWo.id,
						product_id: item.product_id,
						lot_number: `LOT-${wo_number}-${product.code}-${lotSeq}`,
						quantity: lotQty
					});
				}
			}
		}

		redirect(303, `/planner/work-orders/${lastWoId}`);
	}
};
