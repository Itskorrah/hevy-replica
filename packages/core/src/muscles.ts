import type { LoggedSet, Muscle } from './types.ts';
import { counts } from './volume.ts';

export const MUSCLE_GROUPS = ['back', 'chest', 'core', 'shoulders', 'arms', 'legs'] as const;
export type MuscleGroup = (typeof MUSCLE_GROUPS)[number];

/** Cardio, full body and "other" belong to none of the six. */
const GROUP: Partial<Record<Muscle, MuscleGroup>> = {
  lats: 'back', upper_back: 'back', traps: 'back', lower_back: 'back',
  chest: 'chest', abdominals: 'core', shoulders: 'shoulders', neck: 'shoulders',
  biceps: 'arms', triceps: 'arms', forearms: 'arms',
  quadriceps: 'legs', hamstrings: 'legs', calves: 'legs', glutes: 'legs', abductors: 'legs', adductors: 'legs',
};

export interface MuscleExercise {
  primaryMuscle: Muscle;
  secondaryMuscles: Muscle[];
  sets: LoggedSet[];
}

export type MuscleSets = Partial<Record<Muscle, number>>;

/** behaviour-rules.md, section 10: 1 for the primary muscle, 0.5 for each secondary one. */
export function muscleSets(exercises: MuscleExercise[], { countWarmups }: { countWarmups: boolean }): MuscleSets {
  const out: MuscleSets = {};
  for (const ex of exercises) {
    const n = ex.sets.filter((s) => counts(s, countWarmups)).length;
    if (n === 0) continue;
    out[ex.primaryMuscle] = (out[ex.primaryMuscle] ?? 0) + n;
    for (const m of ex.secondaryMuscles) out[m] = (out[m] ?? 0) + n * 0.5;
  }
  return out;
}

export function groupSets(sets: MuscleSets): Record<MuscleGroup, number> {
  const out: Record<MuscleGroup, number> = { back: 0, chest: 0, core: 0, shoulders: 0, arms: 0, legs: 0 };
  for (const [muscle, n] of Object.entries(sets) as [Muscle, number][]) {
    const group = GROUP[muscle];
    if (group) out[group] += n;
  }
  return out;
}
