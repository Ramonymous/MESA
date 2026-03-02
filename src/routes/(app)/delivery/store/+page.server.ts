import { db } from '$lib/server/db/index';
import { product_lots, products, inventories } from '$lib/server/db/schema';
import { eq, and } from 'drizzle-orm';
import { fail } from '@sveltejs/kit';
import { requireRole } from '$lib/server/auth';
import { getProductsByCategory, getStoreInventories } from '$lib/server/db/queries';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	requireRole(locals, 'DELIVERY', 'ADMIN');

	const [productsData, storeInventories] = await Promise.all([
		getProductsByCategory('FINISH_GOODS'),
		getStoreInventories('PC_STORE')
	]);

	const stock: Record<
		number,
		{
			product_id: number;
			product_code: string;
			product_category: string;
			meta_data: Record<string, unknown>;
			total_quantity: number;
			lot_count: number;
		}
	> = {};
	const lotsByProduct: Record<
		number,
		{
			id: number;
			lot_number: string;
			product_category: string;
			meta_data: Record<string, unknown>;
			quantity: number;
			status: string;
			scanned_at: string | null;
			confirmed_at: string | null;
		}[]
	> = {};

	for (const product of productsData) {
		stock[product.id] = {
			product_id: product.id,
			product_code: product.code,
			product_category: product.category,
			meta_data: product.meta_data as Record<string, unknown>,
			total_quantity: 0,
			lot_count: 0
		};
		lotsByProduct[product.id] = [];
	}

	for (const item of storeInventories) {
		if (!lotsByProduct[item.product_id]) lotsByProduct[item.product_id] = [];
		lotsByProduct[item.product_id].push({
			id: item.id,
			lot_number: item.lot_number,
			product_category: item.product_category,
			meta_data: item.meta_data || {},
			quantity: item.quantity,
			status: item.status,
			scanned_at: item.scanned_at,
			confirmed_at: item.confirmed_at
		});
		if (item.status === 'ACTIVE' && stock[item.product_id]) {
			stock[item.product_id].total_quantity += item.quantity;
			stock[item.product_id].lot_count++;
		}
	}

	return { stock: Object.values(stock), lotsByProduct };
};

export const actions: Actions = {
	scan: async ({ request, locals }) => {
		const user = requireRole(locals, 'DELIVERY', 'ADMIN');
		const data = await request.formData();
		const lot_number = String(data.get('lot_number') ?? '').trim();

		if (!lot_number) return fail(400, { error: 'Lot number is required' });

		const [lot] = await db
			.select({
				id: product_lots.id,
				quantity: product_lots.quantity,
				is_active: product_lots.is_active,
				product_id: product_lots.product_id
			})
			.from(product_lots)
			.where(eq(product_lots.lot_number, lot_number))
			.limit(1);

		if (!lot) return fail(404, { error: `Lot "${lot_number}" not found` });
		if (!lot.is_active) return fail(400, { error: 'Lot is not active (already split or used)' });

		const [product] = await db
			.select({ category: products.category })
			.from(products)
			.where(eq(products.id, lot.product_id))
			.limit(1);

		if (!product || product.category !== 'FINISH_GOODS') {
			return fail(400, { error: 'Only FINISH_GOODS can be received to PC_STORE' });
		}

		const [existing] = await db
			.select({ id: inventories.id })
			.from(inventories)
			.where(and(eq(inventories.product_lot_id, lot.id), eq(inventories.store, 'PC_STORE')))
			.limit(1);
		if (existing) return fail(400, { error: 'Lot already in PC_STORE' });

		await db.insert(inventories).values({
			product_lot_id: lot.id,
			store: 'PC_STORE',
			quantity: lot.quantity,
			status: 'PENDING',
			scanned_by: user.id,
			scanned_at: new Date().toISOString().slice(0, 10)
		});
		return { success: true };
	},

	confirmReceipt: async ({ request, locals }) => {
		const user = requireRole(locals, 'DELIVERY', 'ADMIN');
		const data = await request.formData();
		const id = Number(data.get('id'));
		await db
			.update(inventories)
			.set({
				status: 'ACTIVE',
				confirmed_by: user.id,
				confirmed_at: new Date().toISOString().slice(0, 10)
			})
			.where(eq(inventories.id, id));
		return { success: true };
	}
};
