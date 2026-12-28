import { describe, expect, it } from 'vitest';
import { isImprovement, recordEvents, recordKinds, repRecords, sessionBests, type RecordExercise, type RecordHistory } from '../src/records.ts';
import type { LoggedSet } from '../src/types.ts';
import { weight } from '../src/units.ts';
import { set } from './fixtures.ts';

const bench: RecordExercise = { type: 'weight_reps', bodyweightFactor: 0, loadEntry: 'total' };
const day = (n: number, sets: LoggedSet[], more: Partial<RecordHistory> = {}): RecordHistory =>
  ({ workoutId: `w${n}`, achievedAt: n * 86_400_000, bodyWeightKg: 80, loadEntry: 'total', sets, ...more });
const run = (history: RecordHistory[], exercise = bench, countWarmups = false) => recordEvents(history, exercise, { countWarmups });
const current = (history: RecordHistory[], kind: string, exercise = bench) => run(history, exercise).find((e) => e.kind === kind && e.current);

describe('record kinds per exercise type (behaviour rules, section 9)', () => {
  it('matches the table', () => {
    expect(recordKinds('weight_reps')).toEqual(['heaviest_weight', 'best_e1rm', 'best_set_volume', 'best_session_volume']);
    expect(recordKinds('reps_only')).toEqual(['most_reps_set', 'most_reps_session']);
    expect(recordKinds('bodyweight_minus')).toEqual(['most_reps_set', 'most_reps_session']);
    expect(recordKinds('bodyweight_plus')).toEqual(['heaviest_weight', 'best_set_volume']);
    expect(recordKinds('duration')).toEqual(['longest_time']);
    expect(recordKinds('weight_duration')).toEqual(['heaviest_weight', 'longest_time']);
    expect(recordKinds('distance_duration')).toEqual(['longest_distance', 'longest_time', 'best_pace']);
    expect(recordKinds('weight_distance')).toEqual(['heaviest_weight', 'longest_distance']);
  });
});

describe('record events', () => {
  const history = [
    day(1, [set({ id: 'a', weight: 80, reps: 8 })]),
    day(2, [set({ id: 'b', weight: 82.5, reps: 5 }), set({ id: 'c', weight: 80, reps: 8 })]),
    day(3, [set({ id: 'd', weight: 80, reps: 10 })]),
  ];

  it('makes one event for each new best, in time order, and marks the last as current', () => {
    const heaviest = run(history).filter((e) => e.kind === 'heaviest_weight');
    expect(heaviest.map((e) => [e.workoutId, e.value, e.previous, e.current, e.setId])).toEqual([
      ['w1', 80, null, false, 'a'],
      ['w2', 82.5, 80, true, 'b'],
    ]);
  });
  it('does not count a tie', () => expect(run(history).filter((e) => e.kind === 'best_set_volume').map((e) => e.workoutId)).toEqual(['w1', 'w3']));
  it('is the same whatever order the history arrives in', () => expect(run([...history].reverse())).toEqual(run(history)));
  it('adds up a whole session', () => expect(current(history, 'best_session_volume')?.value).toBe(1052.5));
  it('estimates the one-rep max from the best set', () => expect(current(history, 'best_e1rm')?.value).toBeCloseTo(106.67, 1));
  it('celebrates only real improvements, never the first time', () => {
    const events = run(history).filter((e) => e.kind === 'heaviest_weight');
    expect(events.map(isImprovement)).toEqual([false, true]);
  });
  it('never counts a failed rep of zero', () => {
    expect(current([day(1, [set({ type: 'failure', weight: 200, reps: 0 })])], 'heaviest_weight')).toBeUndefined();
  });
  it('counts warm-ups only when the setting is on', () => {
    const h = [day(1, [set({ type: 'warmup', weight: 120, reps: 1 }), set({ weight: 100, reps: 5 })])];
    expect(current(h, 'heaviest_weight')?.value).toBe(100);
    expect(run(h, bench, true).find((e) => e.kind === 'heaviest_weight' && e.current)?.value).toBe(120);
  });
  it('never makes a record out of switching between one dumbbell and both', () => {
    const curl: RecordExercise = { ...bench, loadEntry: 'per_side' };
    const h = [day(1, [set({ weight: 20, reps: 10 })], { loadEntry: 'per_side' }), day(2, [set({ weight: 40, reps: 10 })], { loadEntry: 'total' })];
    expect(current(h, 'heaviest_weight', curl)?.value).toBe(20);
    expect(current(h, 'best_e1rm', curl)?.workoutId).toBe('w1');
  });
  it('merges an exercise that appears twice in one workout', () => {
    const h = [day(1, [set({ weight: 80, reps: 8 })]), day(1, [set({ weight: 80, reps: 8 })])];
    expect(run(h).filter((e) => e.kind === 'best_session_volume').map((e) => e.value)).toEqual([1280]);
  });
  it('counts reps for assisted moves and never the weight', () => {
    const dip: RecordExercise = { type: 'bodyweight_minus', bodyweightFactor: 1, loadEntry: 'total' };
    const h = [day(1, [set({ weight: 30, reps: 6 }), set({ weight: 20, reps: 5 })])];
    expect(run(h, dip).map((e) => [e.kind, e.value])).toEqual([['most_reps_set', 6], ['most_reps_session', 11]]);
  });
  it('uses the faster pace for cardio', () => {
    const run5k: RecordExercise = { type: 'distance_duration', bodyweightFactor: 0, loadEntry: 'total' };
    const metres = (m: number) => ({ m, entered: m / 1000, unit: 'km' as const });
    const h = [day(1, [set({ distance: metres(5000), durationS: 1600 })]), day(2, [set({ distance: metres(5000), durationS: 1500 })])];
    expect(current(h, 'best_pace', run5k)?.value).toBe(300);
  });
});

describe('set records: the heaviest weight for each rep count', () => {
  it('keeps one row per rep count, with when it was lifted', () => {
    const rows = repRecords([day(1, [set({ weight: 100, reps: 5 }), set({ weight: 80, reps: 8 })]), day(2, [set({ weight: 90, reps: 8 })])], bench, { countWarmups: false });
    expect(rows.map((r) => [r.reps, r.weight.kg, r.workoutId])).toEqual([[5, 100, 'w1'], [8, 90, 'w2']]);
  });
});

it('gives the best of every workout for a graph, records or not', () => {
  const at = (workoutId: string, achievedAt: number, kg: number): RecordHistory => ({ workoutId, achievedAt, bodyWeightKg: null, loadEntry: 'total', sets: [{ id: workoutId, type: 'normal', weight: weight(kg, 'kg'), reps: 5, durationS: null, distance: null, customMetric: null, rpe: null }] });
  expect(sessionBests([at('b', 2, 80), at('a', 1, 90)], bench, { countWarmups: false }).map((s) => [s.workoutId, s.values.heaviest_weight])).toEqual([['a', 90], ['b', 80]]);
});
