import { toWorkout, weight } from '@log/core';
import { describe, expect, it, vi } from 'vitest';
import { seedExercises } from '../db/exercises';
import { loadSession } from '../db/session';
import { getWorkout } from '../db/workouts';
import { sessionStore } from '../lib/session';
import { benchExercise } from './fixtures';
import { testStore } from './helpers';

const { id: exerciseId, slug: _s, aliases: _a, barKind: _b, metric: _m, archivedAt: _r, ...rest } = benchExercise;
const begin = () => {
  const store = testStore();
  seedExercises(store, [benchExercise], 1);
  const live = sessionStore(() => store);
  live.begin({ title: '', timeZone: 'Europe/Vilnius' });
  live.send({ type: 'add_exercise', id: 'e', exercise: { ...rest, exerciseId }, restSeconds: 90, supersetGroup: null, sets: [{ id: 'a', weight: weight(80, 'kg'), reps: 8 }, { id: 'b', weight: weight(80, 'kg'), reps: 8 }] });
  return { store, live };
};

describe('the workout in progress', () => {
  it('is on disk before the screen hears about it', () => {
    const { store, live } = begin();
    let seen: unknown;
    live.subscribe(() => { seen = loadSession(store); });
    live.send({ type: 'complete_set', setId: 'a' });
    expect(seen).toEqual(live.get().session);
    expect(live.get().session?.exercises[0]?.sets[0]?.done).toBe(true);
  });
  it('comes back after the app was killed', () => {
    const { store, live } = begin();
    live.send({ type: 'complete_set', setId: 'a' });
    expect(sessionStore(() => store).get().session).toEqual(live.get().session);
  });
  it('is never replaced by starting another', () => {
    const { live } = begin();
    const running = live.get().session;
    expect(live.begin({ title: '', timeZone: 'UTC' })).toBe(false);
    expect(live.get().session).toBe(running);
  });
  it('keeps the set open and says so when the phone is full', () => {
    const { store, live } = begin();
    const before = live.get().session;
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
    store.raw.exec("create trigger full before update on session begin select raise(abort, 'disk full'); end");
    expect(live.send({ type: 'complete_set', setId: 'a' })).toBe(false);
    expect(live.get()).toEqual({ session: before, failed: true });
    store.raw.exec('drop trigger full');
    expect(live.send({ type: 'complete_set', setId: 'a' })).toBe(true);
    expect(live.get().failed).toBe(false);
    quiet.mockRestore();
  });
  it('becomes a saved workout in one step, or stays', () => {
    const { store, live } = begin();
    live.send({ type: 'complete_set', setId: 'a' });
    live.send({ type: 'finish' });
    const session = live.get().session!;
    const done = toWorkout(session, { now: store.now(), title: 'Chest', localDate: '2026-12-29', bodyWeightKg: null, visibility: 'private' });
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
    store.raw.exec("create trigger full before delete on session begin select raise(abort, 'disk full'); end");
    expect(live.complete(done)).toBe(false);
    expect(getWorkout(store, done.id)).toBeNull();
    expect(live.get().session).toEqual(session);
    store.raw.exec('drop trigger full');
    expect(live.complete(done)).toBe(true);
    expect(getWorkout(store, done.id)?.exercises[0]?.sets.map((s) => s.id)).toEqual(['a']);
    expect(loadSession(store)).toBeNull();
    quiet.mockRestore();
  });
});
