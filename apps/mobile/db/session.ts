import { LATER, type Session } from '@log/core';
import { eq } from 'drizzle-orm';
import { atomically, type Store } from './client';
import { session, sessionCommands } from './schema';

/** `current` is being trained. `past` is an earlier workout opened to be changed, `routine` a routine in the editor. */
export type Slot = 'current' | 'past' | 'routine';

export function loadSession(store: Store, slot: Slot = 'current'): Session | null {
  const document = store.db.select().from(session).where(eq(session.id, slot)).get()?.document;
  // A workout started by an older version of the app lacks what was added since.
  return document ? { ...LATER, ...document } : null;
}

/** One statement, so the workout is always either the old state or the new one, never a half. */
export function saveSession(store: Store, document: Session, slot: Slot = 'current'): void {
  const row = { id: slot, document, updatedAt: store.now() };
  store.db.insert(session).values(row).onConflictDoUpdate({ target: session.id, set: { document, updatedAt: row.updatedAt } }).run();
}

export function clearSession(store: Store, slot: Slot = 'current'): void {
  atomically(store, () => {
    store.db.delete(session).where(eq(session.id, slot)).run();
    if (slot === 'current') store.db.delete(sessionCommands).run();
  });
}
