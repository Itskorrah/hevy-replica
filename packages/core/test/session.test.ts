import { describe, expect, it } from 'vitest';
import { apply, elapsedMs, sessionTotals, startSession, toWorkout, type Command } from '../src/session.ts';
import type { ExerciseSnapshot, Session } from '../src/types.ts';
import { kg } from './fixtures.ts';

const T0 = 1_000_000;
const bench: ExerciseSnapshot = { exerciseId: 'bench', name: 'Bench', type: 'weight_reps', equipment: 'barbell', primaryMuscle: 'chest', secondaryMuscles: [], bodyweightFactor: 0, loadEntry: 'total' };
const empty = () => startSession({ id: 'w', title: 'Push', at: T0, timeZone: 'Europe/Amsterdam' });
const add = (id: string, more: object = {}): Command => ({
  type: 'add_exercise', at: T0, id, exercise: { ...bench, exerciseId: id }, restSeconds: 90, supersetGroup: null,
  sets: [1, 2, 3].map((n) => ({ id: `${id}${n}`, type: 'normal', weight: kg(80), reps: 8 })), ...more,
});
const run = (s: Session, ...commands: Command[]) => commands.reduce(apply, s);
const tick = (setId: string, at = T0 + 1000): Command => ({ type: 'complete_set', at, setId });
const find = (s: Session, id: string) => s.exercises.flatMap((e) => e.sets).find((x) => x.id === id);

describe('session commands', () => {
  it('starts empty and running', () => {
    expect(empty()).toMatchObject({ exercises: [], startedAt: T0, pausedAt: null, pausedMs: 0, rest: null });
  });
  it('adds an exercise with its sets, open', () => {
    const s = run(empty(), add('a'));
    expect(s.exercises[0]!.sets.map((x) => [x.id, x.done, x.reps])).toEqual([['a1', false, 8], ['a2', false, 8], ['a3', false, 8]]);
  });
  it('ignores an exercise or set that is already there, so a repeated command changes nothing', () => {
    const s = run(empty(), add('a'));
    expect(apply(s, add('a'))).toBe(s);
    const more = apply(s, { type: 'add_set', at: T0, exerciseId: 'a', setId: 'a4' });
    expect(apply(more, { type: 'add_set', at: T0, exerciseId: 'a', setId: 'a4' })).toBe(more);
  });
  it('copies the last set into a new one, but not its warm-up mark or its tick', () => {
    const s = run(empty(), add('a', { sets: [{ id: 'a1', type: 'warmup', weight: kg(40), reps: 10 }] }), tick('a1'), { type: 'add_set', at: T0, exerciseId: 'a', setId: 'a2' });
    expect(find(s, 'a2')).toMatchObject({ type: 'normal', weight: kg(40), reps: 10, done: false, completedAt: null, rpe: null });
  });
  it('gives an empty set where there is nothing to copy', () => {
    const s = run(empty(), add('a', { sets: [] }), { type: 'add_set', at: T0, exerciseId: 'a', setId: 'a1' });
    expect(find(s, 'a1')).toMatchObject({ weight: null, reps: null, type: 'normal' });
  });
  it('edits one value and lets later sets follow, unless switched off', () => {
    const s = run(empty(), add('a'));
    const edit = (follow: boolean): Command => ({ type: 'edit_set', at: T0, setId: 'a2', values: { weight: kg(85) }, follow });
    expect(apply(s, edit(true)).exercises[0]!.sets.map((x) => x.weight?.kg)).toEqual([80, 85, 85]);
    expect(apply(s, edit(false)).exercises[0]!.sets.map((x) => x.weight?.kg)).toEqual([80, 85, 80]);
  });
  it('never lets RPE follow', () => {
    const s = run(empty(), add('a'), { type: 'edit_set', at: T0, setId: 'a1', values: { rpe: 8 }, follow: true });
    expect(s.exercises[0]!.sets.map((x) => x.rpe)).toEqual([8, null, null]);
  });
  it('keeps the objects of exercises that did not change', () => {
    const s = run(empty(), add('a'), add('b'));
    expect(apply(s, tick('a1')).exercises[1]).toBe(s.exercises[1]);
  });
});

describe('ticking and rest', () => {
  it('marks the set and starts the rest of that exercise', () => {
    const s = run(empty(), add('a'), tick('a1', T0 + 5000));
    expect(find(s, 'a1')).toMatchObject({ done: true, completedAt: T0 + 5000 });
    expect(s.rest).toEqual({ setId: 'a1', startedAt: T0 + 5000, endsAt: T0 + 95_000 });
  });
  it('changes nothing when the same tick arrives twice', () => {
    const s = run(empty(), add('a'), tick('a1'));
    expect(apply(s, tick('a1', T0 + 9000))).toBe(s);
  });
  it('starts no rest when the exercise has none', () => {
    expect(run(empty(), add('a', { restSeconds: null }), tick('a1')).rest).toBeNull();
  });
  it('starts no rest when the next set is a drop set', () => {
    const s = run(empty(), add('a'), { type: 'set_type', at: T0, setId: 'a2', to: 'drop' });
    expect(run(s, tick('a1')).rest).toBeNull();
    expect(run(s, tick('a2')).rest).not.toBeNull();
  });
  it('unticks a set and stops only its own rest', () => {
    const s = run(empty(), add('a'), tick('a1'), tick('a2', T0 + 2000));
    expect(apply(s, { type: 'uncomplete_set', at: T0, setId: 'a1' }).rest?.setId).toBe('a2');
    const undone = apply(s, { type: 'uncomplete_set', at: T0, setId: 'a2' });
    expect(undone.rest).toBeNull();
    expect(find(undone, 'a2')).toMatchObject({ done: false, completedAt: null });
  });
  it('moves the end of the rest, and ends it when nothing is left', () => {
    const s = run(empty(), add('a'), tick('a1', T0));
    expect(apply(s, { type: 'adjust_rest', at: T0 + 10_000, seconds: 15 }).rest?.endsAt).toBe(T0 + 105_000);
    expect(apply(s, { type: 'adjust_rest', at: T0 + 80_000, seconds: -15 }).rest).toBeNull();
    expect(apply(s, { type: 'skip_rest', at: T0 }).rest).toBeNull();
  });
  it('does not adjust a rest that is already over', () => {
    const s = run(empty(), add('a'), tick('a1', T0));
    expect(apply(s, { type: 'adjust_rest', at: T0 + 100_000, seconds: 15 }).rest).toBeNull();
  });
});

describe('changing the workout', () => {
  it('deletes a set with its rest', () => {
    const s = run(empty(), add('a'), tick('a1'), { type: 'delete_set', at: T0, setId: 'a1' });
    expect(s.exercises[0]!.sets.map((x) => x.id)).toEqual(['a2', 'a3']);
    expect(s.rest).toBeNull();
  });
  it('removes and moves exercises', () => {
    const s = run(empty(), add('a'), add('b'), add('c'));
    const ids = (x: Session) => x.exercises.map((e) => e.id).join('');
    expect(ids(apply(s, { type: 'move_exercise', at: T0, id: 'c', to: 0 }))).toBe('cab');
    expect(ids(apply(s, { type: 'move_exercise', at: T0, id: 'a', to: 9 }))).toBe('bca');
    expect(ids(apply(s, { type: 'remove_exercise', at: T0, id: 'b' }))).toBe('ac');
  });
  it('drops the rest of a removed exercise', () => {
    expect(run(empty(), add('a'), tick('a1'), { type: 'remove_exercise', at: T0, id: 'a' }).rest).toBeNull();
  });
  it('changes title, notes and rest length', () => {
    const s = run(empty(), add('a'), { type: 'edit_workout', at: T0, values: { title: 'Legs', note: 'Good' } }, { type: 'edit_exercise', at: T0, id: 'a', values: { note: 'Slow', restSeconds: 60 } });
    expect(s).toMatchObject({ title: 'Legs', note: 'Good' });
    expect(s.exercises[0]).toMatchObject({ note: 'Slow', restSeconds: 60 });
  });
  it('ignores commands for things that are gone', () => {
    const s = run(empty(), add('a'));
    expect(apply(s, tick('zz'))).toBe(s);
    expect(apply(s, { type: 'delete_set', at: T0, setId: 'zz' })).toBe(s);
    expect(apply(s, { type: 'move_exercise', at: T0, id: 'zz', to: 0 })).toBe(s);
  });
  it('remembers when it last changed', () => {
    expect(run(empty(), add('a'), tick('a1', T0 + 7)).updatedAt).toBe(T0 + 7);
  });
});

describe('time', () => {
  it('does not count pauses', () => {
    const paused = apply(empty(), { type: 'pause', at: T0 + 60_000 });
    expect(elapsedMs(paused, T0 + 90_000)).toBe(60_000);
    const on = apply(paused, { type: 'resume', at: T0 + 100_000 });
    expect(elapsedMs(on, T0 + 110_000)).toBe(70_000);
  });
  it('ignores a second pause and a resume without a pause', () => {
    const paused = apply(empty(), { type: 'pause', at: T0 + 1 });
    expect(apply(paused, { type: 'pause', at: T0 + 5 })).toBe(paused);
    const s = empty();
    expect(apply(s, { type: 'resume', at: T0 })).toBe(s);
  });
  it('is never negative when the clock was moved back', () => {
    expect(elapsedMs(empty(), T0 - 5000)).toBe(0);
  });
});

describe('finishing', () => {
  const end = { endedAt: T0 + 600_000, localDate: '2026-12-29', bodyWeightKg: 80 };
  it('keeps only ticked sets and exercises that have some', () => {
    const w = toWorkout(run(empty(), add('a'), add('b'), tick('a1'), tick('a3')), end);
    expect(w.exercises.map((e) => [e.id, e.sets.map((x) => x.id)])).toEqual([['a', ['a1', 'a3']]]);
    expect(w.exercises[0]!.sets[0]).not.toHaveProperty('done');
    expect(w).toMatchObject({ id: 'w', title: 'Push', durationS: 600, endedAt: T0 + 600_000, localDate: '2026-12-29', bodyWeightKg: 80 });
  });
  it('takes a corrected length', () => {
    expect(toWorkout(run(empty(), add('a'), tick('a1')), { ...end, durationS: 3000 }).durationS).toBe(3000);
  });
  it('counts what is logged for the figures on top, warm-ups left out', () => {
    const s = run(empty(), add('a'), { type: 'set_type', at: T0, setId: 'a1', to: 'warmup' }, tick('a1'), tick('a2'));
    expect(sessionTotals(s, { countWarmups: false, bodyWeightKg: null })).toEqual({ volumeKg: 640, sets: 1, open: 1 });
  });
});
