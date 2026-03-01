import { db } from '$lib/server/db/index';
import { product_lots, products } from '$lib/server/db/schema';
import { eq, desc, inArray, and, sql } from 'drizzle-orm';
import { fail } from '@sveltejs/kit';
import { requireRole } from '$lib/server/auth';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	requireRole(locals, 'MPC', 'ADMIN');
	type LotRow = {
		id: number;
		lot_number: string;
		supplier_lot_number: string | null;
		supplier: string | null;
		quantity: number;
		received_date: string;
		product_code: string;
		product_category: string;
	};
	const lots: LotRow[] = await db
		.select({
			id: product_lots.id,
			lot_number: product_lots.lot_number,
			supplier_lot_number: product_lots.supplier_lot_number,
			supplier: product_lots.supplier,
			quantity: product_lots.quantity,
			received_date: product_lots.received_date,
			product_code: products.code,
			product_category: products.category
		})
		.from(product_lots)
		.innerJoin(products, eq(product_lots.product_id, products.id))
		.where(eq(product_lots.source, 'PURCHASED'))
		.orderBy(desc(product_lots.id));

	const rawMaterialProducts = await db
		.select({ id: products.id, code: products.code, category: products.category })
		.from(products)
		.where(
			and(
				inArray(products.category, [
					'RAW_MATERIALS_COIL',
					'RAW_MATERIALS_BLANKING',
					'RAW_MATERIALS_BLANKING_SEPARATING',
					'RAW_MATERIALS_SHEET',
					'RAW_MATERIALS_SHEET_SEPARATING',
					'STANDARD_PARTS'
				] as any[]),
				sql`${products.meta_data}->>'source' = 'PURCHASE'`
			)
		)
		.orderBy(products.code);

	return { lots, rawMaterialProducts };
};

function generateLotNumber(productCode: string, receivedDate: string, seq: number): string {
	const cleanCode = productCode.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
	const datePart = receivedDate.replace(/-/g, '').slice(2);
	const seqPart = String(seq).padStart(3, '0');
	return `LOT-${cleanCode}-${datePart}-${seqPart}`;
}

export const actions: Actions = {
	receive: async ({ request, locals }) => {
		requireRole(locals, 'MPC', 'ADMIN');
		const data = await request.formData();

		const date = String(data.get('date') ?? '').trim();
		const supplier = String(data.get('supplier') ?? '').trim();

		if (!date || !supplier) {
			return fail(400, { error: 'Date and Supplier are required' });
		}

		const items: { product_id: number; qty: number; supplier_lot_number: string }[] = [];
		let i = 0;
		while (true) {
			const productIdStr = data.get(`items[${i}][product_id]`);
			const qtyStr = data.get(`items[${i}][qty]`);
			const supplierLotStr = data.get(`items[${i}][supplier_lot_number]`);

			if (!productIdStr) break;

			const product_id = Number(productIdStr);
			const qty = Number(qtyStr);
			const supplier_lot_number = String(supplierLotStr ?? '').trim();

			if (!product_id || qty < 1 || !supplier_lot_number) {
				return fail(400, { error: `Invalid data in row ${i + 1}` });
			}

			items.push({ product_id, qty, supplier_lot_number });
			i++;
		}

		if (items.length === 0) {
			return fail(400, { error: 'At least one item is required' });
		}

		const inserts: (typeof product_lots.$inferInsert)[] = [];

		for (const item of items) {
			const product = await db
				.select({ code: products.code })
				.from(products)
				.where(eq(products.id, item.product_id))
				.limit(1);

			if (!product.length) {
				return fail(400, { error: `Product not found for row` });
			}

			const existingCountResult = await db
				.select({ count: sql<number>`count(*)` })
				.from(product_lots)
				.where(
					and(eq(product_lots.product_id, item.product_id), eq(product_lots.received_date, date))
				);

			const seq = (existingCountResult[0]?.count ?? 0) + 1;
			const lot_number = generateLotNumber(product[0].code, date, seq);

			inserts.push({
				product_id: item.product_id,
				lot_number,
				supplier_lot_number: item.supplier_lot_number,
				supplier,
				quantity: item.qty,
				source: 'PURCHASED',
				received_date: date,
				is_active: 1
			});
		}

		await db.insert(product_lots).values(inserts);

		// Get the inserted lot IDs
		const newLots = await db
			.select({ id: product_lots.id, lot_number: product_lots.lot_number })
			.from(product_lots)
			.where(
				inArray(
					product_lots.lot_number,
					inserts.map((i) => i.lot_number!)
				)
			);

		return { success: true, newLots };
	}
};
