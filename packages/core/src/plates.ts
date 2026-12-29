import type { BarKind, Weight, WeightUnit } from './types.ts';
import { weight } from './units.ts';

/** Plates of one size. `pairs` is how many of them can go on each side. */
export interface PlateStock { weight: Weight; pairs: number }
export interface Bar { id: string; name: string | null; kind: BarKind; weight: Weight }
/** Heaviest first, as they go on the bar. */
export interface Loaded { totalKg: number; perSide: Weight[] }
export type PlateAnswer =
  | { kind: 'exact'; load: Loaded }
  /** `below` is missing only when no plate fits under the target, `above` when all plates together are too light. */
  | { kind: 'nearest'; below: Loaded; above: Loaded | null }
  | { kind: 'under_bar'; barKg: number };

const PLATES: Record<WeightUnit, number[]> = { kg: [25, 20, 15, 10, 5, 2.5, 1.25], lb: [45, 35, 25, 10, 5, 2.5] };
const BARS: Record<WeightUnit, Record<BarKind, number>> = {
  kg: { standard: 20, ez: 10, short: 10, trap: 25 },
  lb: { standard: 45, ez: 25, short: 20, trap: 55 },
};
/** What most gyms have, until the person says otherwise. */
export const usualPlates = (unit: WeightUnit): PlateStock[] => PLATES[unit].map((n, i) => ({ weight: weight(n, unit), pairs: i === 0 ? 10 : 4 }));
export const usualBars = (unit: WeightUnit): Bar[] => (Object.keys(BARS[unit]) as BarKind[]).map((kind) => ({ id: kind, name: null, kind, weight: weight(BARS[unit][kind], unit) }));

// Weights are added as whole hundredths of a gram, so that 1.25 + 1.25 is exactly 2.5 and pounds do not drift.
const units = (kg: number) => Math.round(kg * 1e5);
/** Closer than this is the same load: a pound plate converted to kilograms is never exact. */
const SAME = units(0.005);

/** Plates are numbered from heavy to light. */
const simpler = (a: number[], b: number[]): boolean => {
  const other = a.findIndex((plate, i) => plate !== b[i]);
  return a.length < b.length || (a.length === b.length && other >= 0 && a[other]! < b[other]!);
};

/**
 * Which plates make a weight. Tries every combination, because with few plates the largest that fits is not always
 * right: 40 from [25, 20, 20] needs the two twenties. Of equal loads the one with
 * the fewest plates wins, then the one with the heavier plates.
 */
export function solvePlates(targetKg: number, barKg: number, stock: PlateStock[]): PlateAnswer {
  const side = Math.round(units(targetKg - barKg) / 2);
  if (side < -SAME) return { kind: 'under_bar', barKg };
  const plates = stock.filter((p) => p.pairs > 0 && p.weight.kg > 0).sort((a, b) => b.weight.kg - a.weight.kg);
  const top = side + Math.max(0, ...plates.map((p) => units(p.weight.kg)));
  let sums = new Map<number, number[]>([[0, []]]);
  plates.forEach((p, index) => {
    const each = units(p.weight.kg);
    const next = new Map(sums);
    for (const [sum, used] of sums) {
      for (let n = 1; n <= p.pairs && sum + n * each <= top; n += 1) {
        const total = sum + n * each;
        const made = [...used, ...Array<number>(n).fill(index)];
        const known = next.get(total);
        if (!known || simpler(made, known)) next.set(total, made);
      }
    }
    sums = next;
  });
  let below = 0;
  let above = Infinity;
  let exact: number | null = null;
  for (const [sum, used] of sums) {
    if (Math.abs(sum - side) <= SAME && (exact === null || simpler(used, sums.get(exact)!))) exact = sum;
    if (sum <= side && sum > below) below = sum;
    if (sum > side && sum < above) above = sum;
  }
  const loaded = (sum: number): Loaded => ({ totalKg: Math.round((barKg + (sum * 2) / 1e5) * 1e4) / 1e4, perSide: (sums.get(sum) ?? []).map((i) => plates[i]!.weight) });
  if (exact !== null) return { kind: 'exact', load: loaded(exact) };
  return { kind: 'nearest', below: loaded(below), above: above === Infinity ? null : loaded(above) };
}
