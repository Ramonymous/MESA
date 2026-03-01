import { db } from '$lib/server/db/index';
import {
	product_lots,
	products,
	work_orders,
	work_order_outputs,
	work_order_issues,
	shipments,
	shipment_items,
	repairs,
	inventories
} from '$lib/server/db/schema';
import { eq, and, isNotNull, sql, inArray } from 'drizzle-orm';
import { requireRole } from '$lib/server/auth';
import type { Actions, PageServerLoad } from './$types';

type TraceNode = {
	lot_number: string;
	product_code: string;
	product_category: string;
	quantity: number;
	repair_quantity: number | null;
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
	weight_per_sheet: number | null;
	qty_per_sheet: number | null;
	specs: string;
	children: TraceNode[];
};

async function getProductInfo(productId: number) {
	const [product] = await db
		.select({
			code: products.code,
			category: products.category,
			meta_data: products.meta_data
		})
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
								repair_quantity: rLot.quantity,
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
								weight_per_sheet: null,
								qty_per_sheet: null,
								specs: '-',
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

	// Extract material conversion info from product meta_data
	const meta = product.meta_data as Record<string, unknown> | null;
	const weightPerSheet = meta?.weight_per_sheet ? Number(meta.weight_per_sheet) : null;
	const qtyPerSheet = meta?.qty_per_sheet ? Number(meta.qty_per_sheet) : null;

	// Build specs string from meta_data
	const specs =
		[
			meta?.spec || '',
			meta?.thickness ? `${meta.thickness}mm` : '',
			meta?.width ? `W${meta.width}` : '',
			meta?.length ? `L${meta.length}` : '',
			meta?.pitch ? `P${meta.pitch}` : ''
		]
			.filter(Boolean)
			.join(' ') || '-';

	// Get repair quantity if this is a repair lot OR if there are repair lots from this output
	let repairQty: number | null = null;
	if (lot.work_order_output_id) {
		// Check if this lot itself is a repair
		if (is_repair) {
			const [rep] = await db
				.select({ quantity_ok: repairs.quantity_ok })
				.from(repairs)
				.innerJoin(work_order_outputs, eq(repairs.work_order_output_id, work_order_outputs.id))
				.where(eq(work_order_outputs.id, lot.work_order_output_id))
				.limit(1);
			repairQty = rep?.quantity_ok ?? null;
		} else {
			// Check if there are repair lots from this output (for production lots)
			const repairLots = await db
				.select({ quantity: product_lots.quantity, lot_number: product_lots.lot_number })
				.from(product_lots)
				.where(
					and(
						eq(product_lots.work_order_output_id, lot.work_order_output_id),
						isNotNull(product_lots.work_order_output_id)
					)
				);
			const totalRepairs = repairLots
				.filter((l) => l.lot_number.startsWith('RPR-'))
				.reduce((sum, l) => sum + l.quantity, 0);
			if (totalRepairs > 0) {
				repairQty = totalRepairs;
			}
		}
	}

	return {
		lot_number: lot.lot_number,
		product_code: product.code,
		product_category: product.category,
		quantity: lot.quantity,
		repair_quantity: repairQty,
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
		weight_per_sheet: weightPerSheet,
		qty_per_sheet: qtyPerSheet,
		specs,
		children
	};
}

export const load: PageServerLoad = async ({ locals, url }) => {
	requireRole(locals, 'ADMIN', 'PLANNER', 'MPC', 'STAMPING', 'INVENTORY', 'DELIVERY');

	const lotNumber = url.searchParams.get('lot')?.trim();
	const shipmentId = url.searchParams.get('shipment');

	const traces: TraceNode[] = [];
	let error: string | null = null;

	// Get lots in LINE_STORE (SINGLE_PARTS)
	const lineStoreLots = await db
		.select({
			id: product_lots.id,
			lot_number: product_lots.lot_number,
			product_id: product_lots.product_id,
			quantity: product_lots.quantity,
			source: product_lots.source,
			supplier: product_lots.supplier,
			received_date: product_lots.received_date,
			product_code: products.code,
			product_category: products.category,
			inventory_id: inventories.id,
			inventory_status: inventories.status
		})
		.from(inventories)
		.innerJoin(product_lots, eq(inventories.product_lot_id, product_lots.id))
		.innerJoin(products, eq(product_lots.product_id, products.id))
		.where(
			and(
				eq(inventories.store, 'LINE_STORE'),
				eq(inventories.status, 'ACTIVE'),
				eq(product_lots.is_active, 1)
			)
		)
		.orderBy(product_lots.lot_number);

	// Get lots in PC_STORE (FINISH_GOODS)
	const pcStoreLots = await db
		.select({
			id: product_lots.id,
			lot_number: product_lots.lot_number,
			product_id: product_lots.product_id,
			quantity: product_lots.quantity,
			source: product_lots.source,
			supplier: product_lots.supplier,
			received_date: product_lots.received_date,
			product_code: products.code,
			product_category: products.category,
			inventory_id: inventories.id,
			inventory_status: inventories.status
		})
		.from(inventories)
		.innerJoin(product_lots, eq(inventories.product_lot_id, product_lots.id))
		.innerJoin(products, eq(product_lots.product_id, products.id))
		.where(
			and(
				eq(inventories.store, 'PC_STORE'),
				inArray(inventories.status, ['PENDING', 'ACTIVE']),
				eq(product_lots.is_active, 1)
			)
		)
		.orderBy(product_lots.lot_number);

	// Get purchased raw materials (not issued to any WO, available in MPC)
	const rawMaterials = await db
		.select({
			id: product_lots.id,
			lot_number: product_lots.lot_number,
			product_id: product_lots.product_id,
			quantity: product_lots.quantity,
			source: product_lots.source,
			supplier: product_lots.supplier,
			supplier_lot_number: product_lots.supplier_lot_number,
			received_date: product_lots.received_date,
			product_code: products.code,
			product_category: products.category
		})
		.from(product_lots)
		.innerJoin(products, eq(product_lots.product_id, products.id))
		.where(
			and(
				eq(product_lots.source, 'PURCHASED'),
				eq(product_lots.is_active, 1),
				isNotNull(product_lots.supplier)
			)
		)
		.orderBy(product_lots.lot_number);

	// Get shipped lots
	const shippedLots = await db
		.select({
			id: product_lots.id,
			lot_number: product_lots.lot_number,
			product_id: product_lots.product_id,
			quantity: product_lots.quantity,
			source: product_lots.source,
			product_code: products.code,
			product_category: products.category,
			shipment_number: shipments.shipment_number,
			shipped_at: shipments.shipped_at
		})
		.from(shipment_items)
		.innerJoin(product_lots, eq(shipment_items.product_lot_id, product_lots.id))
		.innerJoin(products, eq(product_lots.product_id, products.id))
		.innerJoin(shipments, eq(shipment_items.shipment_id, shipments.id))
		.where(eq(shipments.status, 'SHIPPED'))
		.orderBy(sql`${shipments.shipped_at} DESC`)
		.limit(100);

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

	return {
		traces,
		error,
		allShipments,
		lineStoreLots,
		pcStoreLots,
		rawMaterials,
		shippedLots
	};
};

export const actions: Actions = {};
