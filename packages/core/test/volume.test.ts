import { describe, expect, it } from 'vitest';
import { setVolume, workoutTotals, type VolumeExercise } from '../src/volume.ts';
import { set } from './fixtures.ts';

const ex = (type: VolumeExercise['type'], more: Partial<VolumeExercise> = {}): VolumeExercise =>
  ({ type, bodyweightFactor: 0, loadEntry: 'total', ...more });
const at100 = { bodyWeightKg: 100 };
const fullBody = { bodyweightFactor: 1 };

describe('set volume (behaviour rules, section 7)', () => {
  it('multiplies the logged weight by reps', () => expect(setVolume(set({ weight: 80, reps: 8 }), ex('weight_reps'), at100)).toBe(640));
  it('counts body weight on a pull-up', () => expect(setVolume(set({ reps: 10 }), ex('reps_only', fullBody), at100)).toBe(1000));
  it('takes assistance off body weight', () => expect(setVolume(set({ weight: 10, reps: 10 }), ex('bodyweight_minus', fullBody), at100)).toBe(900));
  it('adds added weight to body weight', () => expect(setVolume(set({ weight: 10, reps: 10 }), ex('bodyweight_plus', fullBody), at100)).toBe(1100));
  it('counts added weight only when body weight is unknown', () => expect(setVolume(set({ weight: 10, reps: 10 }), ex('bodyweight_plus', fullBody), { bodyWeightKg: null })).toBe(100));
  it('counts nothing for assistance when body weight is unknown', () => expect(setVolume(set({ weight: 10, reps: 10 }), ex('bodyweight_minus', fullBody), { bodyWeightKg: null })).toBe(0));
  it('never goes below zero when the machine helps more than you weigh', () => expect(setVolume(set({ weight: 120, reps: 5 }), ex('bodyweight_minus', fullBody), at100)).toBe(0));
  it('ignores body weight for push-ups and custom exercises', () => expect(setVolume(set({ reps: 20 }), ex('reps_only'), at100)).toBe(0));
  it('doubles one dumbbell', () => expect(setVolume(set({ weight: 22.5, reps: 10 }), ex('weight_reps', { loadEntry: 'per_side' }), at100)).toBe(450));
  it('has no volume without reps', () => {
    expect(setVolume(set({ weight: 24, durationS: 40 }), ex('weight_duration'), at100)).toBe(0);
    expect(setVolume(set({ durationS: 60 }), ex('duration'), at100)).toBe(0);
  });
});

describe('workout totals', () => {
  const bench = { ...ex('weight_reps'), sets: [set({ type: 'warmup', weight: 40, reps: 10 }), set({ weight: 80, reps: 8 }), set({ type: 'drop', weight: 60, reps: 10 })] };
  const pullUp = { ...ex('reps_only', fullBody), sets: [set({ reps: 10 })] };

  it('leaves warm-ups out unless the setting is on', () => {
    expect(workoutTotals([bench], { bodyWeightKg: null, countWarmups: false })).toEqual({ volumeKg: 1240, externalVolumeKg: 1240, sets: 2, reps: 18 });
    expect(workoutTotals([bench], { bodyWeightKg: null, countWarmups: true })).toEqual({ volumeKg: 1640, externalVolumeKg: 1640, sets: 3, reps: 28 });
  });
  it('gives others a volume without body weight', () => {
    expect(workoutTotals([pullUp], { bodyWeightKg: 100, countWarmups: false })).toEqual({ volumeKg: 1000, externalVolumeKg: 0, sets: 1, reps: 10 });
  });
});
