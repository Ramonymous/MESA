import { db } from '$lib/server/db/index';
import { products, bill_of_materials, work_orders } from '$lib/server/db/schema';
import { eq, and } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { fail } from '@sveltejs/kit';
import { requireRole } from '$lib/server/auth';
import type { Actions, PageServerLoad } from './$types';

const componentProducts = alias(products, 'component');

export const load: PageServerLoad = async ({ locals }) => {
	requireRole(locals, 'ADMIN');

	const bomEntries = await db
		.select({
			id: bill_of_materials.id,
			product_id: bill_of_materials.product_id,
			component_product_id: bill_of_materials.component_product_id,
			quantity: bill_of_materials.quantity,
			product_code: products.code,
			component_code: componentProducts.code
		})
		.from(bill_of_materials)
		.innerJoin(products, eq(bill_of_materials.product_id, products.id))
		.innerJoin(componentProducts, eq(bill_of_materials.component_product_id, componentProducts.id))
		.orderBy(products.code, componentProducts.code);

	const allProducts = await db
		.select({ id: products.id, code: products.code, category: products.category })
		.from(products)
		.orderBy(products.code);

	return { bomEntries, allProducts };
};

export const actions: Actions = {
	create: async ({ request, locals }) => {
		requireRole(locals, 'ADMIN');
		const data = await request.formData();
		const product_id = Number(data.get('product_id'));
		const component_product_id = Number(data.get('component_product_id'));
		const quantity = Number(data.get('quantity'));

		if (!product_id || !component_product_id || quantity < 1) {
			return fail(400, { error: 'Product, component, and quantity (>= 1) are required' });
		}

		if (product_id === component_product_id) {
			return fail(400, { error: 'Product and component must be different' });
		}

		const [existing] = await db
			.select({ id: bill_of_materials.id })
			.from(bill_of_materials)
			.where(
				and(
					eq(bill_of_materials.product_id, product_id),
					eq(bill_of_materials.component_product_id, component_product_id)
				)
			)
			.limit(1);

		if (existing) {
			return fail(400, { error: 'This product-component pair already exists' });
		}

		await db.insert(bill_of_materials).values({ product_id, component_product_id, quantity });
		return { success: true };
	},

	update: async ({ request, locals }) => {
		requireRole(locals, 'ADMIN');
		const data = await request.formData();
		const id = Number(data.get('id'));
		const quantity = Number(data.get('quantity'));

		if (!id || quantity < 1) {
			return fail(400, { error: 'Valid ID and quantity (>= 1) are required' });
		}

		await db.update(bill_of_materials).set({ quantity }).where(eq(bill_of_materials.id, id));
		return { success: true };
	},

	delete: async ({ request, locals }) => {
		requireRole(locals, 'ADMIN');
		const data = await request.formData();
		const id = Number(data.get('id'));

		const [entry] = await db
			.select({ product_id: bill_of_materials.product_id })
			.from(bill_of_materials)
			.where(eq(bill_of_materials.id, id))
			.limit(1);

		if (!entry) {
			return fail(400, { error: 'BOM entry not found' });
		}

		const [wo] = await db
			.select({ id: work_orders.id })
			.from(work_orders)
			.where(eq(work_orders.product_id, entry.product_id))
			.limit(1);

		if (wo) {
			return fail(400, { error: 'Cannot delete: work orders reference this product' });
		}

		await db.delete(bill_of_materials).where(eq(bill_of_materials.id, id));
		return { success: true };
	}
};
