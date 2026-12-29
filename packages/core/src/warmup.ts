import type { Equipment, SetValues, Weight, WeightUnit } from './types.ts';
import { fromKg, weight } from './units.ts';

export interface WarmupStep { percent: number; reps: number }
/** The step a weight can change by, in the unit of `unit`. */
export interface Rounding { unit: WeightUnit; plates: number; dumbbells: number }

/** Ours: three lighter sets, with fewer reps the closer they come to the working weight. */
export const WARMUP_STEPS: WarmupStep[] = [{ percent: 40, reps: 10 }, { percent: 60, reps: 6 }, { percent: 80, reps: 3 }];
export const usualRounding = (unit: WeightUnit): Rounding => ({ unit, plates: unit === 'kg' ? 2.5 : 5, dumbbells: unit === 'kg' ? 2 : 5 });

/**
 * The warm-up sets before a working weight. `floorKg` is what cannot be taken off, such as an empty bar. Steps that
 * would repeat the one before, or reach the working weight, are left out.
 */
export function warmupSets(working: Weight, steps: WarmupStep[], o: { equipment: Equipment; rounding: Rounding; floorKg: number }): Pick<SetValues, 'weight' | 'reps'>[] {
  const { unit } = o.rounding;
  const by = o.equipment === 'dumbbell' || o.equipment === 'kettlebell' ? o.rounding.dumbbells : o.rounding.plates;
  const target = fromKg(working.kg, unit);
  const floor = fromKg(o.floorKg, unit);
  const out: { weight: Weight; reps: number }[] = [];
  for (const { percent, reps } of steps) {
    const wanted = (target * percent) / 100;
    // Counted up from the bar, because that is where plates are added.
    const value = floor + Math.max(0, Math.round((wanted - floor) / by)) * by;
    const w = weight(Math.round(value * 100) / 100, unit);
    if (w.kg > 0 && w.kg < working.kg && w.kg > (out.at(-1)?.weight.kg ?? 0)) out.push({ weight: w, reps });
  }
  return out;
}
