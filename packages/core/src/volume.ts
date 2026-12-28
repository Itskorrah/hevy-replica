import type { ExerciseType, LoadEntry, LoggedSet } from './types.ts';

export interface VolumeExercise {
  type: ExerciseType;
  bodyweightFactor: number;
  loadEntry: LoadEntry;
}

export interface VolumeContext {
  bodyWeightKg: number | null;
}

export interface TotalsOptions extends VolumeContext {
  countWarmups: boolean;
}

/** Sets that count in totals and records. */
export const counts = (set: Pick<LoggedSet, 'type'>, countWarmups: boolean): boolean => countWarmups || set.type !== 'warmup';

/** What was lifted besides your own body. Both dumbbells when one was typed. */
function externalKg(set: LoggedSet, ex: VolumeExercise): number {
  // Assistance takes weight away. It is never something you lifted.
  if (ex.type === 'bodyweight_minus') return 0;
  const typed = set.weight?.kg ?? 0;
  return ex.loadEntry === 'per_side' ? typed * 2 : typed;
}

/** behaviour-rules.md, section 7. */
export function effectiveLoadKg(set: LoggedSet, ex: VolumeExercise, { bodyWeightKg }: VolumeContext): number {
  const body = bodyWeightKg === null ? 0 : bodyWeightKg * ex.bodyweightFactor;
  if (ex.type === 'bodyweight_minus') return body === 0 ? 0 : Math.max(0, body - (set.weight?.kg ?? 0));
  return body + externalKg(set, ex);
}

export const setVolume = (set: LoggedSet, ex: VolumeExercise, ctx: VolumeContext): number =>
  set.reps ? effectiveLoadKg(set, ex, ctx) * set.reps : 0;

export interface Totals {
  volumeKg: number;
  /** Without body weight. Others see this one, because volume divided by reps would reveal what someone weighs. */
  externalVolumeKg: number;
  sets: number;
  reps: number;
}

export function workoutTotals(exercises: (VolumeExercise & { sets: LoggedSet[] })[], options: TotalsOptions): Totals {
  const totals: Totals = { volumeKg: 0, externalVolumeKg: 0, sets: 0, reps: 0 };
  for (const ex of exercises) {
    for (const set of ex.sets) {
      if (!counts(set, options.countWarmups)) continue;
      totals.sets += 1;
      totals.reps += set.reps ?? 0;
      totals.volumeKg += setVolume(set, ex, options);
      totals.externalVolumeKg += externalKg(set, ex) * (set.reps ?? 0);
    }
  }
  return totals;
}
