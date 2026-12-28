import { describe, expect, it } from 'vitest';
import { matchPrevious, previousSession, type PastExercise } from '../src/previous.ts';
import { set } from './fixtures.ts';

const past = (startedAt: number, routineId: string | null, reps: number): PastExercise =>
  ({ workoutId: `w${startedAt}`, startedAt, routineId, sets: [set({ weight: 80, reps })] });

describe('previous values (behaviour rules, section 3)', () => {
  const history = [past(1, 'push', 8), past(3, null, 5), past(2, 'push', 9)];

  it('takes the latest session from any workout', () => expect(previousSession(history, 'any_workout', 'push')?.startedAt).toBe(3));
  it('or only from the same routine', () => expect(previousSession(history, 'same_routine', 'push')?.startedAt).toBe(2));
  it('falls back to nothing for a routine never done', () => expect(previousSession(history, 'same_routine', 'legs')).toBeNull());
  it('uses any workout when there is no routine', () => expect(previousSession(history, 'same_routine', null)?.startedAt).toBe(3));

  it('matches rows by position within warm-ups, working sets and drop sets', () => {
    const before = [set({ type: 'warmup', reps: 10 }), set({ reps: 8 }), set({ type: 'failure', reps: 7 }), set({ type: 'drop', reps: 12 })];
    const now = [set({}), set({ type: 'warmup' }), set({}), set({})];
    expect(matchPrevious(now, before).map((s) => s?.reps ?? null)).toEqual([8, 10, 7, null]);
  });
});
