import { requireRole } from '$lib/server/auth';
import { getWorkOrderOutputsWithDetails } from '$lib/server/db/queries';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	requireRole(locals, 'STAMPING', 'ADMIN');

	const outputs = await getWorkOrderOutputsWithDetails(['BLANKING', 'STAMPING']);

	return { outputs };
};
