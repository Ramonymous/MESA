import { db } from '$lib/server/db/index';
import { inventories, product_lots, products } from '$lib/server/db/schema';
import { eq, and } from 'drizzle-orm';
import { requireRole } from '$lib/server/auth';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	requireRole(locals, 'INVENTORY', 'ADMIN');

	const allProducts = await db
		.select({
			id: products.id,
			code: products.code,
			category: products.category
		})
		.from(products)
		.where(eq(products.category, 'SINGLE_PARTS'));

	const store = await db
		.select({
			id: inventories.id,
			quantity: inventories.quantity,
			status: inventories.status,
			scanned_at: inventories.scanned_at,
			confirmed_at: inventories.confirmed_at,
			lot_number: product_lots.lot_number,
			product_id: product_lots.product_id,
			product_code: products.code,
			product_category: products.category
		})
		.from(inventories)
		.innerJoin(product_lots, eq(inventories.product_lot_id, product_lots.id))
		.innerJoin(products, eq(product_lots.product_id, products.id))
		.where(and(eq(inventories.store, 'LINE_STORE'), eq(inventories.status, 'ACTIVE')));

	const stock: Record<
		number,
		{
			product_id: number;
			product_code: string;
			product_category: string;
			total_quantity: number;
			lot_count: number;
		}
	> = {};

	const lotsByProduct: Record<
		number,
		{
			lot_number: string;
			product_category: string;
			quantity: number;
			confirmed_at: string | null;
		}[]
	> = {};

	for (const product of allProducts) {
		stock[product.id] = {
			product_id: product.id,
			product_code: product.code,
			product_category: product.category,
			total_quantity: 0,
			lot_count: 0
		};
		lotsByProduct[product.id] = [];
	}

	for (const item of store) {
		if (!stock[item.product_id]) {
			stock[item.product_id] = {
				product_id: item.product_id,
				product_code: item.product_code,
				product_category: item.product_category,
				total_quantity: 0,
				lot_count: 0
			};
		}

		stock[item.product_id].total_quantity += item.quantity;
		stock[item.product_id].lot_count += 1;

		if (!lotsByProduct[item.product_id]) {
			lotsByProduct[item.product_id] = [];
		}
		lotsByProduct[item.product_id].push({
			lot_number: item.lot_number,
			product_category: item.product_category,
			quantity: item.quantity,
			confirmed_at: item.confirmed_at
		});
	}

	return {
		stock: Object.values(stock),
		lotsByProduct
	};
};
