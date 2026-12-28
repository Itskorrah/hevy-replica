import { and, asc, eq, isNull, sql } from 'drizzle-orm';
import type { Store } from './client';
import { outbox } from './schema';

export type Kind =
  | 'settings' | 'profile_private' | 'exercise' | 'exercise_pref' | 'pinned_note' | 'folder' | 'routine' | 'workout'
  | 'measurement' | 'progress_photo' | 'equipment_profile' | 'trainer_profile' | 'trainer_rule'
  | 'trainer_program' | 'trainer_workout' | 'import_batch';

export type Outgoing = typeof outbox.$inferSelect;

const item = (kind: Kind, key: string) => and(eq(outbox.kind, kind), eq(outbox.entityKey, key));

/** Call inside the transaction that saves the item. */
export function enqueue(store: Store, kind: Kind, key: string, op: 'upsert' | 'delete'): void {
  const change = { mutationId: store.id(), op, editedAt: store.now(), refused: null, attempts: 0 };
  store.db.insert(outbox).values({ kind, entityKey: key, ...change }).onConflictDoUpdate({ target: [outbox.kind, outbox.entityKey], set: change }).run();
}

/** What may be sent now, in the order the items first appeared. */
export function pending(store: Store, limit = 50): Outgoing[] {
  return store.db.select().from(outbox).where(isNull(outbox.refused)).orderBy(asc(outbox.seq)).limit(limit).all();
}

export function waiting(store: Store): number {
  return store.db.select({ n: sql<number>`count(*)` }).from(outbox).get()?.n ?? 0;
}

/** The server took `sent`. If the item changed meanwhile it stays, now based on the new revision. */
export function acknowledge(store: Store, sent: Outgoing, rev: number): void {
  store.db.delete(outbox).where(eq(outbox.mutationId, sent.mutationId)).run();
  store.db.update(outbox).set({ baseRev: rev }).where(item(sent.kind as Kind, sent.entityKey)).run();
}

/** A refused item stays on the phone, marked with the reason. It is never dropped silently. */
export const refuse = (store: Store, sent: Outgoing, reason: string): void => {
  store.db.update(outbox).set({ refused: reason, attempts: sent.attempts + 1 }).where(eq(outbox.mutationId, sent.mutationId)).run();
};
