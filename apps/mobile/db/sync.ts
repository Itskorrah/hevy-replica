import type { Exercise } from '@log/core';
import { and, asc, eq, getTableColumns, inArray, isNotNull, isNull } from 'drizzle-orm';
import { atomically, type Store } from './client';
import { fromWire, PLACES, readItem, toWire, type Kind } from './kinds';
import { getMeta, setMeta } from './meta';
import { acknowledge, isWaiting, pending, refuse, yielded, type Outgoing } from './outbox';
import {
  exerciseMedia, exercises as exerciseTable, routineExercises, routineFolders, routineSets, workoutExercises, workoutMedia, workoutSets,
} from './schema';

type Doc = Record<string, unknown>;
export interface Change { mutation_id: string; kind: string; key: string; op: string; base_rev: number; edited_at: string; content: Doc | null }
export interface Item { kind: string; key: string; rev: number; edited_at: string; content: Doc }
export interface Answer { mutation_id: string; status: 'ok' | 'refused'; rev?: number; reason?: string; /** The server had a later edit, which is in `item`, or null if that was a deletion. */ kept?: 'server'; item?: Item | null }
export interface Page { items: Item[]; deleted: { kind: string; key: string; rev: number }[]; next: number; more: boolean }
/** Routes 5 and 6. Both throw when the server cannot be reached; then nothing has changed here and it is safe to repeat. */
export interface Server { push(changes: Change[]): Promise<Answer[]>; pull(since: number): Promise<Page> }

/** What stays on this phone: how a folder is folded here, and names to search a built-in exercise by. */
const LOCAL: Partial<Record<Kind, string[]>> = { folder: ['collapsed'], exercise: ['aliases'] };

const pictures = (rows: Doc[], table: typeof workoutMedia | typeof exerciseMedia) => rows.map((m) => toWire(table, m, ['workoutId', 'exerciseId', 'position']));
/** Exercises with their sets, for the two kinds that have them. */
const nested = (exerciseTable: typeof workoutExercises | typeof routineExercises, setTable: typeof workoutSets | typeof routineSets, list: { id: string }[], sets: Map<string, Doc[]>) =>
  list.map((e) => ({
    ...toWire(exerciseTable, e, ['workoutId', 'routineId', 'position']),
    sets: (sets.get(e.id) ?? []).map((s) => toWire(setTable, s, ['workoutExerciseId', 'routineExerciseId', 'position'])),
  }));

function content(store: Store, kind: Kind, key: string): Doc | null {
  const place = PLACES[kind];
  const row = place && readItem(store, place, key);
  if (!place || !row) return null;
  const doc = toWire(place.table, row, ['rev', 'editedAt', ...(place.single ? ['id'] : []), ...(LOCAL[kind] ?? [])]);
  switch (kind) {
    case 'workout': {
      const list = store.db.select().from(workoutExercises).where(eq(workoutExercises.workoutId, key)).orderBy(asc(workoutExercises.position)).all();
      const sets = store.db.select().from(workoutSets).where(inArray(workoutSets.workoutExerciseId, list.map((e) => e.id))).orderBy(asc(workoutSets.position)).all();
      return {
        ...doc, exercises: nested(workoutExercises, workoutSets, list, Map.groupBy(sets, (s) => s.workoutExerciseId)),
        // Only files that have arrived. The workout is sent once more when another one has.
        media: pictures(store.db.select().from(workoutMedia).where(and(eq(workoutMedia.workoutId, key), isNotNull(workoutMedia.storagePath))).orderBy(asc(workoutMedia.position)).all(), workoutMedia),
      };
    }
    case 'routine': {
      const list = store.db.select().from(routineExercises).where(eq(routineExercises.routineId, key)).orderBy(asc(routineExercises.position)).all();
      const sets = store.db.select().from(routineSets).where(inArray(routineSets.routineExerciseId, list.map((e) => e.id))).orderBy(asc(routineSets.position)).all();
      return { ...doc, exercises: nested(routineExercises, routineSets, list, Map.groupBy(sets, (s) => s.routineExerciseId)) };
    }
    case 'exercise':
      return { ...doc, media: pictures(store.db.select().from(exerciseMedia).where(and(eq(exerciseMedia.exerciseId, key), isNotNull(exerciseMedia.storagePath))).orderBy(asc(exerciseMedia.position)).all(), exerciseMedia) };
    default: return doc;
  }
}

/**
 * This version of the app may not know an exercise yet, or it comes with a later page. What the workout or the routine
 * says of it is enough to show it, and the rest follows. Archived, so that nobody is offered half an exercise.
 */
function introduce(store: Store, e: Doc): void {
  const known = fromWire(exerciseTable, e) as typeof exerciseTable.$inferInsert;
  store.db.insert(exerciseTable).values({ ...known, id: String(e.exercise_id), name: String(e.exercise_name), type: e.exercise_type as Exercise['type'], notes: null, archivedAt: store.now() }).onConflictDoNothing().run();
}

type Nested = Doc & { sets: Doc[] };

/** Writes what the server has, as it is. Not queued: it comes from there. */
function apply(store: Store, item: Item): void {
  const { kind, key } = item;
  const place = PLACES[kind as Kind];
  if (!place) return;
  const { exercises = [], media = [], ...own } = item.content as Doc & { exercises?: Nested[]; media?: Doc[] };
  const row = { ...fromWire(place.table, own), rev: item.rev, editedAt: Date.parse(item.edited_at) };
  // A folder that comes with a later page.
  if (kind === 'routine' && typeof own.folder_id === 'string') store.db.insert(routineFolders).values({ id: own.folder_id, title: '', editedAt: 0 }).onConflictDoNothing().run();
  // The key is in the content too, except for the kinds there is only one of. Those rows may not exist here yet.
  const single = place.single ? { id: 'me' } : {};
  // The server keeps the day an item was made to itself. Here it is the day of the edit that brought it.
  const made = 'createdAt' in getTableColumns(place.table) ? { createdAt: row.editedAt } : {};
  store.db.insert(place.table).values({ ...single, ...made, ...row }).onConflictDoUpdate({ target: place.key, set: row }).run();
  if (kind === 'workout') {
    store.db.delete(workoutExercises).where(eq(workoutExercises.workoutId, key)).run();
    exercises.forEach(({ sets, ...e }, position) => {
      const exercise = { ...fromWire(workoutExercises, e), workoutId: key, position } as typeof workoutExercises.$inferInsert;
      introduce(store, e);
      store.db.insert(workoutExercises).values(exercise).run();
      if (sets.length) store.db.insert(workoutSets).values(sets.map((s, i) => ({ ...fromWire(workoutSets, s), workoutExerciseId: exercise.id, position: i }) as typeof workoutSets.$inferInsert)).run();
    });
    // What this phone has not sent yet is unknown to the server, and stays.
    const unsent = store.db.select().from(workoutMedia).where(and(eq(workoutMedia.workoutId, key), isNull(workoutMedia.storagePath))).orderBy(asc(workoutMedia.position)).all();
    store.db.delete(workoutMedia).where(eq(workoutMedia.workoutId, key)).run();
    [...media.map((m) => fromWire(workoutMedia, m)), ...unsent]
      .forEach((m, position) => store.db.insert(workoutMedia).values({ ...m, workoutId: key, position } as typeof workoutMedia.$inferInsert).run());
  } else if (kind === 'routine') {
    store.db.delete(routineExercises).where(eq(routineExercises.routineId, key)).run();
    exercises.forEach(({ sets, ...e }, position) => {
      const exercise = { ...fromWire(routineExercises, e), routineId: key, position } as typeof routineExercises.$inferInsert;
      introduce(store, e);
      store.db.insert(routineExercises).values(exercise).run();
      if (sets.length) store.db.insert(routineSets).values(sets.map((s, i) => ({ ...fromWire(routineSets, s), routineExerciseId: exercise.id, position: i }) as typeof routineSets.$inferInsert)).run();
    });
  } else if (kind === 'exercise') {
    // One picture at most, so one that is still to be sent replaces what the server has.
    if (store.db.select().from(exerciseMedia).where(and(eq(exerciseMedia.exerciseId, key), isNull(exerciseMedia.storagePath))).get()) return;
    store.db.delete(exerciseMedia).where(eq(exerciseMedia.exerciseId, key)).run();
    media.forEach((m, position) => store.db.insert(exerciseMedia).values({ ...fromWire(exerciseMedia, m), exerciseId: key, position } as typeof exerciseMedia.$inferInsert).run());
  }
}

function remove(store: Store, kind: string, key: string): void {
  const place = PLACES[kind as Kind];
  // Workouts may still show it.
  if (kind === 'exercise') store.db.update(exerciseTable).set({ archivedAt: store.now() }).where(eq(exerciseTable.id, key)).run();
  else if (place && !place.single) store.db.delete(place.table).where(eq(place.key, key)).run();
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
