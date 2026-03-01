import { db } from '$lib/server/db/index';
import { inventories, product_lots, products } from '$lib/server/db/schema';
import { eq, and, inArray } from 'drizzle-orm';
import { error, fail, redirect } from '@sveltejs/kit';
import { requireRole } from '$lib/server/auth';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params }) => {
	requireRole(locals, 'DELIVERY', 'ADMIN');
	const productId = Number(params.productId);

	// Get product info
	const [product] = await db
		.select({
			id: products.id,
			code: products.code,
			meta_data: products.meta_data
		})
		.from(products)
		.where(eq(products.id, productId))
		.limit(1);

	if (!product) error(404, 'Product not found');

	const meta = product.meta_data;
	const standardPacking = Number(meta?.standard_packing ?? 0);
	if (standardPacking === 0) error(400, 'Product has no standard packing defined');

	// Get all sub-standard active lots for this product in PC_STORE
	const lots = await db
		.select({
			id: product_lots.id,
			lot_number: product_lots.lot_number,
			quantity: product_lots.quantity
		})
		.from(inventories)
		.innerJoin(product_lots, eq(inventories.product_lot_id, product_lots.id))
		.where(
			and(
				eq(product_lots.product_id, productId),
				eq(inventories.store, 'PC_STORE'),
				eq(inventories.status, 'ACTIVE'),
				eq(product_lots.is_active, 1)
			)
		);

	// Filter sub-standard
	const subStandardLots = lots.filter((lot) => lot.quantity < standardPacking);

	if (subStandardLots.length === 0) {
		error(400, 'No sub-standard lots found for this product');
	}

	const totalQty = subStandardLots.reduce((sum, lot) => sum + lot.quantity, 0);
	const numMergedLots = Math.floor(totalQty / standardPacking);
	const remainder = totalQty % standardPacking;

	// Calculate merged lots preview
	const mergedLots = [];
	for (let i = 1; i <= numMergedLots; i++) {
		mergedLots.push({
			n: i,
			quantity: standardPacking,
			label: 'STANDARD'
		});
	}
	if (remainder > 0) {
		mergedLots.push({
			n: numMergedLots + 1,
			quantity: remainder,
			label: 'REMAINDER (SUB-STD)'
		});
	}

	return {
		product: { ...product, standard_packing: standardPacking },
		sourceLots: subStandardLots,
		totalQty,
		mergedLots
	};
};

export const actions: Actions = {
	merge: async ({ locals, params }) => {
		const user = requireRole(locals, 'DELIVERY', 'ADMIN');
		const productId = Number(params.productId);

		// Get product and standard packing
		const [product] = await db
			.select({ id: products.id, code: products.code, meta_data: products.meta_data })
			.from(products)
			.where(eq(products.id, productId))
			.limit(1);

		if (!product) return fail(404, { error: 'Product not found' });

		const standardPacking = Number(product.meta_data?.standard_packing ?? 0);
		if (standardPacking === 0) return fail(400, { error: 'No standard packing defined' });

		// Get all sub-standard active lots for this product in PC_STORE
		const lots = await db
			.select({
				id: product_lots.id,
				lot_number: product_lots.lot_number,
				quantity: product_lots.quantity
			})
			.from(inventories)
			.innerJoin(product_lots, eq(inventories.product_lot_id, product_lots.id))
			.where(
				and(
					eq(product_lots.product_id, productId),
					eq(inventories.store, 'PC_STORE'),
					eq(inventories.status, 'ACTIVE'),
					eq(product_lots.is_active, 1)
				)
			);

		const subStandardLots = lots.filter((lot) => lot.quantity < standardPacking);

		if (subStandardLots.length === 0) {
			return fail(400, { error: 'No sub-standard lots found' });
		}

		const totalQty = subStandardLots.reduce((sum, lot) => sum + lot.quantity, 0);
		const numMergedLots = Math.floor(totalQty / standardPacking);
		const remainder = totalQty % standardPacking;
		const dateStr = new Date().toISOString().slice(0, 10);

		// Generate merge lot number prefix
		const mergePrefix = `${product.code}-M${Date.now().toString().slice(-6)}`;

		const newLots = await db.transaction(async (tx) => {
			const lotIds = subStandardLots.map((l) => l.id);

			// Deactivate all source lots
			await tx.update(product_lots).set({ is_active: 0 }).where(inArray(product_lots.id, lotIds));

			// Delete their inventories
			await tx
				.delete(inventories)
				.where(and(inArray(inventories.product_lot_id, lotIds), eq(inventories.store, 'PC_STORE')));

			// Create merged lots
			const newLots: { id: number }[] = [];
			const totalLots = remainder > 0 ? numMergedLots + 1 : numMergedLots;

			for (let i = 1; i <= totalLots; i++) {
				const qty = i <= numMergedLots ? standardPacking : remainder;
				const lotNumber = `${mergePrefix}-${String(i).padStart(2, '0')}`;

				const [newLot] = await tx
					.insert(product_lots)
					.values({
						product_id: productId,
						lot_number: lotNumber,
						quantity: qty,
						source: 'PRODUCED',
						received_date: dateStr,
						parent_lot_id: null, // merged lots don't have single parent
						is_active: 1
					})
					.returning({ id: product_lots.id });

				newLots.push({ id: newLot.id });

				await tx.insert(inventories).values({
					product_lot_id: newLot.id,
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
