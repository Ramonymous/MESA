import { db } from '$lib/server/db/index';
import { inventories, product_lots, products } from '$lib/server/db/schema';
import { eq, and, like, desc } from 'drizzle-orm';
import { error, fail, redirect } from '@sveltejs/kit';
import { requireRole } from '$lib/server/auth';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params }) => {
	requireRole(locals, 'DELIVERY', 'ADMIN');
	const lotId = Number(params.lotId);

	const [lot] = await db
		.select({
			id: product_lots.id,
			lot_number: product_lots.lot_number,
			quantity: product_lots.quantity,
			is_active: product_lots.is_active,
			product_id: product_lots.product_id,
			product_code: products.code,
			meta_data: products.meta_data
		})
		.from(product_lots)
		.innerJoin(products, eq(product_lots.product_id, products.id))
		.where(eq(product_lots.id, lotId))
		.limit(1);

	if (!lot) error(404, 'Lot not found');

	const meta = lot.meta_data;
	const standardPacking = Number(meta?.standard_packing ?? 1);
	const numSplits = Math.ceil(lot.quantity / standardPacking);
	const splits = Array.from({ length: numSplits }, (_, i) => ({
		n: i + 1,
		lot_number: `${lot.lot_number}-S${String(i + 1).padStart(2, '0')}`,
		quantity:
			i === numSplits - 1 ? lot.quantity - (numSplits - 1) * standardPacking : standardPacking
	}));

	return { lot, standardPacking, splits };
};

export const actions: Actions = {
	split: async ({ locals, params }) => {
		const user = requireRole(locals, 'DELIVERY', 'ADMIN');
		const lotId = Number(params.lotId);

		const [lot] = await db
			.select({
				id: product_lots.id,
				lot_number: product_lots.lot_number,
				quantity: product_lots.quantity,
				product_id: product_lots.product_id,
				is_active: product_lots.is_active,
				meta_data: products.meta_data
			})
			.from(product_lots)
			.innerJoin(products, eq(product_lots.product_id, products.id))
			.where(eq(product_lots.id, lotId))
			.limit(1);

		if (!lot) return fail(404, { error: 'Lot not found' });
		if (!lot.is_active) return fail(400, { error: 'Lot already split' });

		const meta = lot.meta_data;
		const standardPacking = Number(meta?.standard_packing ?? 1);
		const numSplits = Math.ceil(lot.quantity / standardPacking);
		const dateStr = new Date().toISOString().slice(0, 10);

		const newLots = await db.transaction(async (tx) => {
			// Deactivate original lot
			await tx.update(product_lots).set({ is_active: 0 }).where(eq(product_lots.id, lotId));

			// Delete original inventory
			await tx
				.delete(inventories)
				.where(and(eq(inventories.product_lot_id, lotId), eq(inventories.store, 'PC_STORE')));

			// Create child lots and inventories
			const newLots: { id: number }[] = [];
			for (let i = 1; i <= numSplits; i++) {
				const qty =
					i === numSplits ? lot.quantity - (numSplits - 1) * standardPacking : standardPacking;
				const childLotNumber = `${lot.lot_number}-S${String(i).padStart(2, '0')}`;

				const [childLot] = await tx
					.insert(product_lots)
					.values({
						product_id: lot.product_id!,
						lot_number: childLotNumber,
						quantity: qty,
						source: 'PRODUCED',
						received_date: dateStr,
						parent_lot_id: lotId,
						is_active: 1
					})
					.returning({ id: product_lots.id });

				newLots.push({ id: childLot.id });

				await tx.insert(inventories).values({
					product_lot_id: childLot.id,
					store: 'PC_STORE',
					quantity: qty,
					status: 'ACTIVE',
					scanned_by: user.id,
					scanned_at: dateStr,
					confirmed_by: user.id,
					confirmed_at: dateStr
				});
			}
			return newLots;
		});

		return { success: true, newLots };
	}
};
