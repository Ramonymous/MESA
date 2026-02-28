import { validateSession, SESSION_COOKIE } from '$lib/server/auth';
import type { Handle } from '@sveltejs/kit';

export const handle: Handle = async ({ event, resolve }) => {
	const id = event.cookies.get(SESSION_COOKIE);
	event.locals.user = id ? await validateSession(id) : null;
	return resolve(event);
};
