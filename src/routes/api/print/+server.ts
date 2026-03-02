import { db } from '$lib/server/db/index';
import {
	product_lots,
	products,
	work_orders,
	work_order_planned_lots,
	repairs,
	work_order_outputs,
	work_order_issues,
	bill_of_materials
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
		if (action === 'previewPlannedLabels') {
			const woId = Number(formData.get('wo_id'));
			if (!woId) return Response.json({ error: 'Missing wo_id' }, { status: 400 });

			try {
				const unprintedLots = await db
					.select({ id: work_order_planned_lots.id })
					.from(work_order_planned_lots)
					.where(eq(work_order_planned_lots.work_order_id, woId));

				return Response.json({
					printableCount: unprintedLots.length,
					message:
						unprintedLots.length > 0
							? `Ready to print ${unprintedLots.length} label(s).`
							: 'No planned lots found.'
				});
			} catch (e) {
				console.error('Preview error:', e);
				return Response.json(
					{ error: 'Database error', printableCount: 0, message: 'Error checking labels' },
					{ status: 500 }
				);
			}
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

			if (plannedLots.length === 0) {
				return new Response('No planned lots found', { status: 400 });
			}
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

			if (plannedLots.length === 0) {
				return new Response('No planned lots found', { status: 400 });
			}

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

			const today = new Date().toISOString().slice(0, 10);
			await db
				.update(work_order_planned_lots)
				.set({ is_printed: true, printed_at: today })
				.where(
					inArray(
						work_order_planned_lots.id,
						plannedLots.map((l) => l.id)
					)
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
