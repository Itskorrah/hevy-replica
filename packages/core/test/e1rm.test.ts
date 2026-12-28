import { describe, expect, it } from 'vitest';
import { estimatedOneRepMax } from '../src/e1rm.ts';

/** behaviour-rules.md, section 8: the original's documented percentages. Ours must stay within half a point. */
const TABLE = [100, 97, 94, 92, 89, 86, 83, 81, 78, 75, 73, 71, 70, 68, 67, 65, 64, 63, 61, 60, 59, 58, 57, 56, 55, 54, 53, 52, 51, 50];

describe('estimated one-rep max', () => {
  it('gives 100 kg for 75 kg x 10', () => expect(estimatedOneRepMax(75, 10)).toBeCloseTo(100, 6));
  it('stops rising above 30 reps', () => {
    expect(estimatedOneRepMax(20, 30)).toBeCloseTo(40, 6);
    expect(estimatedOneRepMax(20, 35)).toBeCloseTo(40, 6);
  });
  it('is the weight itself for one rep', () => expect(estimatedOneRepMax(100, 1)).toBe(100));
  it('has none without a lifted rep', () => {
    expect(estimatedOneRepMax(100, 0)).toBeNull();
    expect(estimatedOneRepMax(0, 5)).toBeNull();
  });
  it('stays within half a point of the documented table at every rep count', () => {
    TABLE.forEach((percent, i) => {
      const reps = i + 1;
      const ours = 100 / (estimatedOneRepMax(1, reps) as number);
      expect(Math.abs(ours - percent), `${reps} reps`).toBeLessThanOrEqual(0.5);
    });
  });
});
