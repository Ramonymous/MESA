import { db } from '$lib/server/db/index';
import { work_orders, products, bill_of_materials } from '$lib/server/db/schema';
import { eq, like, desc, inArray } from 'drizzle-orm';
import { fail, redirect } from '@sveltejs/kit';
import { requireRole } from '$lib/server/auth';
import type { Actions, PageServerLoad } from './$types';

type BlankingProduct = {
	id: number;
	code: string;
	category: string;
	meta_data: Record<string, any>;
	bom_components: {
		component_code: string;
		component_category: string;
		quantity: number;
	}[];
};

export const load: PageServerLoad = async ({ locals }) => {
	requireRole(locals, 'PLANNER', 'ADMIN');

	const blankingProducts = await db
		.select({
			id: products.id,
			code: products.code,
			category: products.category,
			meta_data: products.meta_data
		})
		.from(products)
		.where(
			inArray(products.category, ['RAW_MATERIALS_BLANKING', 'RAW_MATERIALS_BLANKING_SEPARATING'])
		)
		.orderBy(products.code);

	const productsWithBom: BlankingProduct[] = await Promise.all(
		blankingProducts.map(async (p) => {
			const bom = await db
				.select({
					component_code: products.code,
					component_category: products.category,
					quantity: bill_of_materials.quantity
				})
				.from(bill_of_materials)
				.innerJoin(products, eq(bill_of_materials.component_product_id, products.id))
				.where(eq(bill_of_materials.product_id, p.id));

			return { ...p, bom_components: bom };
		})
	);

	return { blankingProducts: productsWithBom };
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

		const existing = await db
			.select({ wo_number: work_orders.wo_number })
			.from(work_orders)
			.where(like(work_orders.wo_number, `${prefix}%`))
			.orderBy(desc(work_orders.wo_number));

		let seq = existing.length > 0 ? Number(existing[0].wo_number.split('-').pop()) + 1 : 1;

		for (const item of items) {
			const wo_number = `${prefix}${String(seq).padStart(3, '0')}`;

			await db.insert(work_orders).values({
				wo_number,
				type: 'BLANKING',
				product_id: item.product_id,
				group_id: null,
				quantity: item.quantity,
				status: 'DRAFT',
				created_by: user.id,
				scheduled_date,
				created_at
			});

			seq++;
		}

		redirect(303, '/planner/work-orders');
	}
};
