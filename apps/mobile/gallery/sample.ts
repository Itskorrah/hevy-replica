import type { SetRowData, StripSet } from '@log/design';

const w = (load: number, done = true, record = false): StripSet => ({ load, done, record });
/** A push day, half done. */
export const halfway: StripSet[][] = [
  [w(0.4), w(0.7), w(1), w(1, true, true), w(0.95)],
  [w(0.9), w(1), w(1, false)],
  [w(0.8, false), w(1, false), w(1, false)],
  [w(1, false), w(1, false), w(0.7, false), w(0.5, false)],
  [w(1, false), w(1, false), w(1, false)],
];
export const finished: StripSet[][] = halfway.map((g) => g.map((s) => ({ ...s, done: true })));

export const benchSets: SetRowData[] = [
  { id: 'b1', number: 0, type: 'warmup', state: 'done', cells: [{ key: 'weight', text: '40', spoken: '40 kilograms' }, { key: 'reps', text: '10' }], last: '40 × 10' },
  { id: 'b2', number: 1, type: 'normal', state: 'done', cells: [{ key: 'weight', text: '82.5', spoken: '82.5 kilograms' }, { key: 'reps', text: '8' }], last: '80 × 8', record: 'Heaviest' },
  { id: 'b3', number: 2, type: 'normal', state: 'now', cells: [{ key: 'weight', text: '82.5', spoken: '82.5 kilograms' }, { key: 'reps', text: '8' }], last: '80 × 8' },
  { id: 'b4', number: 3, type: 'normal', state: 'later', cells: [{ key: 'weight', text: '82.5', spoken: '82.5 kilograms' }, { key: 'reps', text: '8' }], last: '80 × 7' },
];
