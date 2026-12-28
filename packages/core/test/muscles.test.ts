import { describe, expect, it } from 'vitest';
import { groupSets, muscleSets } from '../src/muscles.ts';
import { set } from './fixtures.ts';

describe('muscle sets (behaviour rules, section 10)', () => {
  const bench = { primaryMuscle: 'chest' as const, secondaryMuscles: ['triceps' as const], sets: [1, 2, 3, 4].map(() => set({ weight: 60, reps: 10 })) };

  it('counts 1 for the primary muscle and 0.5 for each secondary', () => {
    expect(muscleSets([bench], { countWarmups: false })).toEqual({ chest: 4, triceps: 2 });
  });
  it('leaves warm-ups out unless the setting is on', () => {
    const withWarmup = { ...bench, sets: [...bench.sets, set({ type: 'warmup', weight: 20, reps: 10 })] };
    expect(muscleSets([withWarmup], { countWarmups: false }).chest).toBe(4);
    expect(muscleSets([withWarmup], { countWarmups: true }).chest).toBe(5);
  });
  it('groups into six for the radar', () => {
    expect(groupSets({ chest: 4, triceps: 2, biceps: 1, lats: 3, upper_back: 1, glutes: 2, cardio: 5 }))
      .toEqual({ back: 4, chest: 4, core: 0, shoulders: 0, arms: 3, legs: 2 });
  });
});
