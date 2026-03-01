import { db } from '$lib/server/db/index';
import { products, product_groups } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { fail } from '@sveltejs/kit';
import { requireRole } from '$lib/server/auth';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	requireRole(locals, 'ADMIN');
	const rows = await db
		.select({
			id: products.id,
			code: products.code,
			category: products.category,
			group_id: products.group_id,
			group_name: product_groups.name,
			meta_data: products.meta_data
		})
		.from(products)
		.leftJoin(product_groups, eq(products.group_id, product_groups.id))
		.orderBy(products.code);
	const groups = await db.select().from(product_groups).orderBy(product_groups.name);
	return { products: rows, groups };
};

export const actions: Actions = {
	create: async ({ request, locals }) => {
		requireRole(locals, 'ADMIN');
		const data = await request.formData();
		const code = String(data.get('code') ?? '').trim();
		const category = String(data.get('category') ?? '');
		const group_id = data.get('group_id') ? Number(data.get('group_id')) : null;

		if (!code || !category)
			return fail(400, { error: 'Code and category are required', action: 'create' });

		const meta_data = buildMetaData(data, category);
		await db.insert(products).values({ code, category: category as any, group_id, meta_data });
		return { success: true };
	},

	update: async ({ request, locals }) => {
		requireRole(locals, 'ADMIN');
		const data = await request.formData();
		const id = Number(data.get('id'));
		const code = String(data.get('code') ?? '').trim();
		const category = String(data.get('category') ?? '');
		const group_id = data.get('group_id') ? Number(data.get('group_id')) : null;

		if (!code || !category)
			return fail(400, { error: 'Code and category are required', action: 'update' });

		const meta_data = buildMetaData(data, category);
		await db
			.update(products)
			.set({ code, category: category as any, group_id, meta_data })
			.where(eq(products.id, id));
		return { success: true };
	},

	delete: async ({ request, locals }) => {
		requireRole(locals, 'ADMIN');
		const data = await request.formData();
		const id = Number(data.get('id'));
		try {
			await db.delete(products).where(eq(products.id, id));
		} catch (e: any) {
			if (e?.code === '23503') {
				return fail(400, {
					error:
						'Cannot delete: this product is referenced by other records (BOM, work orders, etc.)'
				});
			}
			return fail(400, { error: 'Failed to delete product' });
		}
		return { success: true };
	}
};

function buildMetaData(data: FormData, category: string): Record<string, any> {
	if (category === 'FINISH_GOODS') {
		return {
			model: String(data.get('model') ?? ''),
			variant: String(data.get('variant') ?? ''),
			standard_packing: Number(data.get('standard_packing') ?? 0),
			is_assembly: data.get('is_assembly') ? 1 : 0
		};
	}
	if (category === 'SINGLE_PARTS') {
		return {
			model: String(data.get('model') ?? ''),
			variant: String(data.get('variant') ?? ''),
			source: String(data.get('source') ?? '') // PURCHASE  or PRODUCTION
		};
	}
	// RAW_MATERIALS variants
	return {
		spec: String(data.get('spec') ?? ''),
		thickness: String(data.get('thickness') ?? ''),
		width: String(data.get('width') ?? ''),
		length: String(data.get('length') ?? ''),
		pitch: String(data.get('pitch') ?? ''),
		weight_per_sheet: String(data.get('weight_per_sheet') ?? ''),
		qty_per_sheet: Number(data.get('qty_per_sheet') ?? 0),
		source: String(data.get('source') ?? '') // PURCHASE  or PRODUCTION
	};
}
