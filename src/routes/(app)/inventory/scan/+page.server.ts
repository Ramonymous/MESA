import { db } from '$lib/server/db/index';
import { inventories, product_lots, products } from '$lib/server/db/schema';
import { eq, and, or } from 'drizzle-orm';
import { fail } from '@sveltejs/kit';
import { requireRole } from '$lib/server/auth';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	requireRole(locals, 'INVENTORY', 'ADMIN');
	const pending = await db
		.select({
			id: inventories.id,
			quantity: inventories.quantity,
			status: inventories.status,
			scanned_at: inventories.scanned_at,
			store: inventories.store,
			lot_number: product_lots.lot_number,
			product_code: products.code
		})
		.from(inventories)
		.innerJoin(product_lots, eq(inventories.product_lot_id, product_lots.id))
		.innerJoin(products, eq(product_lots.product_id, products.id))
		.where(
			and(
				or(eq(inventories.store, 'LINE_STORE'), eq(inventories.store, 'PC_STORE')),
				eq(inventories.status, 'PENDING')
			)
		);
	return { pending };
};

export const actions: Actions = {
	scan: async ({ request, locals }) => {
		const user = requireRole(locals, 'INVENTORY', 'ADMIN');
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

		// Verify product is SINGLE_PARTS or FINISH_GOODS (not raw materials)
		const [product] = await db
			.select({ category: products.category })
			.from(products)
			.where(eq(products.id, lot.product_id))
			.limit(1);

		if (!product || (product.category !== 'SINGLE_PARTS' && product.category !== 'FINISH_GOODS')) {
			return fail(400, { error: 'Only SINGLE_PARTS or FINISH_GOODS can be received' });
		}

		// Determine target store based on category
		const targetStore = product.category === 'SINGLE_PARTS' ? 'LINE_STORE' : 'PC_STORE';

		// Check not already in target store
		const [existing] = await db
			.select({ id: inventories.id })
			.from(inventories)
			.where(and(eq(inventories.product_lot_id, lot.id), eq(inventories.store, targetStore)))
			.limit(1);
		if (existing) return fail(400, { error: `Lot already in ${targetStore}` });

		await db.insert(inventories).values({
			product_lot_id: lot.id,
			store: targetStore,
			quantity: lot.quantity,
			status: 'PENDING',
			scanned_by: user.id,
			scanned_at: new Date().toISOString().slice(0, 10)
		});
		return { success: true, store: targetStore };
	},

	confirmReceipt: async ({ request, locals }) => {
		const user = requireRole(locals, 'INVENTORY', 'ADMIN');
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
