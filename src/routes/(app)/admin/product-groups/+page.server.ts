import { db } from '$lib/server/db/index';
import { product_groups, products } from '$lib/server/db/schema';
import { eq, count } from 'drizzle-orm';
import { fail, redirect } from '@sveltejs/kit';
import { requireRole } from '$lib/server/auth';
import { productGroupCache } from '$lib/server/db/cache';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	requireRole(locals, 'ADMIN');
	const groups = await db.select().from(product_groups).orderBy(product_groups.id);
	return { groups };
};

export const actions: Actions = {
	create: async ({ request, locals }) => {
		requireRole(locals, 'ADMIN');
		const data = await request.formData();
		const name = String(data.get('name') ?? '').trim();
		if (!name) return fail(400, { error: 'Name is required', action: 'create' });
		await db.insert(product_groups).values({ name });
		productGroupCache.clear();
		return { success: true };
	},

	update: async ({ request, locals }) => {
		requireRole(locals, 'ADMIN');
		const data = await request.formData();
		const id = Number(data.get('id'));
		const name = String(data.get('name') ?? '').trim();
		if (!name) return fail(400, { error: 'Name is required', action: 'update' });
		await db.update(product_groups).set({ name }).where(eq(product_groups.id, id));
		productGroupCache.clear();
		return { success: true };
	},

	delete: async ({ request, locals }) => {
		requireRole(locals, 'ADMIN');
		const data = await request.formData();
		const id = Number(data.get('id'));
		const [{ value: refCount }] = await db
			.select({ value: count() })
			.from(products)
			.where(eq(products.group_id, id));
		if (refCount > 0) {
			return fail(400, {
				error: `Cannot delete: ${refCount} product(s) reference this group`,
				action: 'delete'
			});
		}
		await db.delete(product_groups).where(eq(product_groups.id, id));
		productGroupCache.clear();
		return { success: true };
	}
};
