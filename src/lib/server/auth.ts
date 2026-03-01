import { db } from './db/index';
import { sessions, users } from './db/schema';
import { eq } from 'drizzle-orm';
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { redirect, error } from '@sveltejs/kit';
import type { Cookies } from '@sveltejs/kit';

const scryptAsync = promisify(scrypt);

export const SESSION_COOKIE = 'mesa_session';
const SESSION_DURATION_MS = 8 * 60 * 60 * 1000; // 8 hours

export async function hashPassword(plain: string): Promise<string> {
	const salt = randomBytes(16).toString('hex');
	const derivedKey = (await scryptAsync(plain, salt, 64)) as Buffer;
	return `${salt}:${derivedKey.toString('hex')}`;
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
	const [salt, keyHex] = hash.split(':');
	const keyBuffer = Buffer.from(keyHex, 'hex');
	const derivedKey = (await scryptAsync(plain, salt, 64)) as Buffer;
	return timingSafeEqual(keyBuffer, derivedKey);
}

export async function createSession(userId: number): Promise<string> {
	const id = randomBytes(32).toString('hex');
	const expiresAt = new Date(Date.now() + SESSION_DURATION_MS).toISOString();
	await db.insert(sessions).values({ id, user_id: userId, expires_at: expiresAt });
	return id;
}

export async function validateSession(id: string): Promise<{
	id: number;
	name: string;
	email: string;
	role: string;
	permissions: string[];
} | null> {
	const result = await db
		.select({
			sessionId: sessions.id,
			expiresAt: sessions.expires_at,
			id: users.id,
			name: users.name,
			email: users.email,
			role: users.role,
			permissions: users.permissions
		})
		.from(sessions)
		.innerJoin(users, eq(sessions.user_id, users.id))
		.where(eq(sessions.id, id))
		.limit(1);

	if (!result.length) return null;

	const row = result[0];
	if (new Date(row.expiresAt) < new Date()) {
		await deleteSession(id);
		return null;
	}

	return {
		id: row.id,
		name: row.name,
		email: row.email,
		role: row.role,
		permissions: row.permissions as string[]
	};
}

export async function deleteSession(id: string): Promise<void> {
	await db.delete(sessions).where(eq(sessions.id, id));
}

export function setSessionCookie(cookies: Cookies, sessionId: string) {
	cookies.set(SESSION_COOKIE, sessionId, {
		path: '/',
		httpOnly: true,
		sameSite: 'strict',
		maxAge: SESSION_DURATION_MS / 1000
	});
}

export function clearSessionCookie(cookies: Cookies) {
	cookies.delete(SESSION_COOKIE, { path: '/' });
}

type User = { id: number; name: string; email: string; role: string; permissions: string[] };

export function requireRole(locals: App.Locals, ...roles: string[]): User {
	if (!locals.user) {
		redirect(303, '/login');
	}
	if (roles.length && !roles.includes(locals.user.role)) {
		error(403, 'Forbidden');
	}
	return locals.user;
}
