import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { scrypt, randomBytes } from 'node:crypto';
import { promisify } from 'node:util';
import { users } from './schema';

const scryptAsync = promisify(scrypt);
async function hashPassword(plain: string): Promise<string> {
  const salt = randomBytes(16).toString('hex');
  const key = (await scryptAsync(plain, salt, 64)) as Buffer;
  return `${salt}:${key.toString('hex')}`;
}

const client = postgres(process.env.DATABASE_URL!);
const db = drizzle(client);

async function seed() {
  console.log('🌱 Seeding database...');

  // Hash default password 'password' for all seed users
  const defaultHash = await hashPassword('password');

  // ============================================================
  // USERS
  // ============================================================
  console.log('👤 Seeding users...');
  const [admin] = await db
    .insert(users)
    .values([
      {
        name: 'Admin',
        email: 'admin@mesa.com',
        hashed_password: defaultHash,
        role: 'ADMIN',
        permissions: { permissions: ['*'] },
      },
    ])
    .returning();
}

seed().catch((e) => {
  console.error('❌ Seeding failed:', e);
  process.exit(1);
});