import { db } from '$lib/server/db/index';
import {
	work_orders,
	work_order_outputs,
	product_lots,
	products,
	product_groups,
	repairs
} from '$lib/server/db/schema';
import { eq, sum, like } from 'drizzle-orm';
import { error, fail } from '@sveltejs/kit';
import { requireRole } from '$lib/server/auth';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params }) => {
	requireRole(locals, 'STAMPING', 'ADMIN');
	const id = Number(params.id);

	const [wo] = await db
		.select({
			id: work_orders.id,
			wo_number: work_orders.wo_number,
			type: work_orders.type,
			status: work_orders.status,
			quantity: work_orders.quantity,
			group_id: work_orders.group_id,
			product_id: work_orders.product_id,
			product_code: products.code,
			product_category: products.category,
			group_name: product_groups.name
		})
		.from(work_orders)
		.leftJoin(products, eq(work_orders.product_id, products.id))
		.leftJoin(product_groups, eq(work_orders.group_id, product_groups.id))
		.where(eq(work_orders.id, id))
		.limit(1);

	if (!wo) error(404, 'Work order not found');

	let groupProducts: { id: number; code: string; category: string }[] = [];
	if (wo.group_id) {
		groupProducts = await db
			.select({ id: products.id, code: products.code, category: products.category })
			.from(products)
			.where(eq(products.group_id, wo.group_id));
	}

	const outputsRaw = await db
		.select({
			id: work_order_outputs.id,
			lot_id: product_lots.id,
			shift: work_order_outputs.shift,
			quantity_ok: work_order_outputs.quantity_ok,
			quantity_repair: work_order_outputs.quantity_repair,
			quantity_ng: work_order_outputs.quantity_ng,
			lot_number: work_order_outputs.lot_number,
			ng_reason: work_order_outputs.ng_reason,
			recorded_at: work_order_outputs.recorded_at,
			product_code: products.code
		})
		.from(work_order_outputs)
		.leftJoin(product_lots, eq(product_lots.work_order_output_id, work_order_outputs.id))
		.leftJoin(products, eq(work_order_outputs.product_id, products.id))
		.where(eq(work_order_outputs.work_order_id, id));

	// For each output, get repair evaluation data
	const outputs = await Promise.all(
		outputsRaw.map(async (o) => {
			const repairData = await db
				.select({
					status: repairs.status,
					ok: sum(repairs.quantity_ok),
					ng: sum(repairs.quantity_ng)
				})
				.from(repairs)
				.where(eq(repairs.work_order_output_id, o.id))
				.groupBy(repairs.status);

			const allStatuses = repairData.map((r) => r.status);
			const overallStatus = allStatuses.includes('IN_REPAIR')
				? 'IN_REPAIR'
				: allStatuses.includes('PENDING')
					? 'PENDING'
					: allStatuses.includes('COMPLETED')
						? 'COMPLETED'
						: null;
			const evalOk = repairData.reduce((s, r) => s + (r.ok ? Number(r.ok) : 0), 0);
			const evalNg = repairData.reduce((s, r) => s + (r.ng ? Number(r.ng) : 0), 0);
			const totalRepairQty = o.quantity_repair;
			const evaluatedQty = evalOk + evalNg;
			const pendingRepair = totalRepairQty - evaluatedQty;

			// Final disposition: original OK + repaired OK, original NG + evaluated NG
			const final_ok = o.quantity_ok + evalOk;
			const final_ng = o.quantity_ng + evalNg;

			return {
				...o,
				repair_status: overallStatus,
				final_ok,
				final_ng,
				pending_repair: pendingRepair > 0 ? pendingRepair : 0
			};
		})
	);

	return { wo, groupProducts, outputs };
};

export const actions: Actions = {
	recordOutput: async ({ request, locals, params }) => {
		const user = requireRole(locals, 'STAMPING', 'ADMIN');
		const woId = Number(params.id);

		const data = await request.formData();
		const shift = String(data.get('shift') ?? '') as 'A' | 'B' | 'C';
		const isSeparating = data.get('is_separating') === 'true';

		if (!shift) {
			return fail(400, { error: 'Shift is required' });
		}

		const [wo] = await db.select().from(work_orders).where(eq(work_orders.id, woId)).limit(1);
		if (!wo) return fail(404, { error: 'Work order not found' });

		const today = new Date();
		const yy = String(today.getFullYear()).slice(2);
		const mm = String(today.getMonth() + 1).padStart(2, '0');
		const dd = String(today.getDate()).padStart(2, '0');
		const dateStr = today.toISOString().slice(0, 10);
		const newLots: { id: number }[] = [];

		await db.transaction(async (tx) => {
			if (isSeparating && wo.group_id) {
				const groupProducts = await tx
					.select({ id: products.id, code: products.code })
					.from(products)
					.where(eq(products.group_id, wo.group_id));

				let totalOk = 0;
				for (const gp of groupProducts) {
					const qtyOk = Number(data.get(`qty_ok_${gp.id}`) ?? 0);
					const qtyRepair = Number(data.get(`qty_repair_${gp.id}`) ?? 0);
					const qtyNg = Number(data.get(`qty_ng_${gp.id}`) ?? 0);

					if (qtyOk + qtyRepair + qtyNg === 0) continue;

					const lotPrefix = `LOT-STP-${yy}${mm}${dd}-`;
					const existing = await tx
						.select({ lot_number: product_lots.lot_number })
						.from(product_lots)
						.where(like(product_lots.lot_number, `${lotPrefix}%`))
						.orderBy(product_lots.lot_number);
					const seq = existing.length > 0 ? Number(existing[0].lot_number.split('-').pop()) + 1 : 1;
					const lot_number = `${lotPrefix}${String(seq).padStart(3, '0')}`;

					const [output] = await tx
						.insert(work_order_outputs)
						.values({
							work_order_id: woId,
							product_id: gp.id,
							shift,
							quantity_ok: qtyOk,
							quantity_repair: qtyRepair,
							quantity_ng: qtyNg,
							lot_number,
							recorded_by: user.id,
							recorded_at: dateStr
						})
						.returning({ id: work_order_outputs.id });

					if (qtyOk > 0) {
						const [newLot] = await tx
							.insert(product_lots)
							.values({
								product_id: gp.id,
								lot_number,
								quantity: qtyOk,
								source: 'PRODUCED',
								received_date: dateStr,
								work_order_output_id: output.id,
								is_active: 1
							})
							.returning({ id: product_lots.id });
						newLots.push(newLot);
					}

					if (qtyRepair > 0) {
						await tx.insert(repairs).values({
							work_order_output_id: output.id,
							shift,
							quantity_in: qtyRepair,
							status: 'PENDING',
							recorded_by: user.id,
							recorded_at: dateStr
						});
					}

					totalOk += qtyOk;
				}

				const totalOkResult = await tx
					.select({ total: sum(work_order_outputs.quantity_ok) })
					.from(work_order_outputs)
					.where(eq(work_order_outputs.work_order_id, woId));
				const totalOkAll = Number(totalOkResult[0]?.total ?? 0);

				if (totalOkAll >= wo.quantity) {
					await tx.update(work_orders).set({ status: 'COMPLETED' }).where(eq(work_orders.id, woId));
				}
			} else {
				const product_id = wo.product_id;
				const quantity_ok = Number(data.get('quantity_ok') ?? 0);
				const quantity_repair = Number(data.get('quantity_repair') ?? 0);
				const quantity_ng = Number(data.get('quantity_ng') ?? 0);

				if (quantity_ok + quantity_repair + quantity_ng === 0) {
					return fail(400, { error: 'At least one quantity is required' });
				}

				const lotPrefix = `LOT-STP-${yy}${mm}${dd}-`;
				const existing = await tx
					.select({ lot_number: product_lots.lot_number })
					.from(product_lots)
					.where(like(product_lots.lot_number, `${lotPrefix}%`))
					.orderBy(product_lots.lot_number);
				const seq = existing.length > 0 ? Number(existing[0].lot_number.split('-').pop()) + 1 : 1;
				const lot_number = `${lotPrefix}${String(seq).padStart(3, '0')}`;

				const [output] = await tx
					.insert(work_order_outputs)
					.values({
						work_order_id: woId,
						product_id,
						shift,
						quantity_ok,
						quantity_repair,
						quantity_ng,
						lot_number,
						recorded_by: user.id,
						recorded_at: dateStr
					})
					.returning({ id: work_order_outputs.id });

				if (quantity_ok > 0) {
					const [newLot] = await tx
						.insert(product_lots)
						.values({
							product_id,
							lot_number,
							quantity: quantity_ok,
							source: 'PRODUCED',
							received_date: dateStr,
							work_order_output_id: output.id,
							is_active: 1
						})
						.returning({ id: product_lots.id });
					newLots.push(newLot);
				}

				if (quantity_repair > 0) {
					await tx.insert(repairs).values({
						work_order_output_id: output.id,
						shift,
						quantity_in: quantity_repair,
						status: 'PENDING',
						recorded_by: user.id,
						recorded_at: dateStr
					});
				}

				// NG items also go to repair for tracking/rework
				if (quantity_ng > 0) {
					await tx.insert(repairs).values({
						work_order_output_id: output.id,
						shift,
						quantity_in: quantity_ng,
						status: 'PENDING',
						ng_reason: 'From WO output - needs evaluation',
						recorded_by: user.id,
						recorded_at: dateStr
					});
				}

				const totalOkResult = await tx
					.select({ total: sum(work_order_outputs.quantity_ok) })
					.from(work_order_outputs)
					.where(eq(work_order_outputs.work_order_id, woId));
				const totalOk = Number(totalOkResult[0]?.total ?? 0);

				if (totalOk >= wo.quantity) {
					await tx.update(work_orders).set({ status: 'COMPLETED' }).where(eq(work_orders.id, woId));
				}
			}
		});

		return { success: true, newLots };
	}
};
