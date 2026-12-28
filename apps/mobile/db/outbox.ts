import { and, asc, eq, isNotNull, isNull, sql } from 'drizzle-orm';
import type { Store } from './client';
import { PLACES, revOf, type Kind } from './kinds';
import { outbox } from './schema';

export type { Kind } from './kinds';

export type Outgoing = typeof outbox.$inferSelect;

const item = (kind: Kind, key: string) => and(eq(outbox.kind, kind), eq(outbox.entityKey, key));

let queued: (() => void) | undefined;
/** Told after something was queued, so that it can be sent. The listener has to wait for the transaction to end. */
export const onQueued = (listener: () => void): void => { queued = listener; };

/** Call inside the transaction that saves the item, and before it is deleted. */
export function enqueue(store: Store, kind: Kind, key: string, op: 'upsert' | 'delete'): void {
  const change = { mutationId: store.id(), op, editedAt: store.now(), refused: null, attempts: 0 };
  store.db.insert(outbox).values({ kind, entityKey: key, baseRev: revOf(store, kind, key), ...change }).onConflictDoUpdate({ target: [outbox.kind, outbox.entityKey], set: change }).run();
  queued?.();
}

/** What may be sent now, in the order the items first appeared. */
export function pending(store: Store, limit = 50): Outgoing[] {
  return store.db.select().from(outbox).where(isNull(outbox.refused)).orderBy(asc(outbox.seq)).limit(limit).all();
}

export function waiting(store: Store): number {
  return store.db.select({ n: sql<number>`count(*)` }).from(outbox).get()?.n ?? 0;
}

export const refusedCount = (store: Store): number => store.db.select({ n: sql<number>`count(*)` }).from(outbox).where(isNotNull(outbox.refused)).get()?.n ?? 0;

/** The server took `sent`. If the item changed meanwhile it stays, now based on the new revision. */
export function acknowledge(store: Store, sent: Outgoing, rev: number): void {
  store.db.delete(outbox).where(eq(outbox.mutationId, sent.mutationId)).run();
  store.db.update(outbox).set({ baseRev: rev }).where(item(sent.kind as Kind, sent.entityKey)).run();
  const place = PLACES[sent.kind as Kind];
  if (place) store.db.update(place.table).set({ rev }).where(eq(place.key, sent.entityKey)).run();
}

/** The server kept another version. True when nothing changed here since `sent`, so that version may take its place. */
export function yielded(store: Store, sent: Outgoing): boolean {
  return store.db.delete(outbox).where(eq(outbox.mutationId, sent.mutationId)).returning({ seq: outbox.seq }).all().length > 0;
}

/** Also true for a refused one: it exists only here. */
export const isWaiting = (store: Store, kind: string, key: string): boolean =>
  !!store.db.select({ seq: outbox.seq }).from(outbox).where(item(kind as Kind, key)).get();

/** A refused item stays on the phone, marked with the reason. It is never dropped silently. */
export const refuse = (store: Store, sent: Outgoing, reason: string): void => {
  store.db.update(outbox).set({ refused: reason, attempts: sent.attempts + 1 }).where(eq(outbox.mutationId, sent.mutationId)).run();
};
