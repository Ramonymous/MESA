import { db } from '$lib/server/db/index';
import { inventories, product_lots, products as productsTable } from '$lib/server/db/schema';
import { eq, and, inArray } from 'drizzle-orm';
import { requireRole } from '$lib/server/auth';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	requireRole(locals, 'DELIVERY', 'ADMIN');

	// Get all active PC_STORE lots with product info
	const allLots = await db
		.select({
			id: product_lots.id,
			lot_number: product_lots.lot_number,
			quantity: product_lots.quantity,
			product_id: product_lots.product_id,
			product_code: productsTable.code,
			meta_data: productsTable.meta_data
		})
		.from(inventories)
		.innerJoin(product_lots, eq(inventories.product_lot_id, product_lots.id))
		.innerJoin(productsTable, eq(product_lots.product_id, productsTable.id))
		.where(
			and(
				eq(inventories.store, 'PC_STORE'),
				eq(inventories.status, 'ACTIVE'),
				eq(product_lots.is_active, 1)
			)
		);

	// Filter sub-standard lots and group by product
	const subStandardLots = allLots.filter((lot) => {
		const meta = lot.meta_data;
		const standardPacking = Number(meta?.standard_packing ?? 0);
		return standardPacking > 0 && lot.quantity < standardPacking;
	});

	// Group by product_id
	const lotsByProduct = subStandardLots.reduce(
		(acc, lot) => {
			const key = lot.product_id;
			if (!acc[key]) {
				acc[key] = {
					product_id: lot.product_id,
					product_code: lot.product_code,
					standard_packing: Number(lot.meta_data?.standard_packing ?? 0),
					lots: []
				};
			}
			acc[key].lots.push({
				id: lot.id,
				lot_number: lot.lot_number,
				quantity: lot.quantity
			});
			return acc;
		},
		{} as Record<number, any>
	);

	const products = Object.values(lotsByProduct);

	return { products };
};
