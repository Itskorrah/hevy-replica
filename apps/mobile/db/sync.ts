import { and, asc, eq, getTableColumns, inArray, isNotNull, isNull } from 'drizzle-orm';
import { atomically, type Store } from './client';
import { fromWire, PLACES, readItem, toWire, type Kind } from './kinds';
import { getMeta, setMeta } from './meta';
import { acknowledge, isWaiting, pending, refuse, yielded, type Outgoing } from './outbox';
import { exercises as exerciseTable, workoutExercises, workoutMedia, workoutSets } from './schema';

type Doc = Record<string, unknown>;
export interface Change { mutation_id: string; kind: string; key: string; op: string; base_rev: number; edited_at: string; content: Doc | null }
export interface Item { kind: string; key: string; rev: number; edited_at: string; content: Doc }
export interface Answer { mutation_id: string; status: 'ok' | 'refused'; rev?: number; reason?: string; /** The server had a later edit, which is in `item`, or null if that was a deletion. */ kept?: 'server'; item?: Item | null }
export interface Page { items: Item[]; deleted: { kind: string; key: string; rev: number }[]; next: number; more: boolean }
/** Routes 5 and 6. Both throw when the server cannot be reached; then nothing has changed here and it is safe to repeat. */
export interface Server { push(changes: Change[]): Promise<Answer[]>; pull(since: number): Promise<Page> }

function content(store: Store, kind: Kind, key: string): Doc | null {
  const place = PLACES[kind];
  const row = place && readItem(store, place, key);
  if (!place || !row) return null;
  const doc = toWire(place.table, row, ['rev', 'editedAt', ...(place.single ? ['id'] : [])]);
  if (kind !== 'workout') return doc;
  const list = store.db.select().from(workoutExercises).where(eq(workoutExercises.workoutId, key)).orderBy(asc(workoutExercises.position)).all();
  const sets = Map.groupBy(
    list.length ? store.db.select().from(workoutSets).where(inArray(workoutSets.workoutExerciseId, list.map((e) => e.id))).orderBy(asc(workoutSets.position)).all() : [],
    (s) => s.workoutExerciseId,
  );
  return {
    ...doc,
    exercises: list.map((e) => ({
      ...toWire(workoutExercises, e, ['workoutId', 'position']),
      sets: (sets.get(e.id) ?? []).map((s) => toWire(workoutSets, s, ['workoutExerciseId', 'position'])),
    })),
    // Only files that have arrived. The workout is sent once more when another one has.
    media: store.db.select().from(workoutMedia).where(and(eq(workoutMedia.workoutId, key), isNotNull(workoutMedia.storagePath))).orderBy(asc(workoutMedia.position)).all()
      .map((m) => toWire(workoutMedia, m, ['workoutId', 'position'])),
  };
}

/** Writes what the server has, as it is. Not queued: it comes from there. */
function apply(store: Store, item: Item): void {
  const place = PLACES[item.kind as Kind];
  if (!place) return;
  const { exercises = [], media = [], ...own } = item.content as Doc & { exercises?: (Doc & { sets: Doc[] })[]; media?: Doc[] };
  const row = { ...fromWire(place.table, own), rev: item.rev, editedAt: Date.parse(item.edited_at) };
  // The key is in the content too, except for the kinds there is only one of. Those rows may not exist here yet.
  const key = place.single ? { id: 'me' } : {};
  // The server keeps the day an item was made to itself. Here it is the day of the edit that brought it.
  const made = 'createdAt' in getTableColumns(place.table) ? { createdAt: row.editedAt } : {};
  store.db.insert(place.table).values({ ...key, ...made, ...row }).onConflictDoUpdate({ target: place.key, set: row }).run();
  if (item.kind !== 'workout') return;
  store.db.delete(workoutExercises).where(eq(workoutExercises.workoutId, item.key)).run();
  exercises.forEach(({ sets, ...e }, position) => {
    const exercise = { ...fromWire(workoutExercises, e), workoutId: item.key, position } as typeof workoutExercises.$inferInsert;
    // This version of the app may not know the exercise yet. What the workout remembers of it is enough to show it, and an
    // update brings the rest. Archived, so that nobody is offered half an exercise.
    store.db.insert(exerciseTable).values({
      id: exercise.exerciseId, name: exercise.exerciseName, type: exercise.exerciseType, equipment: exercise.equipment, primaryMuscle: exercise.primaryMuscle,
      secondaryMuscles: exercise.secondaryMuscles, bodyweightFactor: exercise.bodyweightFactor, loadEntry: exercise.loadEntry, archivedAt: store.now(),
    }).onConflictDoNothing().run();
    store.db.insert(workoutExercises).values(exercise).run();
    if (sets.length) store.db.insert(workoutSets).values(sets.map((s, i) => ({ ...fromWire(workoutSets, s), workoutExerciseId: exercise.id, position: i }) as typeof workoutSets.$inferInsert)).run();
  });
  // What this phone has not sent yet is unknown to the server, and stays.
  const unsent = store.db.select().from(workoutMedia).where(and(eq(workoutMedia.workoutId, item.key), isNull(workoutMedia.storagePath))).orderBy(asc(workoutMedia.position)).all();
  store.db.delete(workoutMedia).where(eq(workoutMedia.workoutId, item.key)).run();
  [...media.map((m) => fromWire(workoutMedia, m)), ...unsent]
    .forEach((m, position) => store.db.insert(workoutMedia).values({ ...m, workoutId: item.key, position } as typeof workoutMedia.$inferInsert).run());
}

function remove(store: Store, kind: string, key: string): void {
  const place = PLACES[kind as Kind];
  if (place && !place.single) store.db.delete(place.table).where(eq(place.key, key)).run();
}

function settle(store: Store, sent: Outgoing, answer: Answer): void {
  atomically(store, () => {
    if (answer.status === 'refused') return refuse(store, sent, answer.reason ?? 'unknown');
    if (answer.kept !== 'server') return acknowledge(store, sent, answer.rev ?? 0);
    // Someone else's later edit won. If the item changed here meanwhile, that change still has to be compared with it.
    if (!yielded(store, sent)) return;
    if (answer.item) apply(store, answer.item);
    else remove(store, sent.kind, sent.entityKey);
  });
}

/** A version of the app that knows more kinds has to look at everything again, or it would miss what it skipped before. */
function since(store: Store): number {
  const kinds = Object.keys(PLACES).join();
  if (getMeta(store, 'sync_kinds') !== kinds) {
    setMeta(store, 'sync_kinds', kinds);
    setMeta(store, 'pulled_rev', '0');
  }
  return Number(getMeta(store, 'pulled_rev') ?? 0);
}

/**
 * Sends what waits, then fetches what is new. Every step is stored on its own, so it can stop anywhere
 * and simply start again. Tells how many items came from elsewhere.
 */
export async function exchange(store: Store, server: Server): Promise<number> {
  for (let batch = pending(store); batch.length; batch = pending(store)) {
    const answers = await server.push(batch.map((o) => ({
      mutation_id: o.mutationId, kind: o.kind, key: o.entityKey, op: o.op, base_rev: o.baseRev, edited_at: new Date(o.editedAt).toISOString(),
      content: o.op === 'upsert' ? content(store, o.kind as Kind, o.entityKey) : null,
    })));
    const byId = new Map(answers.map((a) => [a.mutation_id, a]));
    for (const sent of batch) {
      const answer = byId.get(sent.mutationId);
      if (!answer) throw new Error('The server did not answer every change');
      settle(store, sent, answer);
    }
  }
  let changed = 0;
  for (let more = true; more;) {
    const page = await server.pull(since(store));
    atomically(store, () => {
      for (const item of page.items) {
        const place = PLACES[item.kind as Kind];
        // What waits here is compared by the server when it is sent. What came back from our own push is already here.
        if (!place || isWaiting(store, item.kind, item.key) || Number(readItem(store, place, item.key)?.rev ?? 0) >= item.rev) continue;
        apply(store, item);
        changed += 1;
      }
      for (const gone of page.deleted) {
        if (isWaiting(store, gone.kind, gone.key)) continue;
        remove(store, gone.kind, gone.key);
        changed += 1;
      }
      setMeta(store, 'pulled_rev', String(page.next));
    });
    more = page.more;
  }
  return changed;
}
