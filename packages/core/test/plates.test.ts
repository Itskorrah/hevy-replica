import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { solvePlates, usualBars, usualPlates, type PlateStock } from '../src/plates.ts';
import { weight } from '../src/units.ts';

const kg = (n: number, pairs = 4): PlateStock => ({ weight: weight(n, 'kg'), pairs });
const side = (a: ReturnType<typeof solvePlates>) => (a.kind === 'exact' ? a.load.perSide.map((w) => w.entered) : a.kind);

describe('plate calculator', () => {
  it('loads the usual plates, heaviest first', () => {
    expect(side(solvePlates(142.5, 20, usualPlates('kg')))).toEqual([25, 25, 10, 1.25]);
    expect(side(solvePlates(weight(225, 'lb').kg, weight(45, 'lb').kg, usualPlates('lb')))).toEqual([45, 45]);
    expect(side(solvePlates(20, 20, usualPlates('kg')))).toEqual([]);
  });
  it('finds a load the largest-first way would miss', () => {
    expect(side(solvePlates(100, 20, [kg(25), kg(20)]))).toEqual([20, 20]);
  });
  it('uses no more plates than there are', () => {
    expect(side(solvePlates(120, 20, [kg(25, 1), kg(20, 1), kg(5, 1)]))).toEqual([25, 20, 5]);
    expect(solvePlates(130, 20, [kg(25, 1)])).toMatchObject({ kind: 'nearest', below: { totalKg: 70 }, above: null });
  });
  it('names the nearest loads when the weight is not possible', () => {
    expect(solvePlates(81, 20, usualPlates('kg'))).toMatchObject({ kind: 'nearest', below: { totalKg: 80 }, above: { totalKg: 82.5 } });
    expect(solvePlates(50, 20, [])).toMatchObject({ kind: 'nearest', below: { totalKg: 20, perSide: [] }, above: null });
  });
  it('says when the bar alone is heavier', () => {
    expect(solvePlates(15, 20, usualPlates('kg'))).toEqual({ kind: 'under_bar', barKg: 20 });
  });
  it('mixes kilogram and pound plates', () => {
    expect(solvePlates(20 + 2 * (20 + weight(10, 'lb').kg), 20, [kg(20), { weight: weight(10, 'lb'), pairs: 2 }])).toMatchObject({ kind: 'exact' });
  });
  it('always answers with a load that adds up, and never misses the target by more than needed', () => {
    const stock = fc.array(fc.record({ weight: fc.constantFrom(25, 20, 15, 10, 5, 2.5, 1.25, 0.5).map((n) => weight(n, 'kg')), pairs: fc.integer({ min: 0, max: 4 }) }), { maxLength: 6 });
    fc.assert(fc.property(fc.integer({ min: 80, max: 1200 }), stock, (quarters, plates) => {
      const target = quarters / 4;
      const answer = solvePlates(target, 20, plates);
      if (answer.kind === 'under_bar') return;
      const loads = answer.kind === 'exact' ? [answer.load] : [answer.below, ...(answer.above ? [answer.above] : [])];
      for (const load of loads) expect(load.totalKg).toBeCloseTo(20 + 2 * load.perSide.reduce((n, w) => n + w.kg, 0), 3);
      if (answer.kind === 'exact') expect(answer.load.totalKg).toBeCloseTo(target, 1);
      else {
        expect(answer.below.totalKg).toBeLessThan(target);
        if (answer.above) expect(answer.above.totalKg).toBeGreaterThan(target);
      }
    }));
  });
  it('knows a bar of every kind in both units', () => {
    expect(usualBars('kg').map((b) => b.weight.entered)).toEqual([20, 10, 10, 25]);
    expect(usualBars('lb')[0]!.weight).toMatchObject({ entered: 45, unit: 'lb' });
  });
});
