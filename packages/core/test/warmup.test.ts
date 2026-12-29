import { describe, expect, it } from 'vitest';
import { usualRounding, WARMUP_STEPS, warmupSets } from '../src/warmup.ts';
import { weight } from '../src/units.ts';

const bar = { equipment: 'barbell' as const, rounding: usualRounding('kg'), floorKg: 20 };
const show = (sets: ReturnType<typeof warmupSets>) => sets.map((s) => `${s.weight?.entered} x ${s.reps}`);

describe('warm-up calculator', () => {
  it('takes shares of the working weight and rounds to what can be loaded', () => {
    expect(show(warmupSets(weight(100, 'kg'), WARMUP_STEPS, bar))).toEqual(['40 x 10', '60 x 6', '80 x 3']);
    expect(show(warmupSets(weight(82.5, 'kg'), WARMUP_STEPS, bar))).toEqual(['32.5 x 10', '50 x 6', '65 x 3']);
  });
  it('rounds dumbbells on their own scale', () => {
    expect(show(warmupSets(weight(30, 'kg'), WARMUP_STEPS, { equipment: 'dumbbell', rounding: usualRounding('kg'), floorKg: 0 }))).toEqual(['12 x 10', '18 x 6', '24 x 3']);
  });
  it('never goes below the bar, repeats a weight or reaches the working weight', () => {
    expect(show(warmupSets(weight(30, 'kg'), WARMUP_STEPS, bar))).toEqual(['20 x 10', '25 x 3']);
    expect(warmupSets(weight(20, 'kg'), WARMUP_STEPS, bar)).toEqual([]);
  });
  it('works in pounds', () => {
    expect(show(warmupSets(weight(225, 'lb'), WARMUP_STEPS, { equipment: 'barbell', rounding: usualRounding('lb'), floorKg: weight(45, 'lb').kg }))).toEqual(['90 x 10', '135 x 6', '180 x 3']);
  });
});
