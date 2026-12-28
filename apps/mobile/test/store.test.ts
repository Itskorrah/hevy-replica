import type { Session, Workout } from '@log/core';
import { describe, expect, it } from 'vitest';
import { atomically } from '../db/client';
import { seedExercises, allExercises } from '../db/exercises';
import { clearSession, loadSession, saveSession } from '../db/session';
import { ensureSettings, updateSettings } from '../db/settings';
import { pending } from '../db/outbox';
import { deleteWorkout, exerciseSessions, getWorkout, listWorkouts, saveWorkout } from '../db/workouts';
import { testStore } from './helpers';
import { benchExercise, workout } from './fixtures';

describe('settings', () => {
  it('takes the first units from the region and keeps later choices', () => {
    const store = testStore();
    expect(ensureSettings(store, { weightUnit: 'lb', distanceUnit: 'mi', bodyUnit: 'in', firstWeekday: 0 }).weightUnit).toBe('lb');
    updateSettings(store, { weightUnit: 'kg' });
    expect(ensureSettings(store, { weightUnit: 'lb', distanceUnit: 'mi', bodyUnit: 'in', firstWeekday: 0 }).weightUnit).toBe('kg');
    expect(pending(store).map((r) => r.kind)).toEqual(['settings']);
  });
});

describe('built-in exercises', () => {
  it('are written once per content version and never touch own exercises', () => {
    const store = testStore();
    seedExercises(store, [benchExercise], 1);
    seedExercises(store, [{ ...benchExercise, name: 'Renamed' }], 1);
    expect(allExercises(store)[0]!.name).toBe(benchExercise.name);
    seedExercises(store, [{ ...benchExercise, name: 'Renamed' }], 2);
    expect(allExercises(store).map((e) => e.name)).toEqual(['Renamed']);
    expect(pending(store)).toEqual([]);
  });
});

describe('the workout in progress', () => {
  const session: Session = { id: 's', title: 'Push day', note: '', routineId: null, startedAt: 1, timeZone: 'Europe/Vilnius', pausedAt: null, pausedMs: 0, rest: null, updatedAt: 1, exercises: [] };
  it('comes back exactly as saved', () => {
    const store = testStore();
    expect(loadSession(store)).toBeNull();
    saveSession(store, session);
    saveSession(store, { ...session, title: 'Changed' });
    expect(loadSession(store)).toEqual({ ...session, title: 'Changed' });
    clearSession(store);
    expect(loadSession(store)).toBeNull();
  });
});

describe('saved workouts', () => {
  const setup = () => {
    const store = testStore();
    seedExercises(store, [benchExercise], 1);
    return store;
  };
  it('come back exactly as saved', () => {
    const store = setup();
    const w: Workout = workout('w1');
    saveWorkout(store, w, { holdMs: 0 });
    expect(getWorkout(store, 'w1')).toEqual(w);
  });
  it('are replaced whole when edited', () => {
    const store = setup();
    saveWorkout(store, workout('w1'), { holdMs: 0 });
    const edited = workout('w1', { sets: 1 });
    saveWorkout(store, edited, { holdMs: 0 });
    expect(getWorkout(store, 'w1')).toEqual(edited);
    expect(store.raw.prepare('select count(*) n from workout_sets').get()).toEqual({ n: 1 });
  });
  it('are written whole or not at all', () => {
    const store = setup();
    saveWorkout(store, workout('w1'), { holdMs: 0 });
    const broken = workout('w1');
    broken.exercises[0]!.sets[1] = { ...broken.exercises[0]!.sets[0]! };
    expect(() => saveWorkout(store, broken, { holdMs: 0 })).toThrow();
    expect(getWorkout(store, 'w1')).toEqual(workout('w1'));
  });
  it('can be saved as part of a larger change that fails as one', () => {
    const store = setup();
    expect(() => atomically(store, () => { saveWorkout(store, workout('w1')); throw new Error('later step'); })).toThrow('later step');
    expect(getWorkout(store, 'w1')).toBeNull();
    expect(pending(store)).toEqual([]);
  });
  it('are listed newest first', () => {
    const store = setup();
    saveWorkout(store, workout('w1', { startedAt: 100 }), { holdMs: 0 });
    saveWorkout(store, workout('w2', { startedAt: 200 }), { holdMs: 0 });
    expect(listWorkouts(store).map((w) => w.id)).toEqual(['w2', 'w1']);
  });
  it('give the history of one exercise', () => {
    const store = setup();
    saveWorkout(store, workout('w1', { startedAt: 100 }), { holdMs: 0 });
    saveWorkout(store, workout('w2', { startedAt: 200 }), { holdMs: 0 });
    expect(exerciseSessions(store, benchExercise.id).map((h) => [h.workoutId, h.sets.length])).toEqual([['w1', 2], ['w2', 2]]);
  });
  it('disappear whole when deleted, and the deletion is queued', () => {
    const store = setup();
    saveWorkout(store, workout('w1'), { holdMs: 0 });
    deleteWorkout(store, 'w1');
    expect(getWorkout(store, 'w1')).toBeNull();
    expect(store.raw.prepare('select count(*) n from workout_sets').get()).toEqual({ n: 0 });
    expect(pending(store).map((r) => [r.kind, r.op])).toEqual([['workout', 'delete']]);
  });
});
