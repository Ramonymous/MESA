import { db } from '$lib/server/db/index';
import { products, product_groups, bill_of_materials } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { error, fail } from '@sveltejs/kit';
import { requireRole } from '$lib/server/auth';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params }) => {
	requireRole(locals, 'ADMIN');
	const id = Number(params.id);

	const [product] = await db
		.select({
			id: products.id,
			code: products.code,
			category: products.category,
			group_id: products.group_id,
			group_name: product_groups.name,
			meta_data: products.meta_data
		})
		.from(products)
		.leftJoin(product_groups, eq(products.group_id, product_groups.id))
		.where(eq(products.id, id))
		.limit(1);

	if (!product) error(404, 'Product not found');

	const bom = await db
		.select({
			id: bill_of_materials.id,
			quantity: bill_of_materials.quantity,
			component_id: products.id,
			component_code: products.code,
			component_category: products.category
		})
		.from(bill_of_materials)
		.innerJoin(products, eq(bill_of_materials.component_product_id, products.id))
		.where(eq(bill_of_materials.product_id, id));

	const allProducts = await db
		.select({ id: products.id, code: products.code, category: products.category })
		.from(products)
		.orderBy(products.code);

	return { product, bom, allProducts };
};

export const actions: Actions = {
	addBomItem: async ({ request, locals, params }) => {
		requireRole(locals, 'ADMIN');
		const productId = Number(params.id);
		const data = await request.formData();
		const component_product_id = Number(data.get('component_product_id'));
		const quantity = Number(data.get('quantity'));

		if (!component_product_id || quantity < 1) {
			return fail(400, { error: 'Component and quantity are required' });
		}

		await db
			.insert(bill_of_materials)
			.values({ product_id: productId, component_product_id, quantity });
		return { success: true };
	},

	removeBomItem: async ({ request, locals }) => {
		requireRole(locals, 'ADMIN');
		const data = await request.formData();
		const id = Number(data.get('id'));
		await db.delete(bill_of_materials).where(eq(bill_of_materials.id, id));
		return { success: true };
	}
};
