import { describe, expect, it } from 'vitest';
import {
  copyRoutine, editRoutine, estimateS, reorder, repGoal, routineAfter, routineChanges, routineFromWorkout, setsFromRoutine, toRoutine, usualS,
  type Routine, type RoutineExercise, type RoutineSet,
} from '../src/routine.ts';
import { apply, isChanged, startSession, toWorkout } from '../src/session.ts';
import type { ExerciseSnapshot, LoggedSet } from '../src/types.ts';
import { kg } from './fixtures.ts';

const ids = () => { let n = 0; return () => `new${++n}`; };
const planned = (id: string, more: Partial<RoutineSet> = {}): RoutineSet => ({ id, type: 'normal', weight: kg(80), reps: 8, durationS: null, distance: null, customMetric: null, range: null, ...more });
const lifted = (id: string, more: Partial<LoggedSet> = {}): LoggedSet => ({ id, type: 'normal', weight: kg(80), reps: 8, durationS: null, distance: null, customMetric: null, rpe: null, ...more });
const exercise = (id: string, sets: RoutineSet[], more: Partial<RoutineExercise> = {}): RoutineExercise => ({ id, exerciseId: id, supersetGroup: null, restSeconds: null, note: '', sets, ...more });
const routine = (...exercises: RoutineExercise[]): Routine => ({ id: 'r', folderId: 'f', title: 'Push', notes: 'Slow', position: 2, visibility: 'private', exercises });
const done = (id: string, sets: LoggedSet[]) => ({ exerciseId: id, supersetGroup: null, restSeconds: 90, sets });
const known = (id: string): ExerciseSnapshot => ({ exerciseId: id, name: id, type: 'weight_reps', equipment: 'barbell', primaryMuscle: 'chest', secondaryMuscles: [], bodyweightFactor: 0, loadEntry: 'total' });
const range = { min: 8, max: 12 };

describe('starting a workout from a routine', () => {
  it('takes the values of the routine and marks them as its own target', () => {
    expect(setsFromRoutine([planned('a')], [lifted('x', { weight: kg(100), reps: 3 })], ids())).toMatchObject([{ id: 'new1', weight: kg(80), reps: 8, target: true }]);
  });
  it('fills what the routine leaves open from last time', () => {
    expect(setsFromRoutine([planned('a', { weight: null, reps: null })], [lifted('x', { weight: kg(100), reps: 3 })], ids())).toMatchObject([{ weight: kg(100), reps: 3, target: false }]);
  });
  it('shows a range beside the reps of last time', () => {
    expect(setsFromRoutine([planned('a', { reps: null, range })], [lifted('x', { reps: 9 })], ids())).toMatchObject([{ reps: 9, range }]);
  });
  it('compares warm-ups with warm-ups', () => {
    const open = { weight: null, reps: null };
    const sets = setsFromRoutine([planned('w', { type: 'warmup', ...open }), planned('a', open)], [lifted('x', { reps: 5 })], ids());
    expect(sets.map((s) => [s.type, s.reps])).toEqual([['warmup', null], ['normal', 5]]);
  });
});

describe('the editor', () => {
  const r = routine(exercise('bench', [planned('a'), planned('b', { reps: null, range })], { note: 'Pause', restSeconds: 120 }));
  it('gives back the same routine when nothing was changed', () => {
    const s = editRoutine(r, known, { at: 5, timeZone: 'UTC' });
    expect(isChanged(s)).toBe(false);
    expect(toRoutine(s, { title: 'Push', position: 2 })).toEqual(r);
  });
  it('knows when something was changed', () => {
    const s = apply(editRoutine(r, known, { at: 5, timeZone: 'UTC' }), { type: 'delete_set', at: 9, setId: 'a' });
    expect(isChanged(s)).toBe(true);
    expect(toRoutine(s, { title: 'Push', position: 2 }).exercises[0]!.sets.map((x) => x.id)).toEqual(['b']);
  });
  it('switches an exercise between a number and a range, and back', () => {
    const s = editRoutine(routine(exercise('bench', [planned('a'), planned('b')])), known, { at: 5, timeZone: 'UTC' });
    const ranged = apply(s, { type: 'reps_as', at: 6, exerciseId: 'bench', range: true });
    expect(ranged.exercises[0]!.sets.map((x) => [x.reps, x.range])).toEqual([[null, { min: 8, max: null }], [null, { min: 8, max: null }]]);
    expect(apply(ranged, { type: 'reps_as', at: 7, exerciseId: 'bench', range: true })).toBe(ranged);
    expect(apply(ranged, { type: 'reps_as', at: 7, exerciseId: 'bench', range: false }).exercises[0]!.sets.map((x) => [x.reps, x.range])).toEqual([[8, null], [8, null]]);
  });
  it('lets a range follow in later sets that held the same one, and copies it into a new set', () => {
    const s = editRoutine(routine(exercise('bench', [planned('a', { reps: null, range }), planned('b', { reps: null, range }), planned('c', { reps: null, range: { min: 5, max: 6 } })])), known, { at: 5, timeZone: 'UTC' });
    const next = apply(apply(s, { type: 'edit_set', at: 6, setId: 'a', values: { range: { min: 10, max: 12 } }, follow: true }), { type: 'add_set', at: 7, exerciseId: 'bench', setId: 'd' });
    expect(next.exercises[0]!.sets.map((x) => x.range)).toEqual([{ min: 10, max: 12 }, { min: 10, max: 12 }, { min: 5, max: 6 }, { min: 5, max: 6 }]);
  });
  it('keeps a whole range only', () => {
    expect(repGoal({ reps: null, range: { min: 12, max: 8 } })).toEqual({ reps: null, range });
    expect(repGoal({ reps: null, range: { min: 8, max: null } })).toEqual({ reps: 8, range: null });
    expect(repGoal({ reps: null, range: { min: null, max: null } })).toEqual({ reps: null, range: null });
    expect(repGoal({ reps: null, range: { min: 8, max: 8 } })).toEqual({ reps: 8, range: null });
    expect(repGoal({ reps: 0 })).toEqual({ reps: null, range: null });
  });
  it('ends a superset that has lost its partner', () => {
    const s = editRoutine(routine(exercise('a', [], { supersetGroup: 1 }), exercise('b', [], { supersetGroup: 1 })), known, { at: 5, timeZone: 'UTC' });
    expect(toRoutine(apply(s, { type: 'remove_exercise', at: 6, id: 'b' }), { title: '', position: 0 }).exercises.map((e) => e.supersetGroup)).toEqual([null]);
  });
});

// behaviour-rules.md, section 3.
describe('after the workout', () => {
  const r = routine(exercise('a', [planned('a1'), planned('a2')], { restSeconds: 60, note: 'Pause' }), exercise('b', [planned('b1')]));
  const same = [done('a', [lifted('x1'), lifted('x2')]), done('b', [lifted('y1')])];
  const heavier = [done('a', [lifted('x1', { weight: kg(82.5) }), lifted('x2')]), done('b', [lifted('y1')])];
  const KEEP = { structure: false, values: true };
  it('sees no change', () => expect(routineChanges(r, same)).toEqual({ structure: false, values: false, exercises: { added: 0, removed: 0 }, sets: { added: 0, removed: 0 } }));
  it('counts what the question names', () => expect(routineChanges(r, [done('a', [lifted('x1')]), done('c', [lifted('z1'), lifted('z2')]), done('d', [])])).toMatchObject({ exercises: { added: 2, removed: 1 }, sets: { added: 0, removed: 1 } }));
  it('takes no value from a set that was not ticked', () => {
    const open = [done('a', [lifted('x1'), { ...lifted('x2', { reps: 3 }), done: false } as LoggedSet]), same[1]!];
    expect(routineChanges(r, open)).toMatchObject({ structure: false, values: false });
    expect(routineAfter(r, open, { structure: true, values: true }, ids()).exercises[0]!.sets.map((s) => s.reps)).toEqual([8, 8]);
  });
  it('asks nothing when only weights or reps changed', () => expect(routineChanges(r, heavier)).toMatchObject({ structure: false, values: true }));
  it.each([
    ['an exercise more', [...same, done('c', [lifted('z')])]],
    ['an exercise less', same.slice(0, 1)],
    ['another order', [...same].reverse()],
    ['a set more', [done('a', [lifted('x1'), lifted('x2'), lifted('x3')]), same[1]!]],
    ['a set less', [done('a', [lifted('x1')]), same[1]!]],
  ])('asks after %s', (_name, list) => expect(routineChanges(r, list).structure).toBe(true));

  it('updates the values, and nothing else', () => {
    const next = routineAfter(r, heavier, KEEP, ids());
    expect(next.exercises[0]).toEqual({ ...r.exercises[0], sets: [planned('a1', { weight: kg(82.5) }), planned('a2')] });
    expect(next.exercises[1]).toBe(r.exercises[1]);
  });
  it('leaves the values when that is switched off', () => expect(routineAfter(r, heavier, { structure: false, values: false }, ids())).toBe(r));
  it('never touches the values of an exercise with a range', () => {
    const ranged = routine(exercise('a', [planned('a1', { reps: null, range })]));
    expect(routineChanges(ranged, [done('a', [lifted('x', { weight: kg(100), reps: 12 })])])).toMatchObject({ structure: false, values: false });
  });
  it('updates values although an exercise was skipped and the routine is kept', () => {
    const next = routineAfter(r, [done('b', [lifted('y1', { reps: 10 })])], KEEP, ids());
    expect(next.exercises.map((e) => e.sets.map((s) => s.reps))).toEqual([[8, 8], [10]]);
  });
  it('takes over exercises, order and sets, and keeps the notes, rests and ids there were', () => {
    const next = routineAfter(r, [done('b', [lifted('y1')]), done('a', [lifted('x1'), lifted('x2'), lifted('x3', { reps: 6 })]), done('c', [lifted('z1')])], { structure: true, values: true }, ids());
    expect(next.exercises.map((e) => [e.id, e.restSeconds, e.note])).toEqual([['b', null, ''], ['a', 60, 'Pause'], ['new2', 90, '']]);
    expect(next.exercises[1]!.sets.map((s) => [s.id, s.reps])).toEqual([['a1', 8], ['a2', 8], ['new1', 6]]);
  });
  it('takes over the sets but not the values when only the shape should change', () => {
    const next = routineAfter(r, [done('a', [lifted('x1', { weight: kg(90) }), lifted('x2'), lifted('x3', { weight: kg(95) })]), same[1]!], { structure: true, values: false }, ids());
    expect(next.exercises[0]!.sets.map((s) => s.weight?.kg)).toEqual([80, 80, 95]);
  });
  it('keeps a range when sets were added', () => {
    const ranged = routine(exercise('a', [planned('a1', { reps: null, range })]));
    const next = routineAfter(ranged, [{ ...done('a', []), sets: [lifted('x1', { reps: 9 }), { ...lifted('x2', { reps: 9 }), range }] }], { structure: true, values: true }, ids());
    expect(next.exercises[0]!.sets.map((s) => [s.reps, s.range])).toEqual([[null, range], [null, range]]);
  });
  it('pairs the same exercise twice in order', () => {
    const twice = routine(exercise('a', [planned('a1')]), exercise('a', [planned('a2')], { id: 'again' }));
    const next = routineAfter(twice, [done('a', [lifted('x', { reps: 5 })]), done('a', [lifted('y', { reps: 6 })])], KEEP, ids());
    expect(next.exercises.map((e) => e.sets[0]!.reps)).toEqual([5, 6]);
  });
});

describe('copies', () => {
  it('makes a routine from a workout, without RPE and with new ids', () => {
    let s = startSession({ id: 'w', title: 'Push', at: 0, timeZone: 'UTC' });
    s = apply(s, { type: 'add_exercise', at: 1, id: 'e', exercise: known('bench'), restSeconds: 90, supersetGroup: null, sets: [{ id: 's', weight: kg(80), reps: 8, rpe: 9 }] });
    s = apply(s, { type: 'complete_set', at: 2, setId: 's' });
    const made = routineFromWorkout(toWorkout(s, { now: 3, title: 'Push', localDate: '2026-01-01', bodyWeightKg: null, visibility: 'private' }), ids());
    expect(made).toMatchObject({ title: 'Push', exercises: [{ exerciseId: 'bench', restSeconds: 90, sets: [{ weight: kg(80), reps: 8 }] }] });
    expect(made.exercises[0]!.sets[0]).not.toHaveProperty('rpe');
    expect(new Set([made.id, made.exercises[0]!.id, made.exercises[0]!.sets[0]!.id]).size).toBe(3);
  });
  it('shares no id between a routine and its copy', () => {
    const r = routine(exercise('a', [planned('a1')]));
    const copy = copyRoutine(r, 'Push 2', ids());
    expect([copy.id, copy.exercises[0]!.id, copy.exercises[0]!.sets[0]!.id]).not.toEqual(expect.arrayContaining(['r']));
    expect(copy).toMatchObject({ title: 'Push 2', folderId: 'f', exercises: [{ exerciseId: 'a' }] });
  });
});

describe('how long it takes', () => {
  it('counts sets, the rests between them and the way to the next exercise', () => {
    const set = (type: LoggedSet['type'] = 'normal', durationS: number | null = null) => ({ type, durationS });
    expect(estimateS([{ restSeconds: 90, sets: [set(), set(), set()] }], 120)).toBe(60 + 3 * 40 + 2 * 90);
    expect(estimateS([{ restSeconds: null, sets: [set('normal', 60), set()] }], 120)).toBe(60 + 60 + 120 + 40);
    expect(estimateS([{ restSeconds: 90, sets: [set(), set('drop')] }], 120)).toBe(60 + 80);
    expect(estimateS([], 120)).toBe(0);
  });
  it('takes the middle of what was measured', () => {
    expect(usualS([])).toBeNull();
    expect(usualS([3000, 80_000, 3200])).toBe(3200);
    expect(usualS([3000, 3200])).toBe(3100);
  });
});

describe('reordering', () => {
  const list = ['a', 'b', 'c', 'd'].map((id, position) => ({ id, position }));
  it('returns only what moved', () => {
    expect(reorder(list, 'c', 1)).toEqual([{ id: 'c', position: 1 }, { id: 'b', position: 2 }]);
    expect(reorder(list, 'a', 0)).toEqual([]);
    expect(reorder(list, 'x', 0)).toEqual([]);
  });
  it('repairs numbers that two phones gave twice', () => {
    expect(reorder([{ id: 'a', position: 0 }, { id: 'b', position: 0 }], 'b', 1)).toEqual([{ id: 'b', position: 1 }]);
  });
});
