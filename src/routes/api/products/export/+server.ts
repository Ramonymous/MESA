import { db } from '$lib/server/db/index';
import { products, product_groups } from '$lib/server/db/schema';
import { eq, or } from 'drizzle-orm';
import { validateSession, SESSION_COOKIE } from '$lib/server/auth';
import { error } from '@sveltejs/kit';

export const GET = async ({ url, cookies }) => {
	const sessionId = cookies.get(SESSION_COOKIE);
	if (!sessionId) error(401, 'Unauthorized');
	const user = await validateSession(sessionId);
	if (!user) error(401, 'Unauthorized');
	const category = url.searchParams.get('category');
	const template = url.searchParams.get('template');

	if (template) {
		const templateMap: Record<string, string[]> = {
			RAW_MATERIALS: [
				'code,category,group_name,spec,thickness,width,length,pitch,weight_per_sheet,qty_per_sheet,source'
			],
			STANDARD_PARTS: [
				'code,category,group_name,spec,thickness,width,length,pitch,weight_per_sheet,qty_per_sheet,source'
			],
			SINGLE_PARTS: ['code,category,group_name,model,variant,source'],
			FINISH_GOODS: ['code,category,group_name,model,variant,standard_packing,is_assembly']
		};

		const cols = templateMap[template ?? ''] ?? templateMap['RAW_MATERIALS'];
		const headers = new Headers();
		headers.set('Content-Type', 'text/csv');
		headers.set(
			'Content-Disposition',
			`attachment; filename="products_${template?.toLowerCase()}_template.csv"`
		);
		return new Response(cols[0] + '\n', { headers });
	}

	const rawMaterialCats = [
		'RAW_MATERIALS_COIL',
		'RAW_MATERIALS_BLANKING',
		'RAW_MATERIALS_BLANKING_SEPARATING',
		'RAW_MATERIALS_SHEET',
		'RAW_MATERIALS_SHEET_SEPARATING'
	];

	let productsList: any[];

	if (category === 'RAW_MATERIALS') {
		productsList = await db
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
			.where(or(...rawMaterialCats.map((c) => eq(products.category, c as any))));
	} else if (category) {
		productsList = await db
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
			.where(eq(products.category, category as any));
	} else {
		productsList = await db
			.select({
				id: products.id,
				code: products.code,
				category: products.category,
				group_id: products.group_id,
				group_name: product_groups.name,
				meta_data: products.meta_data
			})
			.from(products)
			.leftJoin(product_groups, eq(products.group_id, product_groups.id));
	}

	const isRawMaterial = (cat: string) =>
		cat.startsWith('RAW_MATERIALS') || cat === 'STANDARD_PARTS';

	const headers = new Headers();
	headers.set('Content-Type', 'text/csv');
	headers.set('Content-Disposition', `attachment; filename="products_${category ?? 'all'}.csv"`);

	let csvRows: string[];

	if (productsList.length > 0 && isRawMaterial(productsList[0].category)) {
		csvRows = [
			'code,category,group_name,spec,thickness,width,length,pitch,weight_per_sheet,qty_per_sheet,source'
		];
	} else if (productsList.length > 0 && productsList[0].category === 'SINGLE_PARTS') {
		csvRows = ['code,category,group_name,model,variant,source'];
	} else {
		csvRows = ['code,category,group_name,model,variant,standard_packing,is_assembly'];
	}

	for (const p of productsList) {
		const meta = p.meta_data ?? {};
		let row: (string | number)[];

		if (isRawMaterial(p.category)) {
			row = [
				p.code,
				p.category,
				p.group_name ?? '',
				meta.spec ?? '',
				meta.thickness ?? '',
				meta.width ?? '',
				meta.length ?? '',
				meta.pitch ?? '',
				meta.weight_per_sheet ?? '',
				meta.qty_per_sheet ?? '',
				meta.source ?? ''
			];
		} else if (p.category === 'SINGLE_PARTS') {
			row = [
				p.code,
				p.category,
				p.group_name ?? '',
				meta.model ?? '',
				meta.variant ?? '',
				meta.source ?? ''
			];
		} else {
			row = [
				p.code,
				p.category,
				p.group_name ?? '',
				meta.model ?? '',
				meta.variant ?? '',
				meta.standard_packing ?? '',
				meta.is_assembly ?? ''
			];
		}

		csvRows.push(row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','));
	}

	return new Response(csvRows.join('\n'), { headers });
};
