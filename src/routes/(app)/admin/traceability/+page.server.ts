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
import type { PageServerLoad } from './$types';

export type TimelineStep = {
	type:
		| 'shipment'
		| 'pc_store'
		| 'line_store'
		| 'split'
		| 'work_order'
		| 'issue'
		| 'raw_material'
		| 'repair';
	lot_number: string;
	product_code: string;
	product_category: string;
	quantity: number;
	date: string | null;
	details: Record<string, string | number | null>;
};

export type TraceResult = {
	lot_number: string;
	product_code: string;
	product_category: string;
	quantity: number;
	timeline: TimelineStep[];
};

async function buildTimeline(lotId: number): Promise<TimelineStep[]> {
	const steps: TimelineStep[] = [];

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
			work_order_output_id: product_lots.work_order_output_id,
			is_active: product_lots.is_active
		})
		.from(product_lots)
		.where(eq(product_lots.id, lotId));

	if (!lot) return steps;

	const [product] = await db
		.select({
			code: products.code,
			category: products.category,
			meta_data: products.meta_data
		})
		.from(products)
		.where(eq(products.id, lot.product_id));

	if (!product) return steps;

	const meta = product.meta_data as Record<string, unknown> | null;

	// Check if this lot is in a shipment
	const [shipItem] = await db
		.select({
			shipment_number: shipments.shipment_number,
			shipped_at: shipments.shipped_at,
			status: shipments.status
		})
		.from(shipment_items)
		.innerJoin(shipments, eq(shipment_items.shipment_id, shipments.id))
		.where(eq(shipment_items.product_lot_id, lotId))
		.limit(1);

	if (shipItem) {
		steps.push({
			type: 'shipment',
			lot_number: lot.lot_number,
			product_code: product.code,
			product_category: product.category,
			quantity: lot.quantity,
			date: shipItem.shipped_at,
			details: {
				shipment_number: shipItem.shipment_number,
				status: shipItem.status
			}
		});
	}

	// Check if this lot is in PC_STORE
	const [pcInv] = await db
		.select({
			status: inventories.status,
			scanned_at: inventories.scanned_at
		})
		.from(inventories)
		.where(
			and(eq(inventories.product_lot_id, lotId), eq(inventories.store, 'PC_STORE'))
		)
		.limit(1);

	if (pcInv) {
		steps.push({
			type: 'pc_store',
			lot_number: lot.lot_number,
			product_code: product.code,
			product_category: product.category,
			quantity: lot.quantity,
			date: pcInv.scanned_at,
			details: { status: pcInv.status }
		});
	}

	// Check if this lot is in LINE_STORE
	const [lineInv] = await db
		.select({
			status: inventories.status,
			scanned_at: inventories.scanned_at
		})
		.from(inventories)
		.where(
			and(eq(inventories.product_lot_id, lotId), eq(inventories.store, 'LINE_STORE'))
		)
		.limit(1);

	if (lineInv) {
		steps.push({
			type: 'line_store',
			lot_number: lot.lot_number,
			product_code: product.code,
			product_category: product.category,
			quantity: lot.quantity,
			date: lineInv.scanned_at,
			details: { status: lineInv.status }
		});
	}

	// If this is a split child, add the split step and trace the parent
	if (lot.parent_lot_id) {
		const [parent] = await db
			.select({ lot_number: product_lots.lot_number })
			.from(product_lots)
			.where(eq(product_lots.id, lot.parent_lot_id));

		steps.push({
			type: 'split',
			lot_number: lot.lot_number,
			product_code: product.code,
			product_category: product.category,
			quantity: lot.quantity,
			date: lot.received_date,
			details: { parent_lot: parent?.lot_number ?? null }
		});

		// Continue tracing from the parent lot
		const parentSteps = await buildTimeline(lot.parent_lot_id);
		// Skip duplicate store steps from parent since parent is voided
		for (const ps of parentSteps) {
			if (ps.type !== 'pc_store' && ps.type !== 'line_store' && ps.type !== 'shipment') {
				steps.push(ps);
			}
		}
		return steps;
	}

	// If this is a repair lot
	if (lot.lot_number.startsWith('RPR-') && lot.work_order_output_id) {
		const [repairInfo] = await db
			.select({
				shift: repairs.shift,
				quantity_ok: repairs.quantity_ok,
				quantity_ng: repairs.quantity_ng,
				status: repairs.status
			})
			.from(repairs)
			.innerJoin(
				work_order_outputs,
				eq(repairs.work_order_output_id, work_order_outputs.id)
			)
			.where(eq(work_order_outputs.id, lot.work_order_output_id))
			.limit(1);

		steps.push({
			type: 'repair',
			lot_number: lot.lot_number,
			product_code: product.code,
			product_category: product.category,
			quantity: lot.quantity,
			date: lot.received_date,
			details: {
				shift: repairInfo?.shift ?? null,
				quantity_ok: repairInfo?.quantity_ok ?? null,
				quantity_ng: repairInfo?.quantity_ng ?? null
			}
		});
	}

	// If produced, trace through work order
	if (lot.source === 'PRODUCED' && lot.work_order_output_id) {
		const [output] = await db
			.select({
				id: work_order_outputs.id,
				work_order_id: work_order_outputs.work_order_id,
				quantity_ok: work_order_outputs.quantity_ok,
				quantity_repair: work_order_outputs.quantity_repair,
				quantity_ng: work_order_outputs.quantity_ng,
				shift: work_order_outputs.shift
			})
			.from(work_order_outputs)
			.where(eq(work_order_outputs.id, lot.work_order_output_id));

		if (output) {
			const [wo] = await db
				.select({
					wo_number: work_orders.wo_number,
					type: work_orders.type,
					status: work_orders.status,
					scheduled_date: work_orders.scheduled_date
				})
				.from(work_orders)
				.where(eq(work_orders.id, output.work_order_id));

			if (wo) {
				steps.push({
					type: 'work_order',
					lot_number: lot.lot_number,
					product_code: product.code,
					product_category: product.category,
					quantity: lot.quantity,
					date: wo.scheduled_date,
					details: {
						wo_number: wo.wo_number,
						wo_type: wo.type,
						wo_status: wo.status,
						shift: output.shift,
						quantity_ok: output.quantity_ok,
						quantity_repair: output.quantity_repair ?? 0,
						quantity_ng: output.quantity_ng ?? 0
					}
				});

				// Get issued materials (inputs)
				const issues = await db
					.select({
						product_lot_id: work_order_issues.product_lot_id,
						quantity: work_order_issues.quantity,
						status: work_order_issues.status,
						lot_number: product_lots.lot_number,
						product_code: products.code,
						product_category: products.category
					})
					.from(work_order_issues)
					.innerJoin(
						product_lots,
						eq(work_order_issues.product_lot_id, product_lots.id)
					)
					.innerJoin(products, eq(product_lots.product_id, products.id))
					.where(
						and(
							eq(work_order_issues.work_order_id, output.work_order_id),
							eq(work_order_issues.status, 'CONFIRMED')
						)
					);

				for (const issue of issues) {
					steps.push({
						type: 'issue',
						lot_number: issue.lot_number,
						product_code: issue.product_code,
						product_category: issue.product_category,
						quantity: issue.quantity,
						date: null,
						details: {
							wo_number: wo.wo_number,
							status: issue.status
						}
					});

					// Recursively trace each issued lot
					const childSteps = await buildTimeline(issue.product_lot_id);
					// Only add deeper steps (work_order, issue, raw_material) to avoid duplication
					for (const cs of childSteps) {
						if (
							cs.type === 'work_order' ||
							cs.type === 'issue' ||
							cs.type === 'raw_material' ||
							cs.type === 'repair' ||
							cs.type === 'split'
						) {
							steps.push(cs);
						}
					}
				}
			}
		}
	}

	// If purchased, this is the raw material origin
	if (lot.source === 'PURCHASED') {
		const specs = [
			meta?.spec || '',
			meta?.thickness ? `${meta.thickness}mm` : '',
			meta?.width ? `W${meta.width}` : '',
			meta?.length ? `L${meta.length}` : '',
			meta?.pitch ? `P${meta.pitch}` : ''
		]
			.filter(Boolean)
			.join(' ');

		steps.push({
			type: 'raw_material',
			lot_number: lot.lot_number,
			product_code: product.code,
			product_category: product.category,
			quantity: lot.quantity,
			date: lot.received_date,
			details: {
				supplier: lot.supplier,
				supplier_lot_number: lot.supplier_lot_number,
				specs: specs || null,
				weight_per_sheet: meta?.weight_per_sheet ? Number(meta.weight_per_sheet) : null,
				qty_per_sheet: meta?.qty_per_sheet ? Number(meta.qty_per_sheet) : null
			}
		});
	}

	return steps;
}

export const load: PageServerLoad = async ({ locals, url }) => {
	requireRole(locals, 'ADMIN', 'PLANNER', 'MPC', 'STAMPING', 'INVENTORY', 'DELIVERY');

	const lotNumber = url.searchParams.get('lot')?.trim();
	const shipmentId = url.searchParams.get('shipment');

	const results: TraceResult[] = [];
	let error: string | null = null;

	if (lotNumber) {
		const [lot] = await db
			.select({
				id: product_lots.id,
				lot_number: product_lots.lot_number,
				product_id: product_lots.product_id,
				quantity: product_lots.quantity
			})
			.from(product_lots)
			.where(eq(product_lots.lot_number, lotNumber));

		if (!lot) {
			error = `Lot not found: ${lotNumber}`;
		} else {
			const [prod] = await db
				.select({ code: products.code, category: products.category })
				.from(products)
				.where(eq(products.id, lot.product_id));

			results.push({
				lot_number: lot.lot_number,
				product_code: prod?.code ?? '',
				product_category: prod?.category ?? '',
				quantity: lot.quantity,
				timeline: await buildTimeline(lot.id)
			});
		}
	} else if (shipmentId) {
		const sid = Number(shipmentId);
		if (isNaN(sid)) {
			error = 'Invalid shipment ID';
		} else {
			const items = await db
				.select({
					product_lot_id: shipment_items.product_lot_id,
					lot_number: product_lots.lot_number,
					product_code: products.code,
					product_category: products.category,
					quantity: product_lots.quantity
				})
				.from(shipment_items)
				.innerJoin(product_lots, eq(shipment_items.product_lot_id, product_lots.id))
				.innerJoin(products, eq(product_lots.product_id, products.id))
				.where(eq(shipment_items.shipment_id, sid));

			if (items.length === 0) {
				error = 'No items found in shipment';
			} else {
				for (const item of items) {
					results.push({
						lot_number: item.lot_number,
						product_code: item.product_code,
						product_category: item.product_category,
						quantity: item.quantity,
						timeline: await buildTimeline(item.product_lot_id)
					});
				}
			}
		}
	}

	// Get all shipments for dropdown
	const allShipments = await db
		.select({
			id: shipments.id,
			shipment_number: shipments.shipment_number,
			status: shipments.status
		})
		.from(shipments)
		.orderBy(sql`${shipments.created_at} DESC`)
		.limit(50);

	// Get recent FG lots for quick search (only FINISH_GOODS can be traced end-to-end)
	const recentLots = await db
		.select({
			id: product_lots.id,
			lot_number: product_lots.lot_number,
			product_code: products.code,
			product_category: products.category,
			quantity: product_lots.quantity,
			source: product_lots.source,
			received_date: product_lots.received_date
		})
		.from(product_lots)
		.innerJoin(products, eq(product_lots.product_id, products.id))
		.where(
			and(
				eq(product_lots.is_active, 1),
				eq(products.category, 'FINISH_GOODS')
			)
		)
		.orderBy(sql`${product_lots.received_date} DESC`)
		.limit(30);

	return {
		results,
		error,
		allShipments,
		recentLots
	};
};
