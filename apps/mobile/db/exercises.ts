import type { Exercise, Media } from '@log/core';
import { asc, eq, sql } from 'drizzle-orm';
import { atomically, type Store } from './client';
import { getMeta, setMeta } from './meta';
import { enqueue } from './outbox';
import { exerciseMedia, exercisePrefs, exercises, workoutExercises, workouts } from './schema';

type Row = typeof exercises.$inferSelect;

const toRow = (e: Exercise) => ({
  id: e.id, slug: e.slug, name: e.name, aliases: e.aliases, type: e.type, equipment: e.equipment,
  primaryMuscle: e.primaryMuscle, secondaryMuscles: e.secondaryMuscles, bodyweightFactor: e.bodyweightFactor,
  loadEntry: e.loadEntry, barKind: e.barKind, customMetricName: e.metric, archivedAt: e.archivedAt,
});

const fromRow = (r: Row): Exercise => ({
  id: r.id, slug: r.slug, name: r.name, aliases: r.aliases, type: r.type, equipment: r.equipment,
  primaryMuscle: r.primaryMuscle, secondaryMuscles: r.secondaryMuscles, bodyweightFactor: r.bodyweightFactor,
  loadEntry: r.loadEntry, barKind: r.barKind, metric: r.customMetricName as Exercise['metric'], archivedAt: r.archivedAt,
  // Without a slug and never edited it is only known from a workout: an exercise this version of the app does not have.
  ...(r.slug === null && r.editedAt > 0 && { own: true, ...(r.copiedFrom && { copiedFrom: r.copiedFrom }) }),
});

/** Writes the built-in library once per content version. Own exercises have other ids and are never touched. */
export function seedExercises(store: Store, list: Exercise[], version: number): void {
  if (Number(getMeta(store, 'content_version') ?? 0) >= version) return;
  atomically(store, () => {
    for (const e of list) {
      const row = toRow(e);
      store.db.insert(exercises).values(row).onConflictDoUpdate({ target: exercises.id, set: row }).run();
    }
    setMeta(store, 'content_version', String(version));
  });
}

export const allExercises = (store: Store): Exercise[] => store.db.select().from(exercises).all().map(fromRow);

export interface OwnExercise extends Pick<Exercise, 'id' | 'name' | 'type' | 'equipment' | 'primaryMuscle' | 'secondaryMuscles' | 'loadEntry' | 'barKind' | 'metric'> {
  media: Media | null;
  copiedFrom?: string | null;
}

/** The type of an exercise never changes once it is saved: its history would lose its meaning. */
export function saveOwnExercise(store: Store, { media, type, metric, copiedFrom = null, ...e }: OwnExercise): void {
  const row = {
    name: e.name, equipment: e.equipment, primaryMuscle: e.primaryMuscle, secondaryMuscles: e.secondaryMuscles.filter((m) => m !== e.primaryMuscle),
    loadEntry: e.loadEntry, barKind: e.barKind, editedAt: store.now(),
  };
  atomically(store, () => {
    store.db.insert(exercises).values({ id: e.id, type, customMetricName: metric, copiedFrom, ...row }).onConflictDoUpdate({ target: exercises.id, set: row }).run();
    if (store.db.select({ id: exerciseMedia.id }).from(exerciseMedia).where(eq(exerciseMedia.exerciseId, e.id)).get()?.id !== media?.id) {
      store.db.delete(exerciseMedia).where(eq(exerciseMedia.exerciseId, e.id)).run();
      if (media) store.db.insert(exerciseMedia).values({ ...media, exerciseId: e.id, position: 0 }).run();
    }
    enqueue(store, 'exercise', e.id, 'upsert');
  });
}

/**
 * Deleting one takes it out of the library and no more. Its workouts keep it, and another phone may be using it in one
 * that is not sent yet.
 */
export function archiveExercise(store: Store, id: string, archived: boolean): void {
  atomically(store, () => {
    store.db.update(exercises).set({ archivedAt: archived ? store.now() : null, editedAt: store.now() }).where(eq(exercises.id, id)).run();
    enqueue(store, 'exercise', id, 'upsert');
  });
}

/** The picture or video of each own exercise that has one. */
export const ownMedia = (store: Store): Map<string, Media> =>
  new Map(store.db.select().from(exerciseMedia).orderBy(asc(exerciseMedia.position)).all().map(({ exerciseId, id, kind, width, height }) => [exerciseId, { id, kind, width, height }]));

/** How often each exercise was done, and when last. */
export function exerciseUse(store: Store): Map<string, { times: number; lastAt: number }> {
  const rows = store.db.select({
    id: workoutExercises.exerciseId,
    times: sql<number>`count(distinct ${workoutExercises.workoutId})`,
    lastAt: sql<number>`max(${workouts.startedAt})`,
  }).from(workoutExercises).innerJoin(workouts, eq(workouts.id, workoutExercises.workoutId)).groupBy(workoutExercises.exerciseId).all();
  return new Map(rows.map(({ id, ...use }) => [id, use]));
}

export type ExercisePref = Pick<typeof exercisePrefs.$inferSelect, 'weightUnit' | 'restSeconds' | 'loadEntry'>;

export const exercisePref = (store: Store, exerciseId: string): ExercisePref =>
  store.db.select({ weightUnit: exercisePrefs.weightUnit, restSeconds: exercisePrefs.restSeconds, loadEntry: exercisePrefs.loadEntry })
    .from(exercisePrefs).where(eq(exercisePrefs.exerciseId, exerciseId)).get() ?? { weightUnit: null, restSeconds: null, loadEntry: null };

export function saveExercisePref(store: Store, exerciseId: string, patch: Partial<ExercisePref>): void {
  const row = { ...patch, editedAt: store.now() };
  atomically(store, () => {
    store.db.insert(exercisePrefs).values({ exerciseId, ...row }).onConflictDoUpdate({ target: exercisePrefs.exerciseId, set: row }).run();
    enqueue(store, 'exercise_pref', exerciseId, 'upsert');
  });
}
