import { describe, expect, it } from 'vitest';
import { canLog, fieldToFix, wrongFields } from '../src/check.ts';
import { prefill } from '../src/previous.ts';
import { distance } from '../src/units.ts';
import { kg, set } from './fixtures.ts';

describe('values that cannot be right', () => {
  it('stops at 1,000 kg and 999 reps', () => {
    expect(wrongFields(set({ weight: 1000, reps: 999 }))).toEqual([]);
    expect(wrongFields(set({ weight: 1000.5, reps: 1000 }))).toEqual(['weight', 'reps']);
  });
  it('allows zero reps only on a set to failure', () => {
    expect(wrongFields(set({ weight: 80, reps: 0 }))).toEqual(['reps']);
    expect(wrongFields(set({ weight: 80, reps: 0, type: 'failure' }))).toEqual([]);
  });
});

describe('what a set needs before it can be logged', () => {
  it('needs weight and reps, and asks for the first one missing', () => {
    expect(fieldToFix(set(), 'weight_reps')).toBe('weight');
    expect(fieldToFix(set({ weight: 80 }), 'weight_reps')).toBe('reps');
    expect(canLog(set({ weight: 0, reps: 8 }), 'weight_reps')).toBe(true);
  });
  it('needs no added weight on a pull-up', () => expect(canLog(set({ reps: 8 }), 'bodyweight_plus')).toBe(true));
  it('takes distance or time for cardio', () => {
    expect(fieldToFix(set(), 'distance_duration')).toBe('distance');
    expect(canLog(set({ durationS: 600 }), 'distance_duration')).toBe(true);
    expect(canLog(set({ distance: distance(5, 'km') }), 'distance_duration')).toBe(true);
  });
  it('sends you back to a wrong value', () => expect(fieldToFix(set({ weight: 2000, reps: 8 }), 'weight_reps')).toBe('weight'));
});

describe('starting values of an exercise', () => {
  let n = 0;
  const id = () => `n${++n}`;
  it('repeats the sets of last time with new ids and without RPE', () => {
    const last = [set({ weight: 40, reps: 10, type: 'warmup' }), set({ weight: 80, reps: 8, rpe: 9 })];
    expect(prefill(last, id)).toMatchObject([{ id: 'n1', type: 'warmup', weight: kg(40), reps: 10 }, { id: 'n2', type: 'normal', weight: kg(80), reps: 8, rpe: null }]);
  });
  it('is one empty set the first time', () => expect(prefill([], id)).toEqual([{ id: 'n3' }]));
});
