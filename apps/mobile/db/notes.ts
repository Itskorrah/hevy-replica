import { desc, eq } from 'drizzle-orm';
import { atomically, type Store } from './client';
import { enqueue } from './outbox';
import { pinnedNotes } from './schema';

/** What the person always wants to see with an exercise. One each: if two phones made one at the same time, both show the one with the lower id. */
export const allPinnedNotes = (store: Store): Map<string, string> =>
  new Map(store.db.select().from(pinnedNotes).orderBy(desc(pinnedNotes.id)).all().map((n) => [n.exerciseId, n.content]));

const rowOf = (store: Store, exerciseId: string) =>
  store.db.select().from(pinnedNotes).where(eq(pinnedNotes.exerciseId, exerciseId)).orderBy(pinnedNotes.id).get();

/** An empty text takes the note away. */
export function savePinnedNote(store: Store, exerciseId: string, text: string): void {
  const content = text.trim();
  const old = rowOf(store, exerciseId);
  if ((old?.content ?? '') === content) return;
  atomically(store, () => {
    if (!content) {
      for (const { id } of store.db.select().from(pinnedNotes).where(eq(pinnedNotes.exerciseId, exerciseId)).all()) {
        enqueue(store, 'pinned_note', id, 'delete');
        store.db.delete(pinnedNotes).where(eq(pinnedNotes.id, id)).run();
      }
      return;
    }
    const id = old?.id ?? store.id();
    const row = { content, editedAt: store.now() };
    store.db.insert(pinnedNotes).values({ id, exerciseId, createdAt: store.now(), ...row }).onConflictDoUpdate({ target: pinnedNotes.id, set: row }).run();
    enqueue(store, 'pinned_note', id, 'upsert');
  });
}
