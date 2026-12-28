import { describe, expect, it } from 'vitest';
import { distance, parseDecimal, shownDistance, shownWeight, weight } from '../src/units.ts';

describe('units', () => {
  it('stores kilograms and keeps what was typed', () => {
    expect(weight(100, 'lb')).toEqual({ kg: 45.3592, entered: 100, unit: 'lb' });
  });
  it('shows 100 lb as 100 lb, never 99.9', () => expect(shownWeight(weight(100, 'lb'), 'lb')).toBe(100));
  it('converts when the unit differs', () => {
    expect(shownWeight(weight(100, 'lb'), 'kg')).toBe(45.36);
    expect(shownWeight(weight(82.5, 'kg'), 'lb')).toBe(181.88);
  });
  it('keeps metres and the typed distance', () => {
    expect(distance(5, 'km')).toEqual({ m: 5000, entered: 5, unit: 'km' });
    expect(distance(1, 'mi').m).toBe(1609.34);
    expect(shownDistance(distance(3.1, 'mi'), 'mi')).toBe(3.1);
    expect(shownDistance(distance(5, 'km'), 'mi')).toBe(3.11);
  });
  it('reads a decimal comma', () => {
    expect(parseDecimal('82,5')).toBe(82.5);
    expect(parseDecimal('82.')).toBe(82);
    expect(parseDecimal('')).toBeNull();
    expect(parseDecimal('abc')).toBeNull();
  });
});
