import { db } from '$lib/server/db/index';
import { inventories, product_lots, products } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { requireRole } from '$lib/server/auth';
import { getProductsByCategory, getActiveStoreInventories } from '$lib/server/db/queries';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	requireRole(locals, 'INVENTORY', 'ADMIN');

	const [productsData, storeInventories] = await Promise.all([
		getProductsByCategory('SINGLE_PARTS'),
		getActiveStoreInventories('LINE_STORE')
	]);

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

	for (const product of productsData) {
		stock[product.id] = {
			product_id: product.id,
			product_code: product.code,
			product_category: product.category,
			total_quantity: 0,
			lot_count: 0
		};
		lotsByProduct[product.id] = [];
	}

	for (const item of storeInventories) {
		if (!stock[item.product_id])
			stock[item.product_id] = {
				product_id: item.product_id,
				product_code: item.product_code,
				product_category: item.product_category,
				total_quantity: 0,
				lot_count: 0
			};
		stock[item.product_id].total_quantity += item.quantity;
		stock[item.product_id].lot_count++;
		if (!lotsByProduct[item.product_id]) lotsByProduct[item.product_id] = [];
		lotsByProduct[item.product_id].push({
			lot_number: item.lot_number,
			product_category: item.product_category,
			quantity: item.quantity,
			confirmed_at: item.confirmed_at
		});
	}

	return { stock: Object.values(stock), lotsByProduct };
};
