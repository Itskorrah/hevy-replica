export type KeypadField = 'weight' | 'reps' | 'time' | 'distance' | 'count';

export interface Entry {
  /** What is shown, always with a point. For time: only digits, filled from the right. */
  text: string;
  /** True until the first key: that key replaces a carried value instead of adding to it. */
  fresh: boolean;
}

export type Key =
  | { type: 'digit'; digit: number }
  | { type: 'decimal' }
  | { type: 'backspace' }
  | { type: 'step'; by: number }
  | { type: 'set'; text: string };

const LIMITS: Record<KeypadField, { whole: number; decimals: number }> = {
  weight: { whole: 4, decimals: 3 },
  reps: { whole: 4, decimals: 0 },
  time: { whole: 6, decimals: 0 },
  distance: { whole: 5, decimals: 3 },
  count: { whole: 6, decimals: 0 },
};

/** Removes the dust of binary fractions: 82.5 + 1.25 stays 83.75. */
const tidy = (n: number) => String(Math.round(n * 1000) / 1000);

export function pressKey(field: KeypadField, entry: Entry, key: Key): Entry {
  const { whole, decimals } = LIMITS[field];
  const base = entry.fresh ? '' : entry.text;
  switch (key.type) {
    case 'digit': {
      const next = base === '0' ? String(key.digit) : base + key.digit;
      if (field === 'time') return { text: next.replace(/^0+/, '').slice(0, whole), fresh: false };
      const [w = '', d] = next.split('.');
      if (w.length > whole || (d?.length ?? 0) > decimals) return { ...entry, fresh: false };
      return { text: next, fresh: false };
    }
    case 'decimal':
      if (decimals === 0 || base.includes('.')) return { text: base || entry.text, fresh: entry.fresh && decimals === 0 };
      return { text: `${base || '0'}.`, fresh: false };
    case 'backspace':
      return { text: entry.fresh ? '' : entry.text.slice(0, -1), fresh: false };
    case 'step': {
      if (field === 'time') return { text: secondsToDigits(Math.max(0, digitsToSeconds(entry.text) + key.by)), fresh: true };
      const now = Number.parseFloat(entry.text) || 0;
      return { text: tidy(Math.max(0, now + key.by)), fresh: true };
    }
    case 'set':
      return { text: key.text, fresh: true };
  }
}

/** "130" typed on the time pad means 1:30. */
export function digitsToSeconds(digits: string): number {
  const p = digits.padStart(6, '0');
  return Number(p.slice(0, 2)) * 3600 + Number(p.slice(2, 4)) * 60 + Number(p.slice(4, 6));
}
export function secondsToDigits(total: number): string {
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  return `${h}${String(m).padStart(2, '0')}${String(total % 60).padStart(2, '0')}`.replace(/^0+/, '');
}
export function showTime(digits: string): string {
  const p = digits.padStart(3, '0');
  const s = p.slice(-2);
  const m = p.slice(-4, -2);
  const h = p.slice(0, -4);
  return h ? `${h}:${m.padStart(2, '0')}:${s}` : `${Number(m)}:${s}`;
}

export const RPE_VALUES = [6, 7, 7.5, 8, 8.5, 9, 9.5, 10] as const;
export type Rpe = (typeof RPE_VALUES)[number];

/** Step keys for a field. Weight follows the smallest change the equipment allows. */
export function stepFor(field: KeypadField, unit: 'kg' | 'lb' | 'km' | 'mi' | 'm' | 'yd', smallest?: number): number {
  if (field === 'weight') return smallest ?? (unit === 'lb' ? 5 : 2.5);
  if (field === 'time') return 5;
  if (field === 'distance') return unit === 'm' || unit === 'yd' ? 5 : 0.1;
  if (field === 'count') return 10;
  return 1;
}
