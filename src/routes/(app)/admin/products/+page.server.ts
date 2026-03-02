import { db } from '$lib/server/db/index';
import { products, product_groups } from '$lib/server/db/schema';
import { eq, desc } from 'drizzle-orm';
import { fail } from '@sveltejs/kit';
import { requireRole } from '$lib/server/auth';
import { productCache, productGroupCache } from '$lib/server/db/cache';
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
		.orderBy(desc(products.id));
	const groups = await db.select().from(product_groups).orderBy(product_groups.name);
	return { products: rows, groups };
};

export const actions: Actions = {
	create: async ({ request, locals }) => {
		requireRole(locals, 'ADMIN');
		const data = await request.formData();
		const code = String(data.get('code') ?? '').trim();
		const category = String(data.get('category') ?? '');
		const groupIdRaw = data.get('group_id');
		const group_id = groupIdRaw && String(groupIdRaw).trim() ? Number(groupIdRaw) : null;

		if (!code || !category)
			return fail(400, { error: 'Code and category are required', action: 'create' });

		const meta_data = buildMetaData(data, category);
		try {
			await db.insert(products).values({ code, category: category as any, group_id, meta_data });
		} catch (e: any) {
			if (e?.code === '23505') {
				return fail(400, { error: `Product code "${code}" already exists`, action: 'create' });
			}
			throw e;
		}
		productCache.clear();
		productGroupCache.clear();
		return { success: true };
	},

	update: async ({ request, locals }) => {
		requireRole(locals, 'ADMIN');
		const data = await request.formData();
		const id = Number(data.get('id'));
		const code = String(data.get('code') ?? '').trim();
		const category = String(data.get('category') ?? '');
		const groupIdRaw = data.get('group_id');
		const group_id = groupIdRaw && String(groupIdRaw).trim() ? Number(groupIdRaw) : null;

		if (!code || !category)
			return fail(400, { error: 'Code and category are required', action: 'update' });

		const meta_data = buildMetaData(data, category);
		try {
			await db
				.update(products)
				.set({ code, category: category as any, group_id, meta_data })
				.where(eq(products.id, id));
		} catch (e: any) {
			if (e?.code === '23505') {
				return fail(400, { error: `Product code "${code}" already exists`, action: 'update' });
			}
			throw e;
		}
		productCache.clear();
		productGroupCache.clear();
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
		productCache.clear();
		productGroupCache.clear();
		return { success: true };
	},

	import: async ({ request, locals }) => {
		requireRole(locals, 'ADMIN');
		const formData = await request.formData();
		const file = formData.get('file') as File;

		if (!file || file.size === 0) {
			return fail(400, { error: 'No file provided' });
		}

		const text = await file.text();
		const lines = text.split('\n').filter((line) => line.trim());

		if (lines.length < 2) {
			return fail(400, { error: 'CSV file is empty or has no data rows' });
		}

		const headerLine = lines[0].toLowerCase();
		const headers = headerLine.split(',').map((h) => h.trim().replace(/"/g, ''));

		const codeIdx = headers.indexOf('code');
		const categoryIdx = headers.indexOf('category');

		if (codeIdx === -1 || categoryIdx === -1) {
			return fail(400, { error: 'CSV must have "code" and "category" columns' });
		}

		const groupNameIdx = headers.indexOf('group_name');
		const specIdx = headers.indexOf('spec');
		const thicknessIdx = headers.indexOf('thickness');
		const widthIdx = headers.indexOf('width');
		const lengthIdx = headers.indexOf('length');
		const pitchIdx = headers.indexOf('pitch');
		const weightIdx = headers.indexOf('weight_per_sheet');
		const qtyIdx = headers.indexOf('qty_per_sheet');
		const sourceIdx = headers.indexOf('source');
		const modelIdx = headers.indexOf('model');
		const variantIdx = headers.indexOf('variant');
		const packingIdx = headers.indexOf('standard_packing');
		const assemblyIdx = headers.indexOf('is_assembly');

		const validCategories = [
			'RAW_MATERIALS_COIL',
			'RAW_MATERIALS_BLANKING',
			'RAW_MATERIALS_BLANKING_SEPARATING',
			'RAW_MATERIALS_SHEET',
			'RAW_MATERIALS_SHEET_SEPARATING',
			'STANDARD_PARTS',
			'SINGLE_PARTS',
			'FINISH_GOODS'
		];

		let imported = 0;
		let skipped = 0;
		const errors: string[] = [];

		for (let i = 1; i < lines.length; i++) {
			const line = lines[i].trim();
			if (!line) continue;

			const values = parseCSVLine(line);
			const code = values[codeIdx]?.trim();
			const category = values[categoryIdx]?.trim();

			if (!code || !category) {
				errors.push(`Row ${i + 1}: Missing code or category`);
				skipped++;
				continue;
			}

			if (!validCategories.includes(category)) {
				errors.push(`Row ${i + 1}: Invalid category "${category}"`);
				skipped++;
				continue;
			}

			let groupId: number | null = null;
			const groupName = groupNameIdx >= 0 ? values[groupNameIdx]?.trim() : '';
			if (groupName) {
				const [group] = await db
					.select({ id: product_groups.id })
					.from(product_groups)
					.where(eq(product_groups.name, groupName))
					.limit(1);
				if (!group) {
					errors.push(`Row ${i + 1}: Group "${groupName}" not found`);
					skipped++;
					continue;
				}
				groupId = group.id;
			}

			const meta_data: Record<string, any> = {};
			if (specIdx >= 0 && values[specIdx]) meta_data.spec = values[specIdx];
			if (thicknessIdx >= 0 && values[thicknessIdx]) meta_data.thickness = values[thicknessIdx];
			if (widthIdx >= 0 && values[widthIdx]) meta_data.width = values[widthIdx];
			if (lengthIdx >= 0 && values[lengthIdx]) meta_data.length = values[lengthIdx];
			if (pitchIdx >= 0 && values[pitchIdx]) meta_data.pitch = values[pitchIdx];
			if (weightIdx >= 0 && values[weightIdx]) meta_data.weight_per_sheet = values[weightIdx];
			if (qtyIdx >= 0 && values[qtyIdx]) meta_data.qty_per_sheet = Number(values[qtyIdx]);
			if (sourceIdx >= 0 && values[sourceIdx]) meta_data.source = values[sourceIdx];
			if (modelIdx >= 0 && values[modelIdx]) meta_data.model = values[modelIdx];
			if (variantIdx >= 0 && values[variantIdx]) meta_data.variant = values[variantIdx];
			if (packingIdx >= 0 && values[packingIdx])
				meta_data.standard_packing = Number(values[packingIdx]);
			if (assemblyIdx >= 0 && values[assemblyIdx])
				meta_data.is_assembly =
					values[assemblyIdx] === '1' || values[assemblyIdx] === 'true' ? 1 : 0;

			try {
				await db
					.insert(products)
					.values({ code, category: category as any, group_id: groupId, meta_data })
					.onConflictDoUpdate({
						target: products.code,
						set: { category: category as any, group_id: groupId, meta_data }
					});
				imported++;
			} catch (e: any) {
				errors.push(`Row ${i + 1}: ${e.message}`);
				skipped++;
			}
		}

		productCache.clear();
		productGroupCache.clear();
		return { imported, skipped, errors: errors.slice(0, 10) };
	}
};

function parseCSVLine(line: string): string[] {
	const result: string[] = [];
	let current = '';
	let inQuotes = false;

	for (let i = 0; i < line.length; i++) {
		const char = line[i];
		if (char === '"') {
			if (inQuotes && line[i + 1] === '"') {
				current += '"';
				i++;
			} else {
				inQuotes = !inQuotes;
			}
		} else if (char === ',' && !inQuotes) {
			result.push(current);
			current = '';
		} else {
			current += char;
		}
	}
	result.push(current);
	return result;
}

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
