import { db } from '$lib/server/db/index';
import {
	work_orders,
	work_order_issues,
	work_order_outputs,
	work_order_planned_lots,
	products,
	product_groups,
	product_lots,
	users
} from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { error } from '@sveltejs/kit';
import { requireRole } from '$lib/server/auth';
import type { PageServerLoad } from './$types';

type Issue = {
	id: number;
	quantity: number;
	status: string;
	issued_at: string;
	lot_number: string;
	product_code: string;
	category: string;
};

type Output = {
	id: number;
	shift: string;
	quantity_ok: number;
	quantity_repair: number;
	quantity_ng: number;
	lot_number: string;
	recorded_at: string;
	product_code: string | null;
};

type PlannedLot = {
	id: number;
	lot_number: string;
	quantity: number;
	product_code: string | null;
};

type Summary = {
	totalOk: number;
	totalRepair: number;
	totalNg: number;
	totalOutput: number;
	progress: number;
};

export const load: PageServerLoad = async ({ locals, params }) => {
	requireRole(locals, 'PLANNER', 'ADMIN');
	const id = Number(params.id);

	const [wo] = await db
		.select({
			id: work_orders.id,
			wo_number: work_orders.wo_number,
			type: work_orders.type,
			status: work_orders.status,
			quantity: work_orders.quantity,
			scheduled_date: work_orders.scheduled_date,
			created_at: work_orders.created_at,
			product_id: work_orders.product_id,
			group_id: work_orders.group_id,
			product_code: products.code,
			product_category: products.category,
			group_name: product_groups.name,
			created_by_name: users.name
		})
		.from(work_orders)
		.leftJoin(products, eq(work_orders.product_id, products.id))
		.leftJoin(product_groups, eq(work_orders.group_id, product_groups.id))
		.leftJoin(users, eq(work_orders.created_by, users.id))
		.where(eq(work_orders.id, id))
		.limit(1);

	if (!wo) error(404, 'Work order not found');

	const issues = await db
		.select({
			id: work_order_issues.id,
			quantity: work_order_issues.quantity,
			status: work_order_issues.status,
			issued_at: work_order_issues.issued_at,
			lot_number: product_lots.lot_number,
			product_code: products.code,
			category: products.category
		})
		.from(work_order_issues)
		.innerJoin(product_lots, eq(work_order_issues.product_lot_id, product_lots.id))
		.innerJoin(products, eq(product_lots.product_id, products.id))
		.where(eq(work_order_issues.work_order_id, id));

	const outputs = await db
		.select({
			id: work_order_outputs.id,
			shift: work_order_outputs.shift,
			quantity_ok: work_order_outputs.quantity_ok,
			quantity_repair: work_order_outputs.quantity_repair,
			quantity_ng: work_order_outputs.quantity_ng,
			lot_number: work_order_outputs.lot_number,
			recorded_at: work_order_outputs.recorded_at,
			product_code: products.code
		})
		.from(work_order_outputs)
		.leftJoin(products, eq(work_order_outputs.product_id, products.id))
		.where(eq(work_order_outputs.work_order_id, id));

	const plannedLots: PlannedLot[] =
		wo.type === 'WELDING'
			? await db
					.select({
						id: work_order_planned_lots.id,
						lot_number: work_order_planned_lots.lot_number,
						quantity: work_order_planned_lots.quantity,
						product_code: products.code
					})
					.from(work_order_planned_lots)
					.leftJoin(products, eq(work_order_planned_lots.product_id, products.id))
					.where(eq(work_order_planned_lots.work_order_id, id))
			: [];

	const summary: Summary = {
		totalOk: outputs.reduce((s, o) => s + o.quantity_ok, 0),
		totalRepair: outputs.reduce((s, o) => s + o.quantity_repair, 0),
		totalNg: outputs.reduce((s, o) => s + o.quantity_ng, 0),
		totalOutput: outputs.reduce((s, o) => s + o.quantity_ok + o.quantity_repair + o.quantity_ng, 0),
		progress:
			wo.quantity > 0
				? Math.round(
						(outputs.reduce((s, o) => s + o.quantity_ok + o.quantity_repair, 0) / wo.quantity) * 100
					)
				: 0
	};

	return { wo, issues: issues as Issue[], outputs: outputs as Output[], plannedLots, summary };
};
