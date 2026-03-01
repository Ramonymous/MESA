import { db } from '$lib/server/db/index';
import {
	product_lots,
	products,
	work_orders,
	work_order_planned_lots,
	repairs,
	work_order_outputs,
	work_order_issues
} from '$lib/server/db/schema';
import { eq, inArray, sql, and, or } from 'drizzle-orm';
import { generateLotLabel, generateMultipleLabels, generateWOLabel } from '$lib/server/print';
import { requireRole } from '$lib/server/auth';
import type { RequestHandler } from './$types';

async function canPrintLot(lotId: number): Promise<{ canPrint: boolean; message?: string }> {
	const [lot] = await db
		.select({
			work_order_output_id: product_lots.work_order_output_id,
			source: product_lots.source
		})
		.from(product_lots)
		.where(eq(product_lots.id, lotId))
		.limit(1);

	if (!lot) return { canPrint: false, message: 'Lot not found' };

	// Check if lot has been issued to any WO (CONFIRMED status)
	const issued = await db
		.select({ id: work_order_issues.id })
		.from(work_order_issues)
		.where(
			and(eq(work_order_issues.product_lot_id, lotId), eq(work_order_issues.status, 'CONFIRMED'))
		)
		.limit(1);

	if (issued.length > 0) {
		return { canPrint: false, message: 'Cannot print: material already issued to work order' };
	}

	// For produced materials, check repair status
	if (lot.source === 'PRODUCED' && lot.work_order_output_id) {
		const pendingRepairs = await db
			.select({ id: repairs.id })
			.from(repairs)
			.innerJoin(work_order_outputs, eq(repairs.work_order_output_id, work_order_outputs.id))
			.where(
				and(
					eq(repairs.work_order_output_id, lot.work_order_output_id),
					sql`${repairs.status} != 'COMPLETED'`
				)
			)
			.limit(1);

		if (pendingRepairs.length > 0) {
			return { canPrint: false, message: 'Cannot print: pending repair evaluation' };
		}
	}

	return { canPrint: true };
}

export const POST: RequestHandler = async ({ request, locals }) => {
	try {
		requireRole(locals, 'ADMIN', 'MPC', 'PLANNER', 'STAMPING', 'DELIVERY', 'INVENTORY');
	} catch {
		return new Response('Unauthorized', { status: 401 });
	}

	const formData = await request.formData();
	const action = formData.get('action') as string;

	try {
		if (action === 'printLot') {
			const lotId = Number(formData.get('lot_id'));
			if (!lotId) return new Response('Missing lot_id', { status: 400 });

			const check = await canPrintLot(lotId);
			if (!check.canPrint) return new Response(check.message, { status: 400 });

			const [lot] = await db
				.select({
					lot_number: product_lots.lot_number,
					quantity: product_lots.quantity,
					supplier: product_lots.supplier,
					received_date: product_lots.received_date,
					product_id: product_lots.product_id,
					shift: work_order_outputs.shift
				})
				.from(product_lots)
				.leftJoin(work_order_outputs, eq(work_order_outputs.id, product_lots.work_order_output_id))
				.where(eq(product_lots.id, lotId))
				.limit(1);

			if (!lot) return new Response('Lot not found', { status: 404 });

			const [product] = await db
				.select({ code: products.code, category: products.category, meta_data: products.meta_data })
				.from(products)
				.where(eq(products.id, lot.product_id))
				.limit(1);

			const meta = product?.meta_data as Record<string, unknown> | null;
			const specs =
				[
					meta?.spec || '',
					meta?.thickness ? `${meta.thickness}mm` : '',
					meta?.width ? `W${meta.width}` : '',
					meta?.length ? `L${meta.length}` : ''
				]
					.filter(Boolean)
					.join(' ') || '-';

			const doc = await generateLotLabel({
				lot_number: lot.lot_number,
				product_code: product?.code || '',
				category: product?.category || '',
				quantity: lot.quantity,
				supplier: lot.supplier || undefined,
				received_date: lot.received_date || undefined,
				specs,
				shift: lot.shift || undefined
			});

			const pdf = doc.output('blob');
			return new Response(pdf, {
				headers: {
					'Content-Type': 'application/pdf',
					'Content-Disposition': `attachment; filename="${lot.lot_number}.pdf"`
				}
			});
		}

		if (action === 'printLots') {
			const lotIds = (formData.get('lot_ids') as string).split(',').map(Number).filter(Boolean);
			if (lotIds.length === 0) return new Response('Missing lot_ids', { status: 400 });

			for (const lotId of lotIds) {
				const check = await canPrintLot(lotId);
				if (!check.canPrint) return new Response(check.message, { status: 400 });
			}

			const lots = await db
				.select({
					id: product_lots.id,
					lot_number: product_lots.lot_number,
					quantity: product_lots.quantity,
					supplier: product_lots.supplier,
					received_date: product_lots.received_date,
					product_id: product_lots.product_id,
					shift: work_order_outputs.shift
				})
				.from(product_lots)
				.leftJoin(work_order_outputs, eq(work_order_outputs.id, product_lots.work_order_output_id))
				.where(inArray(product_lots.id, lotIds));

			const labels = await Promise.all(
				lots.map(async (lot) => {
					const [product] = await db
						.select({
							code: products.code,
							category: products.category,
							meta_data: products.meta_data
						})
						.from(products)
						.where(eq(products.id, lot.product_id));
					const meta = product?.meta_data as Record<string, unknown> | null;
					const specs =
						[
							meta?.spec || '',
							meta?.thickness ? `${meta.thickness}mm` : '',
							meta?.width ? `W${meta.width}` : '',
							meta?.length ? `L${meta.length}` : ''
						]
							.filter(Boolean)
							.join(' ') || '-';
					return {
						lot_number: lot.lot_number,
						product_code: product?.code || '',
						category: product?.category || '',
						quantity: lot.quantity,
						supplier: lot.supplier || undefined,
						received_date: lot.received_date || undefined,
						specs,
						shift: lot.shift || undefined
					};
				})
			);

			const doc = await generateMultipleLabels(labels);
			const pdf = doc.output('blob');
			return new Response(pdf, {
				headers: {
					'Content-Type': 'application/pdf',
					'Content-Disposition': 'attachment; filename="labels.pdf"'
				}
			});
		}

		if (action === 'printWO') {
			const woNumber = formData.get('wo_number') as string;
			const woType = formData.get('wo_type') as string;
			const quantity = Number(formData.get('quantity'));
			if (!woNumber) return new Response('Missing wo_number', { status: 400 });

			const doc = await generateWOLabel(woNumber, woType, quantity);
			const pdf = doc.output('blob');
			return new Response(pdf, {
				headers: {
					'Content-Type': 'application/pdf',
					'Content-Disposition': `attachment; filename="${woNumber}.pdf"`
				}
			});
		}

		if (action === 'printPlannedLabels') {
			const woId = Number(formData.get('wo_id'));
			if (!woId) return new Response('Missing wo_id', { status: 400 });

			const plannedLots = await db
				.select({
					id: work_order_planned_lots.id,
					lot_number: work_order_planned_lots.lot_number,
					quantity: work_order_planned_lots.quantity,
					product_id: work_order_planned_lots.product_id
				})
				.from(work_order_planned_lots)
				.where(eq(work_order_planned_lots.work_order_id, woId));

			const labels = await Promise.all(
				plannedLots.map(async (lot) => {
					const [product] = await db
						.select({ code: products.code, category: products.category })
						.from(products)
						.where(eq(products.id, lot.product_id));
					return {
						lot_number: lot.lot_number,
						product_code: product?.code || '',
						category: product?.category || '',
						quantity: lot.quantity
					};
				})
			);

			const doc = await generateMultipleLabels(labels);
			const pdf = doc.output('blob');
			return new Response(pdf, {
				headers: {
					'Content-Type': 'application/pdf',
					'Content-Disposition': 'attachment; filename="planned-labels.pdf"'
				}
			});
		}

		return new Response('Unknown action', { status: 400 });
	} catch (e) {
		console.error('Print error:', e);
		return new Response('Internal error', { status: 500 });
	}
};
