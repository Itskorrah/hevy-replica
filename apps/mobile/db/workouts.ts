import type { LoadEntry, LoggedExercise, LoggedSet, Media, Workout } from '@log/core';
import { and, asc, desc, eq, gte, inArray, isNull, lt, or, sql } from 'drizzle-orm';
import { atomically, type Store } from './client';
import { enqueue } from './outbox';
import { loadSession } from './session';
import { workoutExercises, workoutMedia, workouts, workoutSets } from './schema';

type SetRow = typeof workoutSets.$inferSelect;

const toSet = (r: SetRow): LoggedSet => ({
  id: r.id,
  type: r.setType,
  weight: r.weightKg === null ? null : { kg: r.weightKg, entered: r.weightEntered ?? r.weightKg, unit: r.weightUnit ?? 'kg' },
  reps: r.reps,
  durationS: r.durationS,
  distance: r.distanceM === null ? null : { m: r.distanceM, entered: r.distanceEntered ?? r.distanceM, unit: r.distanceUnit ?? 'm' },
  customMetric: r.customMetric,
  rpe: r.rpe,
});

const fromSet = (s: LoggedSet, workoutExerciseId: string, position: number, completedAt: number | null) => ({
  id: s.id, workoutExerciseId, position, setType: s.type,
  weightKg: s.weight?.kg ?? null, weightEntered: s.weight?.entered ?? null, weightUnit: s.weight?.unit ?? null,
  reps: s.reps, durationS: s.durationS,
  distanceM: s.distance?.m ?? null, distanceEntered: s.distance?.entered ?? null, distanceUnit: s.distance?.unit ?? null,
  customMetric: s.customMetric, rpe: s.rpe, completedAt,
});

/** Reads whole workouts with four queries, however many there are. */
function assemble(store: Store, heads: (typeof workouts.$inferSelect)[]): Workout[] {
  if (!heads.length) return [];
  const exerciseRows = store.db.select().from(workoutExercises).where(inArray(workoutExercises.workoutId, heads.map((w) => w.id))).orderBy(asc(workoutExercises.position)).all();
  const setRows = exerciseRows.length
    ? store.db.select().from(workoutSets).where(inArray(workoutSets.workoutExerciseId, exerciseRows.map((e) => e.id))).orderBy(asc(workoutSets.position)).all()
    : [];
  const setsOf = Map.groupBy(setRows, (s) => s.workoutExerciseId);
  const exercisesOf = Map.groupBy(exerciseRows, (e) => e.workoutId);
  const mediaOf = Map.groupBy(
    store.db.select().from(workoutMedia).where(inArray(workoutMedia.workoutId, heads.map((w) => w.id))).orderBy(asc(workoutMedia.position)).all(),
    (m) => m.workoutId,
  );
  return heads.map((w) => ({
    id: w.id, title: w.title, description: w.description ?? '', routineId: w.routineId,
    startedAt: w.startedAt, endedAt: w.endedAt, timeZone: w.timeZone, localDate: w.localDate,
    durationS: w.durationS, bodyWeightKg: w.bodyWeightKg, visibility: w.visibility,
    media: (mediaOf.get(w.id) ?? []).map(({ id, kind, width, height }): Media => ({ id, kind, width, height })),
    exercises: (exercisesOf.get(w.id) ?? []).map((e): LoggedExercise => ({
      id: e.id, exerciseId: e.exerciseId, name: e.exerciseName, type: e.exerciseType, equipment: e.equipment,
      primaryMuscle: e.primaryMuscle, secondaryMuscles: e.secondaryMuscles, bodyweightFactor: e.bodyweightFactor,
      loadEntry: e.loadEntry, supersetGroup: e.supersetGroup, restSeconds: e.restSeconds, note: e.notes ?? '',
      sets: (setsOf.get(e.id) ?? []).map(toSet),
    })),
  }));
}

interface SaveOptions { completedAt?: Record<string, number>; /** Only for a new one: how it came to be. */ source?: 'phone' | 'manual' }

/** Replaces the whole workout and queues it, all or nothing. What the workout does not say about itself, such as when a set was ticked, stays. */
export function saveWorkout(store: Store, w: Workout, { completedAt = {}, source = 'phone' }: SaveOptions = {}): void {
  atomically(store, () => {
    const known = new Map(store.db.select({ id: workoutSets.id, at: workoutSets.completedAt }).from(workoutSets)
      .innerJoin(workoutExercises, eq(workoutExercises.id, workoutSets.workoutExerciseId)).where(eq(workoutExercises.workoutId, w.id)).all().map((r) => [r.id, r.at]));
    const uploaded = new Map(store.db.select().from(workoutMedia).where(eq(workoutMedia.workoutId, w.id)).all().map((m) => [m.id, m]));
    const head = {
      routineId: w.routineId, title: w.title, description: w.description || null,
      startedAt: w.startedAt, endedAt: w.endedAt, timeZone: w.timeZone, localDate: w.localDate,
      durationS: w.durationS, bodyWeightKg: w.bodyWeightKg, visibility: w.visibility, editedAt: store.now(),
    };
    store.db.insert(workouts).values({ id: w.id, source, ...head }).onConflictDoUpdate({ target: workouts.id, set: head }).run();
    store.db.delete(workoutExercises).where(eq(workoutExercises.workoutId, w.id)).run();
    w.exercises.forEach((e, position) => {
      store.db.insert(workoutExercises).values({
        id: e.id, workoutId: w.id, exerciseId: e.exerciseId, exerciseName: e.name, exerciseType: e.type, equipment: e.equipment,
        primaryMuscle: e.primaryMuscle, secondaryMuscles: e.secondaryMuscles, bodyweightFactor: e.bodyweightFactor,
        loadEntry: e.loadEntry, position, supersetGroup: e.supersetGroup, restSeconds: e.restSeconds, notes: e.note || null,
      }).run();
      if (e.sets.length) store.db.insert(workoutSets).values(e.sets.map((s, i) => fromSet(s, e.id, i, completedAt[s.id] ?? known.get(s.id) ?? null))).run();
    });
    store.db.delete(workoutMedia).where(eq(workoutMedia.workoutId, w.id)).run();
    w.media.forEach((m, position) => {
      const { storagePath = null, thumbnailPath = null } = uploaded.get(m.id) ?? {};
      store.db.insert(workoutMedia).values({ ...m, workoutId: w.id, position, storagePath, thumbnailPath }).run();
    });
    enqueue(store, 'workout', w.id, 'upsert');
  });
}

export function getWorkout(store: Store, id: string): Workout | null {
  return assemble(store, store.db.select().from(workouts).where(eq(workouts.id, id)).all())[0] ?? null;
}

/** Newest first, a page at a time. */
export function listWorkouts(store: Store, { limit = 20, before }: { limit?: number; before?: { startedAt: number; id: string } } = {}): Workout[] {
  const query = store.db.select().from(workouts).where(
    // The id decides between workouts that started at the same moment.
    before && or(lt(workouts.startedAt, before.startedAt), and(eq(workouts.startedAt, before.startedAt), lt(workouts.id, before.id))),
  );
  return assemble(store, query.orderBy(desc(workouts.startedAt), desc(workouts.id)).limit(limit).all());
}

export const countWorkouts = (store: Store): number => store.db.select({ n: sql<number>`count(*)` }).from(workouts).get()?.n ?? 0;

/** Day and length of each workout from a day on, oldest first. */
export const trainedSince = (store: Store, date: string): { id: string; localDate: string; durationS: number }[] =>
  store.db.select({ id: workouts.id, localDate: workouts.localDate, durationS: workouts.durationS }).from(workouts)
    .where(gte(workouts.localDate, date)).orderBy(asc(workouts.startedAt)).all();

/** One workout's part of one exercise. */
export interface ExerciseSession {
  workoutId: string;
  title: string;
  startedAt: number;
  achievedAt: number;
  routineId: string | null;
  localDate: string;
  bodyWeightKg: number | null;
  loadEntry: LoadEntry;
  sets: LoggedSet[];
}

/** Every session of one exercise, oldest first. Feeds previous values, records and graphs. */
export function exerciseSessions(store: Store, exerciseId: string): ExerciseSession[] {
  const rows = store.db.select({ e: workoutExercises, w: workouts }).from(workoutExercises)
    .innerJoin(workouts, eq(workouts.id, workoutExercises.workoutId))
    .where(eq(workoutExercises.exerciseId, exerciseId))
    .orderBy(asc(workouts.startedAt), asc(workoutExercises.position)).all();
  if (!rows.length) return [];
  const setsOf = Map.groupBy(
    store.db.select().from(workoutSets).where(inArray(workoutSets.workoutExerciseId, rows.map((r) => r.e.id))).orderBy(asc(workoutSets.position)).all(),
    (s) => s.workoutExerciseId,
  );
  return rows.map(({ e, w }) => ({
    workoutId: w.id, title: w.title, startedAt: w.startedAt, achievedAt: w.startedAt, routineId: w.routineId, localDate: w.localDate,
    bodyWeightKg: w.bodyWeightKg, loadEntry: e.loadEntry, sets: (setsOf.get(e.id) ?? []).map(toSet),
  }));
}

export function deleteWorkout(store: Store, id: string): void {
  atomically(store, () => {
    enqueue(store, 'workout', id, 'delete');
    store.db.delete(workouts).where(eq(workouts.id, id)).run();
  });
}

/** Every photo and video that a saved or an open workout shows. */
export function mediaInUse(store: Store): Set<string> {
  const saved = store.db.select({ id: workoutMedia.id }).from(workoutMedia).all().map((m) => m.id);
  const open = (['current', 'past'] as const).flatMap((slot) => loadSession(store, slot)?.media ?? []).map((m) => m.id);
  return new Set([...saved, ...open]);
}

/** Files still to be sent: they have no address on the server yet. */
export const unsentMedia = (store: Store): (Media & { workoutId: string })[] =>
  store.db.select().from(workoutMedia).where(isNull(workoutMedia.storagePath)).all().map(({ id, kind, width, height, workoutId }) => ({ id, kind, width, height, workoutId }));

/** The file has arrived, so the workout is sent once more, now with it. */
export function mediaSent(store: Store, id: string, workoutId: string, storagePath: string, thumbnailPath: string | null): void {
  atomically(store, () => {
    store.db.update(workoutMedia).set({ storagePath, thumbnailPath }).where(eq(workoutMedia.id, id)).run();
    enqueue(store, 'workout', workoutId, 'upsert');
  });
}

export const mediaPath = (store: Store, id: string): { storagePath: string | null; thumbnailPath: string | null } | undefined =>
  store.db.select({ storagePath: workoutMedia.storagePath, thumbnailPath: workoutMedia.thumbnailPath }).from(workoutMedia).where(eq(workoutMedia.id, id)).get();
