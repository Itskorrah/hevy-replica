import type { Muscle } from '@log/core';

type Drawn = Exclude<Muscle, 'cardio' | 'full_body' | 'other'>;
const drawn = (m: Muscle): m is Drawn => m !== 'cardio' && m !== 'full_body' && m !== 'other';

/** How an exercise looks on the body diagram: the main muscle dark, the others light. */
export function drawnLoads(primary: Muscle | null, secondary: Muscle[]): Partial<Record<Drawn, 2 | 4>> {
  const out: Partial<Record<Drawn, 2 | 4>> = {};
  for (const m of secondary) if (drawn(m)) out[m] = 2;
  if (primary && drawn(primary)) out[primary] = 4;
  return out;
}
