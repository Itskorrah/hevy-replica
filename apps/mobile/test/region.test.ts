import { describe, expect, it } from 'vitest';
import { regionDefaults } from '../lib/region';

describe('first units from the region', () => {
  it('uses pounds, miles and inches in the United States', () => {
    expect(regionDefaults({ measurementSystem: 'us', firstWeekday: 1 })).toEqual({ weightUnit: 'lb', distanceUnit: 'mi', bodyUnit: 'in', firstWeekday: 0 });
  });
  it('lifts in kilograms and runs in miles in the United Kingdom', () => {
    expect(regionDefaults({ measurementSystem: 'uk', firstWeekday: 2 })).toEqual({ weightUnit: 'kg', distanceUnit: 'mi', bodyUnit: 'cm', firstWeekday: 1 });
  });
  it('is metric with weeks from Monday when the phone does not say', () => {
    expect(regionDefaults({ measurementSystem: null, firstWeekday: null })).toEqual({ weightUnit: 'kg', distanceUnit: 'km', bodyUnit: 'cm', firstWeekday: 1 });
  });
});
