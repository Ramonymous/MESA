import { db } from '$lib/server/db/index';
import { inventories, product_lots, products } from '$lib/server/db/schema';
import { eq, and, or } from 'drizzle-orm';
import { requireRole } from '$lib/server/auth';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	requireRole(locals, 'DELIVERY', 'ADMIN');
	const store = await db
		.select({
			id: inventories.id,
			quantity: inventories.quantity,
			status: inventories.status,
			scanned_at: inventories.scanned_at,
			confirmed_at: inventories.confirmed_at,
			lot_number: product_lots.lot_number,
			product_code: products.code,
			product_lot_id: inventories.product_lot_id
		})
		.from(inventories)
		.innerJoin(product_lots, eq(inventories.product_lot_id, product_lots.id))
		.innerJoin(products, eq(product_lots.product_id, products.id))
		.where(eq(inventories.store, 'PC_STORE'));
	return { store };
};

export const actions: Actions = {
	confirmReceipt: async ({ request, locals }) => {
		const user = requireRole(locals, 'DELIVERY', 'ADMIN');
		const data = await request.formData();
		const id = Number(data.get('id'));
		await db.update(inventories).set({
			status: 'ACTIVE',
			confirmed_by: user.id,
			confirmed_at: new Date().toISOString().slice(0, 10)
		}).where(eq(inventories.id, id));
		return { success: true };
	}
};
