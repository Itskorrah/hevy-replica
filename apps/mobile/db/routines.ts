import { reorder, type Folder, type Routine, type RoutineExercise, type RoutineSet } from '@log/core';
import { asc, desc, eq, inArray, isNotNull, sql } from 'drizzle-orm';
import { atomically, type Store } from './client';
import { enqueue } from './outbox';
import { routineExercises, routineFolders, routines, routineSets, workouts } from './schema';
import { fromValues, toValues } from './workouts';

function assemble(store: Store, heads: (typeof routines.$inferSelect)[]): Routine[] {
  if (!heads.length) return [];
  const exerciseRows = store.db.select().from(routineExercises).where(inArray(routineExercises.routineId, heads.map((r) => r.id))).orderBy(asc(routineExercises.position)).all();
  const setRows = store.db.select().from(routineSets).where(inArray(routineSets.routineExerciseId, exerciseRows.map((e) => e.id))).orderBy(asc(routineSets.position)).all();
  const setsOf = Map.groupBy(setRows, (s) => s.routineExerciseId);
  const exercisesOf = Map.groupBy(exerciseRows, (e) => e.routineId);
  return heads.map((r) => ({
    id: r.id, folderId: r.folderId, title: r.title, notes: r.notes ?? '', position: r.position, visibility: r.visibility,
    exercises: (exercisesOf.get(r.id) ?? []).map((e): RoutineExercise => ({
      id: e.id, exerciseId: e.exerciseId, supersetGroup: e.supersetGroup, restSeconds: e.restSeconds, note: e.notes ?? '',
      sets: (setsOf.get(e.id) ?? []).map((s): RoutineSet => ({ id: s.id, type: s.setType, ...toValues(s), range: s.repMin === null || s.repMax === null ? null : { min: s.repMin, max: s.repMax } })),
    })),
  }));
}

/** In the order the person gave them. The id decides when two phones gave the same place. */
export const allRoutines = (store: Store): Routine[] => assemble(store, store.db.select().from(routines).orderBy(asc(routines.position), asc(routines.id)).all());
export const getRoutine = (store: Store, id: string): Routine | null => assemble(store, store.db.select().from(routines).where(eq(routines.id, id)).all())[0] ?? null;
export const allFolders = (store: Store): Folder[] =>
  store.db.select({ id: routineFolders.id, title: routineFolders.title, position: routineFolders.position, collapsed: routineFolders.collapsed }).from(routineFolders).orderBy(asc(routineFolders.position), asc(routineFolders.id)).all();

/** Where the next one in a folder goes: to the end. */
export const lastPlace = (store: Store, folderId: string | null): number => Math.max(-1, ...allRoutines(store).filter((r) => r.folderId === folderId).map((r) => r.position)) + 1;

/** Replaces the whole routine and queues it, all or nothing. */
export function saveRoutine(store: Store, r: Routine): void {
  const head = { folderId: r.folderId, title: r.title, notes: r.notes || null, position: r.position, visibility: r.visibility, editedAt: store.now() };
  atomically(store, () => {
    store.db.insert(routines).values({ id: r.id, ...head }).onConflictDoUpdate({ target: routines.id, set: head }).run();
    store.db.delete(routineExercises).where(eq(routineExercises.routineId, r.id)).run();
    r.exercises.forEach((e, position) => {
      store.db.insert(routineExercises).values({ id: e.id, routineId: r.id, exerciseId: e.exerciseId, position, supersetGroup: e.supersetGroup, restSeconds: e.restSeconds, notes: e.note || null }).run();
      if (e.sets.length) store.db.insert(routineSets).values(e.sets.map((s, i) => ({ id: s.id, routineExerciseId: e.id, position: i, setType: s.type, ...fromValues(s), repMin: s.range?.min ?? null, repMax: s.range?.max ?? null }))).run();
    });
    enqueue(store, 'routine', r.id, 'upsert');
  });
}

export function deleteRoutine(store: Store, id: string): void {
  atomically(store, () => {
    enqueue(store, 'routine', id, 'delete');
    store.db.delete(routines).where(eq(routines.id, id)).run();
  });
}

/** Puts a routine at a place in a folder, or outside of all of them. */
export function moveRoutine(store: Store, id: string, folderId: string | null, to: number): void {
  const all = allRoutines(store);
  const routine = all.find((r) => r.id === id);
  if (!routine) return;
  const moved = { ...routine, folderId, position: routine.folderId === folderId ? routine.position : -1 };
  const list = all.filter((r) => r.folderId === folderId && r.id !== id);
  list.splice(to, 0, moved);
  atomically(store, () => {
    for (const { id: which, position } of reorder(list, id, to)) {
      store.db.update(routines).set({ position, editedAt: store.now(), ...(which === id && { folderId }) }).where(eq(routines.id, which)).run();
      enqueue(store, 'routine', which, 'upsert');
    }
  });
}

export function saveFolder(store: Store, { id, title }: { id: string; title: string }): void {
  const position = Math.max(-1, ...allFolders(store).map((f) => f.position)) + 1;
  const set = { title, editedAt: store.now() };
  atomically(store, () => {
    store.db.insert(routineFolders).values({ id, position, ...set }).onConflictDoUpdate({ target: routineFolders.id, set }).run();
    enqueue(store, 'folder', id, 'upsert');
  });
}

export function moveFolder(store: Store, id: string, to: number): void {
  atomically(store, () => {
    for (const { id: which, position } of reorder(allFolders(store), id, to)) {
      store.db.update(routineFolders).set({ position, editedAt: store.now() }).where(eq(routineFolders.id, which)).run();
      enqueue(store, 'folder', which, 'upsert');
    }
  });
}

/** Its routines stay, outside of any folder and after the ones already there. */
export function deleteFolder(store: Store, id: string): void {
  atomically(store, () => {
    for (const r of allRoutines(store).filter((x) => x.folderId === id)) moveRoutine(store, r.id, null, Number.MAX_SAFE_INTEGER);
    enqueue(store, 'folder', id, 'delete');
    store.db.delete(routineFolders).where(eq(routineFolders.id, id)).run();
  });
}

/** Only on this phone, and no edit. */
export const foldFolder = (store: Store, id: string, collapsed: boolean): void => void store.db.update(routineFolders).set({ collapsed }).where(eq(routineFolders.id, id)).run();

/** When each routine was last done, how often, and how long it took each time, newest first. */
export function routineUse(store: Store): Map<string, { lastAt: number; lastDate: string; durations: number[] }> {
  const rows = store.db.select({ id: workouts.routineId, at: workouts.startedAt, date: workouts.localDate, durationS: workouts.durationS }).from(workouts)
    .where(isNotNull(workouts.routineId)).orderBy(desc(workouts.startedAt)).all();
  return new Map([...Map.groupBy(rows, (r) => r.id ?? '')].map(([id, list]) => [id, { lastAt: list[0]!.at, lastDate: list[0]!.date, durations: list.map((w) => w.durationS) }]));
}

export const countRoutines = (store: Store): number => store.db.select({ n: sql<number>`count(*)` }).from(routines).get()?.n ?? 0;
