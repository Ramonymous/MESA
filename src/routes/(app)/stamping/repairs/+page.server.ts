import { db } from '$lib/server/db/index';
import { repairs } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { fail } from '@sveltejs/kit';
import { requireRole } from '$lib/server/auth';
import { getRepairsWithDetails } from '$lib/server/db/queries';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	requireRole(locals, 'STAMPING', 'ADMIN');
	const repairsList = await getRepairsWithDetails();
	return { repairs: repairsList };
};

export const actions: Actions = {
	startRepair: async ({ request, locals }) => {
		requireRole(locals, 'STAMPING', 'ADMIN');
		const data = await request.formData();
		const id = Number(data.get('id'));
		await db.update(repairs).set({ status: 'IN_REPAIR' }).where(eq(repairs.id, id));
		return { success: true };
	}
};
