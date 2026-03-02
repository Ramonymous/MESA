import { db } from '$lib/server/db/index';
import { product_lots, products } from '$lib/server/db/schema';
import { eq, desc, inArray, and, sql } from 'drizzle-orm';
import { fail } from '@sveltejs/kit';
import { requireRole } from '$lib/server/auth';
import { getLotsWithProducts, getRawMaterialProductsWithSpecs } from '$lib/server/db/queries';
import type { Actions, PageServerLoad } from './$types';

const RAW_MATERIAL_CATEGORIES = [
	'RAW_MATERIALS_COIL',
	'RAW_MATERIALS_BLANKING',
	'RAW_MATERIALS_BLANKING_SEPARATING',
	'RAW_MATERIALS_SHEET',
	'RAW_MATERIALS_SHEET_SEPARATING'
];

export const load: PageServerLoad = async ({ locals }) => {
	requireRole(locals, 'MPC', 'ADMIN');

	const [lots, allProducts] = await Promise.all([
		getLotsWithProducts([eq(product_lots.source, 'PURCHASED')]),
		getRawMaterialProductsWithSpecs()
	]);

	const rawMaterialProducts = allProducts
		.filter((p) => (p.meta_data?.source as string) === 'PURCHASE')
		.filter((p) => RAW_MATERIAL_CATEGORIES.includes(p.category));

	const rawMaterialLots = lots.filter((l) => RAW_MATERIAL_CATEGORIES.includes(l.product_category));

	return { lots: rawMaterialLots, rawMaterialProducts };
};

function generateLotNumber(receivedDate: string, seq: number): string {
	const datePart = receivedDate.replace(/-/g, '').slice(2);
	const seqPart = String(seq).padStart(3, '0');
	return `LOT-RM-${datePart}-${seqPart}`;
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

			const prefix = `LOT-RM-${date.replace(/-/g, '').slice(2)}`;
			const existingCountResult = await db
				.select({ count: sql<number>`count(*)` })
				.from(product_lots)
				.where(sql`${product_lots.lot_number} LIKE ${prefix + '%'}`);

			const seq = (existingCountResult[0]?.count ?? 0) + 1;
			const lot_number = generateLotNumber(date, seq);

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
