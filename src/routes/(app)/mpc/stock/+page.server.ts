import { db } from '$lib/server/db/index';
import { product_lots, products, work_order_issues } from '$lib/server/db/schema';
import { eq, sql, desc } from 'drizzle-orm';
import { requireRole } from '$lib/server/auth';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	requireRole(locals, 'MPC', 'ADMIN');

	const rawMaterialCategories = [
		'RAW_MATERIALS_COIL',
		'RAW_MATERIALS_BLANKING',
		'RAW_MATERIALS_BLANKING_SEPARATING',
		'RAW_MATERIALS_SHEET',
		'RAW_MATERIALS_SHEET_SEPARATING',
		'STANDARD_PARTS'
	];

	const allLots = await db
		.select({
			id: product_lots.id,
			lot_number: product_lots.lot_number,
			product_id: products.id,
			product_code: products.code,
			product_category: products.category,
			quantity: product_lots.quantity,
			received_date: product_lots.received_date,
			supplier: product_lots.supplier,
			supplier_lot_number: product_lots.supplier_lot_number,
			source: product_lots.source,
			specs: sql<string>`concat(
				COALESCE(${products.meta_data}->>'spec', ''), ' ',
				COALESCE(${products.meta_data}->>'thickness', ''), ' x ',
				COALESCE(${products.meta_data}->>'length', ''), ' x ',
				COALESCE(${products.meta_data}->>'width', '')
			)`
		})
		.from(product_lots)
		.innerJoin(products, eq(product_lots.product_id, products.id))
		.where(sql`${product_lots.is_active} = 1`)
		.orderBy(products.code, desc(product_lots.received_date));

	const issuedQuantities: Record<number, number> = {};
	const issuedResults = await db
		.select({
			product_lot_id: work_order_issues.product_lot_id,
			total_issued: sql<number>`SUM(${work_order_issues.quantity})`
		})
		.from(work_order_issues)
		.where(eq(work_order_issues.status, 'CONFIRMED'))
		.groupBy(work_order_issues.product_lot_id);

	for (const r of issuedResults) {
		issuedQuantities[r.product_lot_id] = Number(r.total_issued);
	}

	const stockMap: Record<number, any> = {};
	const lotsByProduct: Record<number, any[]> = {};

	for (const lot of allLots) {
		if (!rawMaterialCategories.includes(lot.product_category)) continue;

		const availableQty = lot.quantity - (issuedQuantities[lot.id] || 0);
		if (availableQty <= 0) continue;

		if (!stockMap[lot.product_id]) {
			stockMap[lot.product_id] = {
				product_id: lot.product_id,
				product_code: lot.product_code,
				product_category: lot.product_category,
				specs: lot.specs,
				total_quantity: 0,
				lot_count: 0
			};
			lotsByProduct[lot.product_id] = [];
		}

		stockMap[lot.product_id].total_quantity += availableQty;
		stockMap[lot.product_id].lot_count++;

		lotsByProduct[lot.product_id].push({
			id: lot.id,
			lot_number: lot.lot_number,
			quantity: lot.quantity,
			available_qty: availableQty,
			received_date: lot.received_date,
			supplier: lot.supplier,
			supplier_lot_number: lot.supplier_lot_number,
			source: lot.source
		});
	}

	const stock = Object.values(stockMap).sort((a, b) =>
		a.product_code.localeCompare(b.product_code)
	);

	return { stock, lotsByProduct };
};
