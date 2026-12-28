import type { LoggedSet, SessionSet, Weight } from '../src/types.ts';
import { weight } from '../src/units.ts';

let n = 0;
export const kg = (value: number): Weight => weight(value, 'kg');

export function set(values: Partial<Omit<LoggedSet, 'weight'>> & { weight?: number | Weight } = {}): LoggedSet {
  const { weight: w, ...rest } = values;
  n += 1;
  return {
    id: `s${n}`, type: 'normal', reps: null, durationS: null, distance: null, customMetric: null, rpe: null,
    ...rest,
    weight: typeof w === 'number' ? kg(w) : (w ?? null),
  };
}

export const open = (values: Parameters<typeof set>[0] & { done?: boolean; target?: boolean } = {}): SessionSet => {
  const { done = false, target = false, ...rest } = values;
  return { ...set(rest), done, target, completedAt: done ? 1 : null };
};
