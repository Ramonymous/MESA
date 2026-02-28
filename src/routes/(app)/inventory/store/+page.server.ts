import { db } from '$lib/server/db/index';
import { inventories, product_lots, products } from '$lib/server/db/schema';
import { eq, and } from 'drizzle-orm';
import { requireRole } from '$lib/server/auth';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	requireRole(locals, 'INVENTORY', 'ADMIN');
	const store = await db
		.select({
			id: inventories.id,
			quantity: inventories.quantity,
			status: inventories.status,
			scanned_at: inventories.scanned_at,
			confirmed_at: inventories.confirmed_at,
			lot_number: product_lots.lot_number,
			product_code: products.code,
			product_category: products.category
		})
		.from(inventories)
		.innerJoin(product_lots, eq(inventories.product_lot_id, product_lots.id))
		.innerJoin(products, eq(product_lots.product_id, products.id))
		.where(and(eq(inventories.store, 'LINE_STORE'), eq(inventories.status, 'ACTIVE')));
	return { store };
};
