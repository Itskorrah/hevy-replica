import { describe, expect, it } from 'vitest';
import { niceScale, radarPoints, short } from '../src/logic/scale.ts';

describe('axis', () => {
  it('encloses the data with round, even steps', () => {
    for (const data of [[12.4, 13.8, 15.2], [82.5, 100], [0.4, 0.9], [11234, 15900], [-3, 4]]) {
      const { min, max, ticks } = niceScale(data, false);
      expect(min).toBeLessThanOrEqual(Math.min(...data));
      expect(max).toBeGreaterThanOrEqual(Math.max(...data));
      expect(ticks[0]).toBeCloseTo(min);
      expect(ticks.at(-1)).toBeCloseTo(max);
      expect(ticks.length).toBeLessThanOrEqual(6);
      const gaps = ticks.slice(1).map((t, i) => t - (ticks[i] ?? 0));
      for (const g of gaps) expect(g).toBeCloseTo(gaps[0] ?? 0);
    }
  });
  it('starts bars at zero', () => expect(niceScale([40, 60], true).min).toBe(0));
  it('copes with nothing, one value and all zeros', () => {
    expect(niceScale([], false)).toEqual({ min: 0, max: 1, ticks: [0, 1] });
    expect(niceScale([Number.NaN], false).max).toBe(1);
    const one = niceScale([80], false);
    expect(one.min).toBeLessThan(80);
    expect(one.max).toBeGreaterThan(80);
    expect(niceScale([0, 0], true).max).toBeGreaterThan(0);
  });
  it('shortens large numbers', () => expect([950.456, 9850, 12400, 2_340_000].map(short)).toEqual(['950.46', '9850', '12.4K', '2.3M']));
});

describe('radar', () => {
  it('points the first axis up and clamps to the ring', () => {
    const [a, b] = radarPoints([1, 2, 0], 50, 50, 40);
    expect(a?.[0]).toBeCloseTo(50);
    expect(a?.[1]).toBeCloseTo(10);
    expect(Math.hypot((b?.[0] ?? 0) - 50, (b?.[1] ?? 0) - 50)).toBeCloseTo(40);
  });
});
