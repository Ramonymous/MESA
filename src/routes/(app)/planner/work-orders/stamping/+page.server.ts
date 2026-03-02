import { db } from '$lib/server/db/index';
import { work_orders, products, product_groups } from '$lib/server/db/schema';
import { eq, like, desc, inArray, and, or, isNull, sql } from 'drizzle-orm';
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
		.where(
			and(
				inArray(products.category, ['FINISH_GOODS', 'SINGLE_PARTS']),
				or(
					isNull(products.meta_data),
					sql`COALESCE((${products.meta_data}->>'is_assembly')::boolean, false) = false`
				)
			)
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

	return { rawMaterialProducts, separatingGroups };
};

function generateWoNumber(existing: { wo_number: string }[]) {
	const today = new Date();
	const yy = String(today.getFullYear()).slice(2);
	const mm = String(today.getMonth() + 1).padStart(2, '0');
	const dd = String(today.getDate()).padStart(2, '0');
	const prefix = `WO-${yy}${mm}${dd}-`;
	const seq = existing.length > 0 ? Number(existing[0].wo_number.split('-').pop()) + 1 : 1;
	return `${prefix}${String(seq).padStart(3, '0')}`;
}

export const actions: Actions = {
	create: async ({ request, locals }) => {
		const user = requireRole(locals, 'PLANNER', 'ADMIN');
		const formData = await request.formData();

		const scheduled_date = String(formData.get('scheduled_date') ?? '').trim();
		if (!scheduled_date) {
			return fail(400, { error: 'Scheduled date is required' });
		}

		// Parse items from form data
		const items: { selection: string; quantity: number }[] = [];
		for (let i = 0; ; i++) {
			const selection = formData.get(`items[${i}][selection]`);
			const quantity = formData.get(`items[${i}][quantity]`);
			if (selection === null) break;
			const sel = String(selection).trim();
			const qty = Number(quantity ?? 0);
			if (!sel || qty < 1) continue;
			items.push({ selection: sel, quantity: qty });
		}

		if (items.length === 0) {
			return fail(400, { error: 'At least one item is required' });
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

		let seq = existing.length > 0 ? Number(existing[0].wo_number.split('-').pop()) + 1 : 1;

		for (const item of items) {
			const [type, id] = item.selection.split(':');
			const wo_number = `${prefix}${String(seq).padStart(3, '0')}`;
			seq++;

			if (type === 'product') {
				await db.insert(work_orders).values({
					wo_number,
					type: 'STAMPING',
					product_id: Number(id),
					group_id: null,
					quantity: item.quantity,
					status: 'DRAFT',
					created_by: user.id,
					scheduled_date,
					created_at: today.toISOString().slice(0, 10)
				});
			} else if (type === 'group') {
				await db.insert(work_orders).values({
					wo_number,
					type: 'STAMPING',
					product_id: null,
					group_id: Number(id),
					quantity: item.quantity,
					status: 'DRAFT',
					created_by: user.id,
					scheduled_date,
					created_at: today.toISOString().slice(0, 10)
				});
			}
		}

		redirect(303, '/planner/work-orders');
	}
};