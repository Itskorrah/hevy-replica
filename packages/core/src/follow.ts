import { setClass } from './previous.ts';
import type { SessionSet, SetValues } from './types.ts';

export type FollowField = 'weight' | 'reps' | 'durationS' | 'distance' | 'customMetric';

const same = <F extends FollowField>(a: SetValues[F], b: SetValues[F]): boolean => {
  if (a === null || b === null) return a === b;
  if (typeof a === 'number' || typeof b === 'number') return a === b;
  return a.entered === b.entered && a.unit === b.unit;
};

/**
 * Changing a value also changes later unticked sets that still hold the same carried-over value (decision D30).
 * Sets with a routine target of their own, and ticked sets, never change.
 *
 * `sets` already hold the new value at `editedId`; `before` is what it held when the edit began.
 * Unchanged sets are returned as the same objects, so only changed rows redraw.
 */
export function followLater<F extends FollowField>(sets: SessionSet[], editedId: string, field: F, before: SetValues[F]): SessionSet[] {
  const index = sets.findIndex((s) => s.id === editedId);
  const edited = sets[index];
  if (!edited) return sets;
  const after = edited[field];
  if (after === null || same<F>(before, after)) return sets;
  return sets.map((s, i) =>
    i > index && !s.done && !s.target && setClass(s.type) === setClass(edited.type) && same<F>(s[field], before) ? { ...s, [field]: after } : s,
  );
}
