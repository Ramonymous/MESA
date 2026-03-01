import { db } from '$lib/server/db/index';
import { users } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { fail } from '@sveltejs/kit';
import { requireRole, hashPassword } from '$lib/server/auth';
import type { Actions, PageServerLoad } from './$types';

const ROLE_PERMISSIONS: Record<string, string[]> = {
	ADMIN: ['*'],
	PLANNER: ['work_orders:create', 'work_orders:read', 'work_orders:cancel'],
	MPC: ['receive:create', 'issues:create', 'issues:confirm'],
	STAMPING: ['work_orders:read', 'outputs:create', 'repairs:read', 'repairs:complete'],
	INVENTORY: ['inventory:scan', 'inventory:confirm', 'inventory:issue'],
	DELIVERY: ['delivery:store', 'delivery:split', 'shipments:create', 'shipments:ship']
};

export const load: PageServerLoad = async ({ locals }) => {
	requireRole(locals, 'ADMIN');
	const allUsers = await db
		.select({ id: users.id, name: users.name, email: users.email, role: users.role })
		.from(users)
		.orderBy(users.name);
	return { users: allUsers };
};

export const actions: Actions = {
	create: async ({ request, locals }) => {
		requireRole(locals, 'ADMIN');
		const data = await request.formData();
		const name = String(data.get('name') ?? '').trim();
		const email = String(data.get('email') ?? '')
			.trim()
			.toLowerCase();
		const password = String(data.get('password') ?? '');
		const role = String(data.get('role') ?? '');

		if (!name || !email || !password || !role) {
			return fail(400, { error: 'All fields are required', action: 'create' });
		}

		const hashed_password = await hashPassword(password);
		const permissions = ROLE_PERMISSIONS[role] ?? [];
		await db.insert(users).values({ name, email, hashed_password, role, permissions });
		return { success: true };
	},

	update: async ({ request, locals }) => {
		requireRole(locals, 'ADMIN');
		const data = await request.formData();
		const id = Number(data.get('id'));
		const name = String(data.get('name') ?? '').trim();
		const email = String(data.get('email') ?? '')
			.trim()
			.toLowerCase();
		const role = String(data.get('role') ?? '');
		const password = String(data.get('password') ?? '');

		if (!name || !email || !role) {
			return fail(400, { error: 'Name, email, and role are required', action: 'update' });
		}

		const updates: Record<string, any> = {
			name,
			email,
			role,
			permissions: ROLE_PERMISSIONS[role] ?? []
		};
		if (password) updates.hashed_password = await hashPassword(password);
		await db.update(users).set(updates).where(eq(users.id, id));
		return { success: true };
	},

	delete: async ({ request, locals }) => {
		requireRole(locals, 'ADMIN');
		const data = await request.formData();
		const id = Number(data.get('id'));
		if (id === locals.user!.id)
			return fail(400, { error: 'Cannot delete your own account', action: 'delete' });
		await db.delete(users).where(eq(users.id, id));
		return { success: true };
	}
};
