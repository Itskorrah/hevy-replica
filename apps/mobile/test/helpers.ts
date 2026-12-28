import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import type { Store } from '../db/client';
import { migrate, PRAGMAS } from '../db/migrate';
import * as schema from '../db/schema';

export const rawDb = () => {
  const raw = new Database(':memory:');
  raw.exec(PRAGMAS);
  return { raw, db: { exec: (sql: string) => void raw.exec(sql), userVersion: () => raw.pragma('user_version', { simple: true }) as number } };
};

export function testStore(): Store & { raw: Database.Database; clock: { now: number } } {
  const { raw, db } = rawDb();
  migrate(db);
  let ids = 0;
  const clock = { now: 1_700_000_000_000 };
  return { db: drizzle(raw, { schema }), raw, clock, id: () => `00000000-0000-4000-8000-${String(++ids).padStart(12, '0')}`, now: () => clock.now };
}
