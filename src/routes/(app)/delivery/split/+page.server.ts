import { db } from '$lib/server/db/index';
import { inventories, product_lots, products } from '$lib/server/db/schema';
import { eq, and, gt } from 'drizzle-orm';
import { requireRole } from '$lib/server/auth';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	requireRole(locals, 'DELIVERY', 'ADMIN');
	// PC_STORE lots that need splitting (qty > standard_packing, or just list all active PC_STORE lots)
	const lots = await db
		.select({
			id: product_lots.id,
			lot_number: product_lots.lot_number,
			quantity: product_lots.quantity,
			is_active: product_lots.is_active,
			product_code: products.code,
			product_category: products.category,
			meta_data: products.meta_data,
			inventory_id: inventories.id
		})
		.from(inventories)
		.innerJoin(product_lots, eq(inventories.product_lot_id, product_lots.id))
		.innerJoin(products, eq(product_lots.product_id, products.id))
		.where(
			and(
				eq(inventories.store, 'PC_STORE'),
				eq(inventories.status, 'ACTIVE'),
				eq(product_lots.is_active, 1)
			)
		);

	// Filter: lots where quantity > standard_packing
	const splitNeeded = lots.filter((l) => {
		const meta = l.meta_data;
		const sp = Number(meta?.standard_packing ?? 0);
		return sp > 0 && l.quantity > sp;
	});

	return { lots: splitNeeded };
};
