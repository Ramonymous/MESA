import { requireRole } from '$lib/server/auth';
import { getWorkOrdersByTypes } from '$lib/server/db/queries';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	requireRole(locals, 'MPC', 'ADMIN');
	const workOrders = await getWorkOrdersByTypes(['BLANKING', 'STAMPING'], false);
	return { workOrders };
};
