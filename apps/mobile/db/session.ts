import type { Session } from '@log/core';
import { eq } from 'drizzle-orm';
import type { Store } from './client';
import { session, sessionCommands } from './schema';

export const loadSession = (store: Store): Session | null => store.db.select().from(session).where(eq(session.id, 'current')).get()?.document ?? null;

/** One statement, so the workout is always either the old state or the new one, never a half. */
export function saveSession(store: Store, document: Session): void {
  const row = { id: 'current', document, updatedAt: store.now() };
  store.db.insert(session).values(row).onConflictDoUpdate({ target: session.id, set: { document, updatedAt: row.updatedAt } }).run();
}

export function clearSession(store: Store): void {
  store.db.delete(session).run();
  store.db.delete(sessionCommands).run();
}
