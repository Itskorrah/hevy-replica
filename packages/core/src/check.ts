import type { ExerciseType, SetType, SetValues } from './types.ts';

/** The fields of a set that hold a number, without RPE. */
export type ValueField = 'weight' | 'reps' | 'durationS' | 'distance' | 'customMetric';
type Checked = Pick<SetValues, ValueField> & { type: SetType };

const LIMIT = { weightKg: 1000, reps: 999, durationS: 24 * 3600, distanceM: 1_000_000, customMetric: 200_000 };

/** Values nobody lifts: a slip on the keypad. They are kept and marked, never cut off silently. */
export function wrongFields(set: Checked): ValueField[] {
  const wrong: ValueField[] = [];
  if (set.weight && set.weight.kg > LIMIT.weightKg) wrong.push('weight');
  // A failed first rep is worth writing down, but only as a set to failure.
  if (set.reps !== null && (set.reps > LIMIT.reps || (set.reps === 0 && set.type !== 'failure'))) wrong.push('reps');
  if (set.durationS !== null && (set.durationS > LIMIT.durationS || set.durationS === 0)) wrong.push('durationS');
  if (set.distance && (set.distance.m > LIMIT.distanceM || set.distance.m === 0)) wrong.push('distance');
  if (set.customMetric !== null && set.customMetric > LIMIT.customMetric) wrong.push('customMetric');
  return wrong;
}

/** Fields that must hold a value, or, for cardio and steps, of which one is enough. */
const NEEDS: Record<ExerciseType, { all?: ValueField[]; any?: ValueField[] }> = {
  weight_reps: { all: ['weight', 'reps'] },
  reps_only: { all: ['reps'] },
  // Without added weight or assistance it is still a set.
  bodyweight_plus: { all: ['reps'] },
  bodyweight_minus: { all: ['reps'] },
  duration: { all: ['durationS'] },
  weight_duration: { all: ['weight', 'durationS'] },
  distance_duration: { any: ['distance', 'durationS'] },
  weight_distance: { all: ['weight', 'distance'] },
  custom_metric: { any: ['customMetric', 'durationS'] },
};

/** The first field to fill in or correct before this set can be logged, or null when it is ready. */
export function fieldToFix(set: Checked, type: ExerciseType): ValueField | null {
  const { all = [], any = [] } = NEEDS[type];
  const missing = all.find((f) => set[f] === null) ?? (any.length && any.every((f) => set[f] === null) ? any[0] : undefined);
  const wrong = wrongFields(set).find((f) => all.includes(f) || any.includes(f) || f === 'weight');
  return missing ?? wrong ?? null;
}
export const canLog = (set: Checked, type: ExerciseType): boolean => fieldToFix(set, type) === null;
