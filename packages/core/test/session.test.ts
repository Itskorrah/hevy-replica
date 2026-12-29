import { describe, expect, it } from 'vitest';
import { apply, elapsedMs, FORGOTTEN_MS, fromWorkout, isChanged, isForgotten, lastSetAt, nextSet, sessionTotals, startSession, toWorkout, type Command } from '../src/session.ts';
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
  it('lets later sets follow from the value before typing, although half the number was already stored', () => {
    const half: Command = { type: 'edit_set', at: T0, setId: 'a1', values: { weight: kg(8) }, follow: false };
    const s = run(empty(), add('a'), half, { type: 'edit_set', at: T0, setId: 'a1', values: { weight: kg(85) }, follow: true, from: { weight: kg(80) } });
    expect(s.exercises[0]!.sets.map((x) => x.weight?.kg)).toEqual([85, 85, 85]);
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
  const end = { now: T0 + 600_000, title: 'Push', localDate: '2026-12-29', bodyWeightKg: 80, visibility: 'private' as const };
  const lifted = () => run(empty(), add('a'), add('b'), tick('a1'), tick('a3'));
  it('keeps only ticked sets and exercises that have some', () => {
    const w = toWorkout(lifted(), end);
    expect(w.exercises.map((e) => [e.id, e.sets.map((x) => x.id)])).toEqual([['a', ['a1', 'a3']]]);
    expect(w.exercises[0]!.sets[0]).not.toHaveProperty('done');
    expect(w).toMatchObject({ id: 'w', title: 'Push', durationS: 600, endedAt: T0 + 600_000, localDate: '2026-12-29', bodyWeightKg: 80, visibility: 'private' });
  });
  it('stops the time at Finish, not at Save', () => {
    const s = run(lifted(), { type: 'finish', at: T0 + 300_000 });
    expect(s.rest).toBeNull();
    expect(toWorkout(s, end)).toMatchObject({ durationS: 300, endedAt: T0 + 300_000 });
  });
  it('goes back to the running workout with everything in place', () => {
    const s = run(lifted(), { type: 'finish', at: T0 + 300_000 }, { type: 'reopen', at: T0 + 310_000 });
    expect(s.finishing).toBeNull();
    expect(s.exercises[1]!.sets).toHaveLength(3);
    expect(toWorkout(s, end).durationS).toBe(600);
  });
  it('takes a length and a start typed by hand', () => {
    const s = run(lifted(), { type: 'finish', at: T0 + 300_000 }, { type: 'edit_length', at: T0, durationS: 3000 }, { type: 'edit_workout', at: T0, values: { startedAt: T0 - 500_000 } });
    expect(toWorkout(s, end)).toMatchObject({ startedAt: T0 - 500_000, durationS: 3000, endedAt: T0 + 2_500_000 });
  });
  it('keeps the measured length when only the start moves', () => {
    const s = run(lifted(), { type: 'finish', at: T0 + 300_000 }, { type: 'edit_workout', at: T0, values: { startedAt: T0 - 500_000 } });
    expect(toWorkout(s, end)).toMatchObject({ durationS: 300, endedAt: T0 - 200_000 });
  });
  it('logs every open set that has its values, without a rest', () => {
    const s = run(empty(), add('a', { sets: [{ id: 'a1', weight: kg(80), reps: 8 }, { id: 'a2' }] }), { type: 'complete_open', at: T0 + 9 });
    expect(s.exercises[0]!.sets.map((x) => x.done)).toEqual([true, false]);
    expect(s.rest).toBeNull();
    expect(apply(s, { type: 'complete_open', at: T0 + 10 })).toBe(s);
  });
  it('counts what is logged for the figures on top, warm-ups left out', () => {
    const s = run(empty(), add('a'), { type: 'set_type', at: T0, setId: 'a1', to: 'warmup' }, tick('a1'), tick('a2'));
    expect(sessionTotals(s, { countWarmups: false, bodyWeightKg: null })).toEqual({ volumeKg: 640, sets: 1, open: 1 });
  });
});

describe('what counts as logged', () => {
  const save = (s: Session, now = T0 + 60_000) => toWorkout(s, { now, title: 'Push', localDate: '2026-12-29', bodyWeightKg: null, visibility: 'private' });
  it('leaves out a ticked set that was emptied or mistyped afterwards, and counts it as open', () => {
    const s = run(empty(), add('a'), tick('a1'), tick('a2'), tick('a3'),
      { type: 'edit_set', at: T0, setId: 'a1', values: { reps: null }, follow: false }, { type: 'edit_set', at: T0, setId: 'a2', values: { weight: kg(8000) }, follow: false });
    expect(save(s).exercises[0]!.sets.map((x) => x.id)).toEqual(['a3']);
    expect(sessionTotals(s, { countWarmups: false, bodyWeightKg: null })).toMatchObject({ sets: 1, open: 2 });
  });
  it('keeps zero reps only on a set to failure', () => {
    const zero = run(empty(), add('a'), { type: 'set_type', at: T0, setId: 'a1', to: 'failure' }, { type: 'edit_set', at: T0, setId: 'a1', values: { reps: 0 }, follow: false }, tick('a1'));
    expect(save(zero).exercises[0]!.sets).toHaveLength(1);
    expect(save(run(zero, { type: 'set_type', at: T0, setId: 'a1', to: 'normal' })).exercises).toEqual([]);
  });
  it('never makes a workout longer than a day, for someone who forgot to finish', () => {
    const s = run(empty(), add('a'), tick('a1'), { type: 'finish', at: T0 + 60 * 3_600_000 });
    expect(save(s).durationS).toBe(24 * 3600);
  });
});

describe('replacing, undo and supersets', () => {
  const ids = (s: Session) => s.exercises.map((e) => e.id).join('');
  const groups = (s: Session) => s.exercises.map((e) => e.supersetGroup);
  const by: Command = { type: 'replace_exercise', at: T0, id: 'b', by: { id: 'x', exercise: { ...bench, exerciseId: 'dip' }, restSeconds: 60, sets: [{ id: 'x1' }] } };

  it('puts another exercise in the same place and in the same superset', () => {
    const s = run(empty(), add('a'), add('b'), add('c'), { type: 'superset', at: T0, ids: ['a', 'b'] }, tick('b1'));
    const next = apply(s, by);
    expect(ids(next)).toBe('axc');
    expect(next.exercises[1]).toMatchObject({ exerciseId: 'dip', supersetGroup: s.exercises[1]!.supersetGroup, restSeconds: 60 });
    expect(next.rest).toBeNull();
    expect(apply(next, by)).toBe(next);
  });
  it('brings a removed exercise and set back where they were, ticks included, and only once', () => {
    const s = run(empty(), add('a'), add('b'), tick('a2'));
    const restoreA: Command = { type: 'restore_exercise', at: T0, to: 0, exercise: s.exercises[0]! };
    const back = run(s, { type: 'remove_exercise', at: T0, id: 'a' }, restoreA);
    expect(back.exercises).toEqual(s.exercises);
    expect(apply(back, restoreA)).toBe(back);
    const restoreSet: Command = { type: 'restore_set', at: T0, exerciseId: 'a', to: 1, set: find(s, 'a2')! };
    const again = run(s, { type: 'delete_set', at: T0, setId: 'a2' }, restoreSet);
    expect(again.exercises).toEqual(s.exercises);
    expect(apply(again, restoreSet)).toBe(again);
  });
  it('makes, changes and ends a superset', () => {
    const s = run(empty(), add('a'), add('b'), add('c'), { type: 'superset', at: T0, ids: ['a', 'b'] });
    expect(groups(s)).toEqual([1, 1, null]);
    const other = apply(s, { type: 'superset', at: T0, ids: ['b', 'c'] });
    expect(groups(other)[0]).toBeNull();
    expect(groups(other)[1]).toBe(groups(other)[2]);
    expect(groups(apply(other, { type: 'superset', at: T0, ids: ['b'] }))).toEqual([null, null, null]);
  });
  it('saves no superset of one', () => {
    const s = run(empty(), add('a'), add('b'), { type: 'superset', at: T0, ids: ['a', 'b'] }, tick('a1'));
    expect(toWorkout(s, { now: T0, title: 'x', localDate: '2026-01-01', bodyWeightKg: null, visibility: 'private' }).exercises[0]!.supersetGroup).toBeNull();
  });
  it('goes on with the partner, then back to the first, then further down', () => {
    let s = run(empty(), add('a'), add('b'), add('c'), { type: 'superset', at: T0, ids: ['a', 'b'] });
    const seen: string[] = [];
    for (let set: string | null = 'a1'; set; set = nextSet(s, set, true)) { seen.push(set); s = apply(s, tick(set)); }
    expect(seen).toEqual(['a1', 'b1', 'a2', 'b2', 'a3', 'b3', 'c1', 'c2', 'c3']);
    expect(nextSet(run(empty(), add('a'), add('b'), { type: 'superset', at: T0, ids: ['a', 'b'] }, tick('a1')), 'a1', false)).toBe('a2');
  });
  it('puts warm-ups on top and replaces only the ones not done', () => {
    const warm = (id: string): Command => ({ type: 'warm_up', at: T0, exerciseId: 'a', sets: [{ id, weight: kg(40), reps: 10 }] });
    const s = run(empty(), add('a'), warm('w1'), warm('w2'));
    expect(s.exercises[0]!.sets.map((x) => `${x.id}:${x.type}`)).toEqual(['w2:warmup', 'a1:normal', 'a2:normal', 'a3:normal']);
    expect(run(s, tick('w2'), warm('w3')).exercises[0]!.sets.map((x) => x.id)).toEqual(['w3', 'w2', 'a1', 'a2', 'a3']);
  });
});

describe('stopwatch, clock and silence', () => {
  const start = (setId: string, at = T0): Command => ({ type: 'start_watch', at, setId });
  it('fills in the time when it stops, also by logging the set or finishing', () => {
    const s = run(empty(), add('a'), start('a1'));
    expect(find(apply(s, { type: 'stop_watch', at: T0 + 42_900 }), 'a1')).toMatchObject({ durationS: 42, done: false });
    expect(find(apply(s, tick('a1', T0 + 30_000)), 'a1')).toMatchObject({ durationS: 30, done: true });
    expect(find(apply(s, { type: 'finish', at: T0 + 10_000 }), 'a1')?.durationS).toBe(10);
  });
  it('runs for one set at a time and ends the rest', () => {
    const s = run(empty(), add('a'), tick('a1'), start('a2', T0 + 5000));
    expect(s.rest).toBeNull();
    const next = apply(s, start('a3', T0 + 15_000));
    expect(find(next, 'a2')?.durationS).toBe(10);
    expect(next.watch?.setId).toBe('a3');
    expect(apply(next, start('a3', T0 + 16_000))).toBe(next);
  });
  it('writes nothing after less than a second, and goes with its set', () => {
    const s = run(empty(), add('a'), start('a1'));
    expect(find(apply(s, { type: 'stop_watch', at: T0 + 900 }), 'a1')?.durationS).toBeNull();
    expect(apply(s, { type: 'delete_set', at: T0, setId: 'a1' }).watch).toBeNull();
    expect(apply(s, { type: 'remove_exercise', at: T0, id: 'a' }).watch).toBeNull();
  });
  it('notices a workout nobody touched for twelve hours, once per answer', () => {
    const s = run(empty(), add('a'), tick('a1', T0 + 1000), { type: 'edit_workout', at: T0 + 5000, values: { note: 'x' } });
    expect(isForgotten(s, T0 + 5000 + FORGOTTEN_MS - 1)).toBe(false);
    const late = T0 + 5000 + FORGOTTEN_MS;
    expect(isForgotten(s, late)).toBe(true);
    expect(isForgotten(apply(s, { type: 'stay', at: late }), late + 1)).toBe(false);
    expect(lastSetAt(s)).toBe(T0 + 1000);
    expect(lastSetAt(empty())).toBeNull();
    const done = apply(s, { type: 'finish', at: late, endedAt: lastSetAt(s)! });
    expect(toWorkout(done, { now: late, title: 'x', localDate: '2026-01-01', bodyWeightKg: null, visibility: 'private' })).toMatchObject({ endedAt: T0 + 1000, durationS: 1 });
  });
});

describe('opening a saved workout again', () => {
  it('comes back the same when nothing changes', () => {
    const s = run(empty(), add('a'), add('b'), { type: 'superset', at: T0, ids: ['a', 'b'] }, tick('a1'), tick('b1'), { type: 'pause', at: T0 + 2000 }, { type: 'resume', at: T0 + 9000 }, { type: 'finish', at: T0 + 60_000 });
    const saved = toWorkout(s, { now: T0 + 99_000, title: 'Push', localDate: '2026-01-01', bodyWeightKg: 80, visibility: 'followers' });
    const again = toWorkout(fromWorkout(saved, T0 + 500_000), { now: T0 + 500_000, title: 'Push', localDate: '2026-01-01', bodyWeightKg: 80, visibility: 'private' });
    expect(again).toEqual(saved);
  });
  it('knows whether something was changed, and moves the end with a new start or length', () => {
    const saved = toWorkout(run(empty(), add('a'), tick('a1'), { type: 'pause', at: T0 + 2000 }, { type: 'resume', at: T0 + 9000 }, { type: 'finish', at: T0 + 60_000 }), { now: T0, title: 'Push', localDate: '2026-01-01', bodyWeightKg: null, visibility: 'private' });
    const open = fromWorkout(saved, T0 + 500_000);
    expect(isChanged(open)).toBe(false);
    const options = { now: T0 + 600_000, title: 'Push', localDate: '2026-01-01', bodyWeightKg: null, visibility: 'private' } as const;
    const earlier = apply(open, { type: 'edit_workout', at: T0 + 600_000, values: { startedAt: T0 - 10_000 } });
    expect(isChanged(earlier)).toBe(true);
    expect(toWorkout(earlier, options)).toMatchObject({ startedAt: T0 - 10_000, endedAt: T0 + 50_000, durationS: 53 });
    expect(toWorkout(apply(open, { type: 'edit_length', at: T0 + 600_000, durationS: 120 }), options)).toMatchObject({ startedAt: T0, endedAt: T0 + 120_000, durationS: 120 });
  });
});
