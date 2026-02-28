import { db } from '$lib/server/db/index';
import { inventories, product_lots, products } from '$lib/server/db/schema';
import { eq, and } from 'drizzle-orm';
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
			lot_number: product_lots.lot_number,
			product_code: products.code
		})
		.from(inventories)
		.innerJoin(product_lots, eq(inventories.product_lot_id, product_lots.id))
		.innerJoin(products, eq(product_lots.product_id, products.id))
		.where(and(eq(inventories.store, 'LINE_STORE'), eq(inventories.status, 'PENDING')));
	return { pending };
};

export const actions: Actions = {
	scan: async ({ request, locals }) => {
		const user = requireRole(locals, 'INVENTORY', 'ADMIN');
		const data = await request.formData();
		const lot_number = String(data.get('lot_number') ?? '').trim();

		if (!lot_number) return fail(400, { error: 'Lot number is required' });

		const [lot] = await db
			.select({ id: product_lots.id, quantity: product_lots.quantity, is_active: product_lots.is_active })
			.from(product_lots)
			.where(eq(product_lots.lot_number, lot_number))
			.limit(1);

		if (!lot) return fail(404, { error: `Lot "${lot_number}" not found` });
		if (!lot.is_active) return fail(400, { error: 'Lot is not active (already split or used)' });

		// Check not already in LINE_STORE
		const [existing] = await db
			.select({ id: inventories.id })
			.from(inventories)
			.where(and(eq(inventories.product_lot_id, lot.id), eq(inventories.store, 'LINE_STORE')))
			.limit(1);
		if (existing) return fail(400, { error: 'Lot already in LINE_STORE' });

		await db.insert(inventories).values({
			product_lot_id: lot.id,
			store: 'LINE_STORE',
			quantity: lot.quantity,
			status: 'PENDING',
			scanned_by: user.id,
			scanned_at: new Date().toISOString().slice(0, 10)
		});
		return { success: true };
	},

	confirmReceipt: async ({ request, locals }) => {
		const user = requireRole(locals, 'INVENTORY', 'ADMIN');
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
