import { db } from '$lib/server/db/index';
import {
	shipments,
	shipment_items,
	inventories,
	product_lots,
	products
} from '$lib/server/db/schema';
import { eq, and } from 'drizzle-orm';
import { error, fail } from '@sveltejs/kit';
import { requireRole } from '$lib/server/auth';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params }) => {
	requireRole(locals, 'DELIVERY', 'ADMIN');
	const id = Number(params.id);

	const [shipment] = await db.select().from(shipments).where(eq(shipments.id, id)).limit(1);
	if (!shipment) error(404, 'Shipment not found');

	const items = await db
		.select({
			id: shipment_items.id,
			quantity: shipment_items.quantity,
			lot_number: product_lots.lot_number,
			product_code: products.code,
			product_lot_id: shipment_items.product_lot_id
		})
		.from(shipment_items)
		.innerJoin(product_lots, eq(shipment_items.product_lot_id, product_lots.id))
		.innerJoin(products, eq(product_lots.product_id, products.id))
		.where(eq(shipment_items.shipment_id, id));

	// Get IDs of lots already in this shipment
	const usedLotIds = items.map((item) => item.product_lot_id).filter(Boolean);

	// Available PC_STORE ACTIVE lots (excluding already added ones)
	const allActiveLots = await db
		.select({
			id: product_lots.id,
			lot_number: product_lots.lot_number,
			quantity: product_lots.quantity,
			product_code: products.code
		})
		.from(inventories)
		.innerJoin(product_lots, eq(inventories.product_lot_id, product_lots.id))
		.innerJoin(products, eq(product_lots.product_id, products.id))
		.where(and(eq(inventories.store, 'PC_STORE'), eq(inventories.status, 'ACTIVE')));

	// Filter out lots already in shipment
	const availableLots = allActiveLots.filter((lot) => !usedLotIds.includes(lot.id));

	return { shipment, items, availableLots };
};

export const actions: Actions = {
	addItem: async ({ request, locals, params }) => {
		requireRole(locals, 'DELIVERY', 'ADMIN');
		const shipmentId = Number(params.id);
		const data = await request.formData();
		const product_lot_id = Number(data.get('product_lot_id'));
		const quantity = Number(data.get('quantity') ?? 0);

		if (!product_lot_id || quantity < 1) return fail(400, { error: 'Select a lot and quantity' });

		await db.insert(shipment_items).values({ shipment_id: shipmentId, product_lot_id, quantity });
		return { success: true };
	},

	removeItem: async ({ request, locals }) => {
		requireRole(locals, 'DELIVERY', 'ADMIN');
		const data = await request.formData();
		const id = Number(data.get('id'));
		await db.delete(shipment_items).where(eq(shipment_items.id, id));
		return { success: true };
	},

	confirmShipment: async ({ locals, params }) => {
		requireRole(locals, 'DELIVERY', 'ADMIN');
		const id = Number(params.id);

		const items = await db.select().from(shipment_items).where(eq(shipment_items.shipment_id, id));
		if (items.length === 0) return fail(400, { error: 'No items in shipment' });

		await db.update(shipments).set({ status: 'CONFIRMED' }).where(eq(shipments.id, id));
		return { success: true };
	},

	shipShipment: async ({ locals, params }) => {
		requireRole(locals, 'DELIVERY', 'ADMIN');
		const id = Number(params.id);

		const shippedAt = new Date().toISOString().slice(0, 10);
		const items = await db
			.select({ product_lot_id: shipment_items.product_lot_id })
			.from(shipment_items)
			.where(eq(shipment_items.shipment_id, id));

		await db.transaction(async (tx) => {
			await tx
				.update(shipments)
				.set({ status: 'SHIPPED', shipped_at: shippedAt })
				.where(eq(shipments.id, id));

			for (const item of items) {
				if (item.product_lot_id) {
					await tx
						.update(inventories)
						.set({ status: 'SHIPPED' })
						.where(
							and(
								eq(inventories.product_lot_id, item.product_lot_id),
								eq(inventories.store, 'PC_STORE')
							)
						);
				}
			}
		});
		return { success: true };
	}
};
