import { fail, redirect } from '@sveltejs/kit';
import { db } from '$lib/server/db/index';
import { users } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { verifyPassword, createSession, setSessionCookie } from '$lib/server/auth';
import type { Actions } from './$types';

export const actions: Actions = {
	default: async ({ request, cookies, locals }) => {
		if (locals.user) redirect(303, '/');

		const data = await request.formData();
		const email = String(data.get('email') ?? '');
		const password = String(data.get('password') ?? '');

		if (!email || !password) {
			return fail(400, { error: 'Email and password are required', email });
		}

		const result = await db.select().from(users).where(eq(users.email, email)).limit(1);
		const user = result[0];

		if (!user || !(await verifyPassword(password, user.hashed_password))) {
			return fail(400, { error: 'Invalid email or password', email });
		}

		const sessionId = await createSession(user.id);
		setSessionCookie(cookies, sessionId);
		redirect(303, '/intro');
	}
};
