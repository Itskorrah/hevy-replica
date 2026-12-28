import type { Distance, DistanceUnit, Weight, WeightUnit } from './types.ts';

export const KG_PER_LB = 0.45359237;
export const M_PER: Record<DistanceUnit, number> = { km: 1000, mi: 1609.344, m: 1, yd: 0.9144, ft: 0.3048 };
export const CM_PER_IN = 2.54;

const round = (n: number, decimals: number) => Math.round((n + Number.EPSILON) * 10 ** decimals) / 10 ** decimals;

/** Kept to four decimals, as the database stores it. */
export const toKg = (value: number, unit: WeightUnit): number => round(unit === 'lb' ? value * KG_PER_LB : value, 4);
export const fromKg = (kg: number, unit: WeightUnit): number => (unit === 'lb' ? kg / KG_PER_LB : kg);

export const weight = (entered: number, unit: WeightUnit): Weight => ({ kg: toKg(entered, unit), entered, unit });

/** The typed number when the unit matches, so 100 lb never turns into 99.9. */
export const shownWeight = (w: Weight, unit: WeightUnit): number => (w.unit === unit ? w.entered : round(fromKg(w.kg, unit), 2));
/** A total (volume, a record) in the person's unit. */
export const shownKg = (kg: number, unit: WeightUnit): number => round(fromKg(kg, unit), 2);

export const distance = (entered: number, unit: DistanceUnit): Distance => ({ m: round(entered * M_PER[unit], 2), entered, unit });
export const shownDistance = (d: Distance, unit: DistanceUnit): number => (d.unit === unit ? d.entered : round(d.m / M_PER[unit], 2));

/** Reads a typed number with a point or a comma. */
export function parseDecimal(text: string): number | null {
  const clean = text.trim().replace(',', '.').replace(/\.$/, '');
  if (!/^\d*\.?\d+$/.test(clean)) return null;
  return Number(clean);
}
