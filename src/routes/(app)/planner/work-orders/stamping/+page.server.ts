import { db } from '$lib/server/db/index';
import { work_orders, products, product_groups } from '$lib/server/db/schema';
import { eq, like, desc, inArray } from 'drizzle-orm';
import { fail, redirect } from '@sveltejs/kit';
import { requireRole } from '$lib/server/auth';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	requireRole(locals, 'PLANNER', 'ADMIN');

	const rawMaterialProducts = await db
		.select({
			id: products.id,
			code: products.code,
			category: products.category,
			meta_data: products.meta_data,
			group_id: products.group_id
		})
		.from(products)
		.where(inArray(products.category, ['FINISH_GOODS', 'SINGLE_PARTS']))
		.orderBy(products.code);

	const separatingCategories = [
		'RAW_MATERIALS_BLANKING_SEPARATING',
		'RAW_MATERIALS_SHEET_SEPARATING'
	];
	const inputProducts = await db
		.select({
			id: products.id,
			code: products.code,
			category: products.category,
			meta_data: products.meta_data
		})
		.from(products)
		.where(
			inArray(products.category, [
				'RAW_MATERIALS_BLANKING',
				'RAW_MATERIALS_BLANKING_SEPARATING',
				'RAW_MATERIALS_SHEET',
				'RAW_MATERIALS_SHEET_SEPARATING'
			])
		)
		.orderBy(products.code);

	const productGroups = await db
		.select({
			id: product_groups.id,
			name: product_groups.name
		})
		.from(product_groups)
		.orderBy(product_groups.name);

	const groupsWithProducts = await Promise.all(
		productGroups.map(async (g) => {
			const prods = await db
				.select({
					id: products.id,
					code: products.code,
					category: products.category
				})
				.from(products)
				.where(eq(products.group_id, g.id));
			return { ...g, products: prods };
		})
	);

	const separatingGroups = groupsWithProducts.filter((g) => g.products.length > 0);

	return { rawMaterialProducts, inputProducts, separatingGroups };
};

export const actions: Actions = {
	create: async ({ request, locals }) => {
		const user = requireRole(locals, 'PLANNER', 'ADMIN');
		const data = await request.formData();

		const scheduled_date = String(data.get('scheduled_date') ?? '').trim();
		if (!scheduled_date) {
			return fail(400, { error: 'Scheduled date is required' });
		}

		const mode = String(data.get('mode') ?? 'single');
		const quantity = Number(data.get('quantity') ?? 0);

		if (quantity < 1) {
			return fail(400, { error: 'Quantity is required' });
		}

		if (mode === 'single') {
			const product_id = Number(data.get('product_id'));
			if (!product_id) {
				return fail(400, { error: 'Product is required' });
			}

			const today = new Date();
			const yy = String(today.getFullYear()).slice(2);
			const mm = String(today.getMonth() + 1).padStart(2, '0');
			const dd = String(today.getDate()).padStart(2, '0');
			const prefix = `WO-${yy}${mm}${dd}-`;

			const existing = await db
				.select({ wo_number: work_orders.wo_number })
				.from(work_orders)
				.where(like(work_orders.wo_number, `${prefix}%`))
				.orderBy(desc(work_orders.wo_number));

			const seq = existing.length > 0 ? Number(existing[0].wo_number.split('-').pop()) + 1 : 1;
			const wo_number = `${prefix}${String(seq).padStart(3, '0')}`;

			await db.insert(work_orders).values({
				wo_number,
				type: 'STAMPING',
				product_id,
				group_id: null,
				quantity,
				status: 'DRAFT',
				created_by: user.id,
				scheduled_date,
				created_at: today.toISOString().slice(0, 10)
			});
		} else {
			const group_id = Number(data.get('group_id'));
			if (!group_id) {
				return fail(400, { error: 'Product group is required' });
			}

			const today = new Date();
			const yy = String(today.getFullYear()).slice(2);
			const mm = String(today.getMonth() + 1).padStart(2, '0');
			const dd = String(today.getDate()).padStart(2, '0');
			const prefix = `WO-${yy}${mm}${dd}-`;

			const existing = await db
				.select({ wo_number: work_orders.wo_number })
				.from(work_orders)
				.where(like(work_orders.wo_number, `${prefix}%`))
				.orderBy(desc(work_orders.wo_number));

			const seq = existing.length > 0 ? Number(existing[0].wo_number.split('-').pop()) + 1 : 1;
			const wo_number = `${prefix}${String(seq).padStart(3, '0')}`;

			await db.insert(work_orders).values({
				wo_number,
				type: 'STAMPING',
				product_id: null,
				group_id,
				quantity,
				status: 'DRAFT',
				created_by: user.id,
				scheduled_date,
				created_at: today.toISOString().slice(0, 10)
			});
		}

		redirect(303, '/planner/work-orders');
	}
};
