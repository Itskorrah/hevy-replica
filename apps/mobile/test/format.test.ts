import { distance, weight, type SetValues } from '@log/core';
import { describe, expect, it } from 'vitest';
import { formatter } from '../lib/format';
import { suggestTitle } from '../lib/title';
import { workout } from './fixtures';

const none: SetValues = { weight: null, reps: null, durationS: null, distance: null, customMetric: null, rpe: null };
const kg = formatter({ locale: 'en-GB', decimal: '.', group: ',', clock24: true, weightUnit: 'kg', distanceUnit: 'km' });
const lt = formatter({ locale: 'lt-LT', decimal: ',', group: ' ', clock24: true, weightUnit: 'kg', distanceUnit: 'km' });
const us = formatter({ locale: 'en-US', decimal: '.', group: ',', clock24: true, weightUnit: 'lb', distanceUnit: 'mi' });

describe('sets as text', () => {
  it.each([
    ['weight_reps', { weight: weight(82.5, 'kg'), reps: 8 }, '82.5 × 8'],
    ['bodyweight_plus', { weight: weight(5, 'kg'), reps: 8 }, '+5 × 8'],
    ['bodyweight_plus', { reps: 8 }, '8'],
    ['bodyweight_minus', { weight: weight(20, 'kg'), reps: 8 }, '−20 × 8'],
    ['duration', { durationS: 90 }, '1:30'],
    ['distance_duration', { distance: distance(5, 'km'), durationS: 1500 }, '5 km · 25:00'],
    ['weight_distance', { weight: weight(40, 'kg'), distance: distance(30, 'm') }, '40 × 30 m'],
    ['weight_reps', {}, '–'],
  ] as const)('%s', (type, values, text) => expect(kg.set({ ...none, ...values }, type)).toBe(text));
  it('follow the region and the unit', () => {
    expect(lt.set({ ...none, weight: weight(82.5, 'kg'), reps: 8 }, 'weight_reps')).toBe('82,5 × 8');
    expect(us.set({ ...none, weight: weight(100, 'kg'), reps: 8 }, 'weight_reps')).toBe('220.46 × 8');
  });
  it('are spoken in words', () => expect(kg.spokenSet({ ...none, weight: weight(82.5, 'kg'), reps: 1 }, 'weight_reps')).toBe('82.5 kilograms, 1 rep'));
});

describe('typed values', () => {
  it('come back as typed', () => {
    const typed = us.parse('weight', '102.5', 'weight_reps');
    expect(us.raw({ ...none, ...typed }, 'weight', 'weight_reps')).toBe('102.5');
    expect(kg.parse('distance', '40', 'weight_distance')).toEqual({ distance: distance(40, 'm') });
    expect(kg.parse('time', '90', 'duration')).toEqual({ durationS: 90 });
  });
  it('clear the field when empty', () => expect(kg.parse('reps', '', 'weight_reps')).toEqual({ reps: null }));
});

it('writes days and lengths', () => {
  expect(kg.day('2026-12-29', '2026-12-29')).toBe('Today');
  expect(kg.day('2026-12-28', '2026-12-29')).toBe('Yesterday');
  expect(kg.day('2025-03-02', '2026-12-29')).toBe('2 Mar 2025');
  expect(kg.length(58 * 60)).toBe('58 min');
  expect(kg.length(72 * 60)).toBe('1 h 12 min');
  expect(kg.time(Date.UTC(2026, 11, 29, 16, 20), 'Europe/Vilnius')).toBe('18:20');
  expect(lt.totalKg(7420.4)).toBe('7 420 kg');
  expect(kg.record('best_pace', 300)).toBe('5:00 /km');
});

it('names a workout after what it trained', () => {
  expect(suggestTitle(workout('w').exercises, 18)).toBe('Chest');
  expect(suggestTitle([], 18)).toBe('Evening workout');
});
