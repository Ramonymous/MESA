import { redirect } from '@sveltejs/kit';
import { deleteSession, clearSessionCookie, SESSION_COOKIE } from '$lib/server/auth';
import type { Actions } from './$types';

export const actions: Actions = {
	default: async ({ cookies }) => {
		const id = cookies.get(SESSION_COOKIE);
		if (id) {
			await deleteSession(id);
			clearSessionCookie(cookies);
		}
		redirect(303, '/login');
	}
};
