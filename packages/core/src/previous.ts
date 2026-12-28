import type { LoggedSet, SetType } from './types.ts';

export type PreviousMode = 'any_workout' | 'same_routine';

/** One earlier session of one exercise. */
export interface PastExercise {
  workoutId: string;
  startedAt: number;
  routineId: string | null;
  sets: LoggedSet[];
}

/** behaviour-rules.md, section 3: the latest session, from any workout or only from the same routine. */
export function previousSession(history: PastExercise[], mode: PreviousMode, routineId: string | null): PastExercise | null {
  const usable = mode === 'same_routine' && routineId !== null ? history.filter((h) => h.routineId === routineId) : history;
  return usable.reduce<PastExercise | null>((best, h) => (h.sets.length && (!best || h.startedAt > best.startedAt) ? h : best), null);
}

/** Failure sets are working sets; warm-ups and drops are their own kind. */
export const setClass = (type: SetType): 'warmup' | 'drop' | 'working' => (type === 'warmup' || type === 'drop' ? type : 'working');

/** For each current set, the set in the same position of the same kind last time. */
export function matchPrevious<T extends { type: SetType }>(current: { type: SetType }[], previous: T[]): (T | null)[] {
  const seen = { warmup: 0, drop: 0, working: 0 };
  return current.map((set) => {
    const kind = setClass(set.type);
    const n = seen[kind]++;
    return previous.filter((p) => setClass(p.type) === kind)[n] ?? null;
  });
}

/** A new exercise starts with the sets, weights and reps of last time, or with one empty set. RPE is judged anew. */
export function prefill(previous: LoggedSet[], id: () => string): (Partial<LoggedSet> & { id: string })[] {
  return previous.length ? previous.map((p) => ({ ...p, id: id(), rpe: null })) : [{ id: id() }];
}
