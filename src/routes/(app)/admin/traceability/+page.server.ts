import { db } from '$lib/server/db/index';
import {
	product_lots,
	products,
	work_orders,
	work_order_outputs,
	work_order_issues,
	shipments,
	shipment_items,
	repairs
} from '$lib/server/db/schema';
import { eq, and, isNotNull, sql } from 'drizzle-orm';
import { requireRole } from '$lib/server/auth';
import type { Actions, PageServerLoad } from './$types';

type TraceNode = {
	lot_number: string;
	product_code: string;
	product_category: string;
	quantity: number;
	source: 'PURCHASED' | 'PRODUCED' | 'REPAIR';
	supplier: string | null;
	supplier_lot_number: string | null;
	received_date: string | null;
	work_order_number: string | null;
	work_order_type: string | null;
	parent_lot_number: string | null;
	is_split_child: boolean;
	is_repair: boolean;
	original_output_lot: string | null;
	is_leaf: boolean;
	children: TraceNode[];
};

async function getProductInfo(productId: number) {
	const [product] = await db
		.select({ code: products.code, category: products.category })
		.from(products)
		.where(eq(products.id, productId));
	return product;
}

async function traceLot(lotId: number): Promise<TraceNode> {
	const [lot] = await db
		.select({
			id: product_lots.id,
			lot_number: product_lots.lot_number,
			product_id: product_lots.product_id,
			quantity: product_lots.quantity,
			source: product_lots.source,
			supplier: product_lots.supplier,
			supplier_lot_number: product_lots.supplier_lot_number,
			received_date: product_lots.received_date,
			parent_lot_id: product_lots.parent_lot_id,
			work_order_output_id: product_lots.work_order_output_id
		})
		.from(product_lots)
		.where(eq(product_lots.id, lotId));

	if (!lot) {
		throw new Error('Lot not found');
	}

	const product = await getProductInfo(lot.product_id);
	if (!product) {
		throw new Error('Product not found');
	}

	const is_split_child = lot.parent_lot_id !== null;
	let parent_lot_number: string | null = null;
	if (lot.parent_lot_id) {
		const [parent] = await db
			.select({ lot_number: product_lots.lot_number })
			.from(product_lots)
			.where(eq(product_lots.id, lot.parent_lot_id));
		parent_lot_number = parent?.lot_number ?? null;
	}

	const is_repair = lot.lot_number.startsWith('RPR-');
	const is_leaf = lot.source === 'PURCHASED';

	let original_output_lot: string | null = null;

	// If this is a repair lot, find the original output it came from
	if (is_repair && lot.work_order_output_id) {
		const [origOutput] = await db
			.select({ lot_number: work_order_outputs.lot_number })
			.from(work_order_outputs)
			.where(eq(work_order_outputs.id, lot.work_order_output_id));
		original_output_lot = origOutput?.lot_number ?? null;
	}

	let work_order_number: string | null = null;
	let work_order_type: string | null = null;
	const children: TraceNode[] = [];

	// For non-leaf lots, trace what was used to produce it
	if (!is_leaf && lot.work_order_output_id) {
		const [output] = await db
			.select({
				id: work_order_outputs.id,
				work_order_id: work_order_outputs.work_order_id,
				lot_number: work_order_outputs.lot_number,
				quantity_repair: work_order_outputs.quantity_repair
			})
			.from(work_order_outputs)
			.where(eq(work_order_outputs.id, lot.work_order_output_id));

		if (output) {
			const [wo] = await db
				.select({ wo_number: work_orders.wo_number, type: work_orders.type })
				.from(work_orders)
				.where(eq(work_orders.id, output.work_order_id));

			if (wo) {
				work_order_number = wo.wo_number;
				work_order_type = wo.type;

				// Get issues (materials used)
				const issues = await db
					.select({
						id: work_order_issues.id,
						product_lot_id: work_order_issues.product_lot_id,
						quantity: work_order_issues.quantity,
						status: work_order_issues.status
					})
					.from(work_order_issues)
					.where(
						and(
							eq(work_order_issues.work_order_id, output.work_order_id),
							eq(work_order_issues.status, 'CONFIRMED')
						)
					);

				for (const issue of issues) {
					const childNode = await traceLot(issue.product_lot_id);
					children.push(childNode);
				}

				// If this output had repairs, show them as children
				if (output.quantity_repair && output.quantity_repair > 0) {
					const repairLots = await db
						.select({
							id: product_lots.id,
							lot_number: product_lots.lot_number,
							quantity: product_lots.quantity,
							received_date: product_lots.received_date
						})
						.from(product_lots)
						.where(
							and(
								eq(product_lots.work_order_output_id, output.id),
								isNotNull(product_lots.work_order_output_id)
							)
						);

					for (const rLot of repairLots) {
						if (rLot.lot_number.startsWith('RPR-')) {
							children.push({
								lot_number: rLot.lot_number,
								product_code: product.code,
								product_category: product.category,
								quantity: rLot.quantity,
								source: 'REPAIR',
								supplier: null,
								supplier_lot_number: null,
								received_date: rLot.received_date,
								work_order_number: wo.wo_number,
								work_order_type: wo.type,
								parent_lot_number: output.lot_number,
								is_split_child: false,
								is_repair: true,
								original_output_lot: output.lot_number,
								is_leaf: true,
								children: []
							});
						}
					}
				}
			}
		}
	}

	// Determine actual source for display
	let displaySource: 'PURCHASED' | 'PRODUCED' | 'REPAIR' = lot.source as 'PURCHASED' | 'PRODUCED';
	if (is_repair) {
		displaySource = 'REPAIR';
	}

	return {
		lot_number: lot.lot_number,
		product_code: product.code,
		product_category: product.category,
		quantity: lot.quantity,
		source: displaySource,
		supplier: lot.supplier,
		supplier_lot_number: lot.supplier_lot_number,
		received_date: lot.received_date,
		work_order_number,
		work_order_type,
		parent_lot_number,
		is_split_child,
		is_repair,
		original_output_lot,
		is_leaf,
		children
	};
}

export const load: PageServerLoad = async ({ locals, url }) => {
	requireRole(locals, 'ADMIN', 'PLANNER', 'MPC', 'STAMPING', 'INVENTORY', 'DELIVERY');

	const lotNumber = url.searchParams.get('lot')?.trim();
	const shipmentId = url.searchParams.get('shipment');

	const traces: TraceNode[] = [];
	const error: string | null = null;

	if (lotNumber) {
		const [lot] = await db
			.select({ id: product_lots.id })
			.from(product_lots)
			.where(eq(product_lots.lot_number, lotNumber));

		if (!lot) {
			return { traces, error: `Lot not found: ${lotNumber}` };
		}
		traces.push(await traceLot(lot.id));
	} else if (shipmentId) {
		const sid = Number(shipmentId);
		if (isNaN(sid)) {
			return { traces, error: 'Invalid shipment ID' };
		}

		const items = await db
			.select({
				product_lot_id: shipment_items.product_lot_id,
				quantity: shipment_items.quantity,
				lot_number: product_lots.lot_number,
				product_code: products.code,
				product_category: products.category,
				shipment_number: shipments.shipment_number
			})
			.from(shipment_items)
			.innerJoin(product_lots, eq(shipment_items.product_lot_id, product_lots.id))
			.innerJoin(products, eq(product_lots.product_id, products.id))
			.innerJoin(shipments, eq(shipment_items.shipment_id, shipments.id))
			.where(eq(shipments.id, sid));

		if (items.length === 0) {
			return { traces, error: 'No items found in shipment' };
		}

		const shipmentNumber = items[0].shipment_number;
		for (const item of items) {
			const trace = await traceLot(item.product_lot_id);
			traces.push(trace);
		}
	}

	const allShipments = await db
		.select({
			id: shipments.id,
			shipment_number: shipments.shipment_number,
			status: shipments.status
		})
		.from(shipments)
		.orderBy(sql`${shipments.created_at} DESC`)
		.limit(50);

	return { traces, error, allShipments };
};

export const actions: Actions = {};
