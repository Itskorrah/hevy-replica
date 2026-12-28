import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';
import type * as schema from './schema';

/** Synchronous on purpose: a change is on disk before the screen says so. */
export type Db = BaseSQLiteDatabase<'sync', unknown, typeof schema>;

export interface Store {
  db: Db;
  id(): string;
  now(): number;
}

const inside = new WeakSet<Db>();

/**
 * All of `change` happens, or none of it. Safe to nest: the outermost call owns the transaction,
 * because the phone's driver cannot start one inside another.
 */
export function atomically<T>(store: Store, change: () => T): T {
  if (inside.has(store.db)) return change();
  inside.add(store.db);
  try {
    return store.db.transaction(() => change(), { behavior: 'immediate' });
  } finally {
    inside.delete(store.db);
  }
}
