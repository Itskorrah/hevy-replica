import { describe, expect, it } from 'vitest';
import { digitsToSeconds, pressKey, secondsToDigits, showTime, stepFor, type Entry, type Key } from '../src/logic/keypad.ts';
import { columnsFor, tableLayout, type ExerciseType } from '../src/logic/setTable.ts';
import { stripBars } from '../src/logic/strip.ts';
import { clock, secondsLeft } from '../src/logic/time.ts';

const type = (field: 'weight' | 'reps' | 'time', start: Entry, keys: string) =>
  [...keys].reduce<Entry>((e, k) => {
    const key: Key = k === '.' ? { type: 'decimal' } : k === '<' ? { type: 'backspace' } : { type: 'digit', digit: Number(k) };
    return pressKey(field, e, key);
  }, start).text;
const carried = (text: string): Entry => ({ text, fresh: true });

describe('keypad', () => {
  it('replaces a carried value with the first digit', () => expect(type('weight', carried('80'), '825')).toBe('825'));
  it('keeps adding after that', () => expect(type('weight', carried('80'), '82.5')).toBe('82.5'));
  it('starts a decimal with zero', () => expect(type('weight', carried('80'), '.5')).toBe('0.5'));
  it('ignores a second decimal point', () => expect(type('weight', carried(''), '1.2.5')).toBe('1.25'));
  it('has no decimals in reps', () => expect(type('reps', carried(''), '1.2')).toBe('12'));
  it('leaves a carried rep count alone when the decimal key is hit', () => expect(type('reps', carried('8'), '.')).toBe('8'));
  it('clears a carried value with one backspace', () => expect(type('weight', carried('80'), '<')).toBe(''));
  it('stops at four digits', () => expect(type('weight', carried(''), '123456')).toBe('1234'));
  it('allows zero reps', () => expect(type('reps', carried('8'), '0')).toBe('0'));
  it('steps without binary dust', () => expect(pressKey('weight', carried('82.6'), { type: 'step', by: 0.1 }).text).toBe('82.7'));
  it('never steps below zero', () => expect(pressKey('weight', carried('1'), { type: 'step', by: -2.5 }).text).toBe('0'));
  it('fills time from the right', () => expect(showTime(type('time', carried('45'), '130'))).toBe('1:30'));
  it('steps time across a minute', () => expect(showTime(pressKey('time', carried('58'), { type: 'step', by: 5 }).text)).toBe('1:03'));
  it('round-trips seconds', () => { for (const s of [0, 5, 59, 60, 90, 3599, 3600, 3725]) expect(digitsToSeconds(secondsToDigits(s))).toBe(s); });
  it('uses the smallest step of the equipment', () => { expect(stepFor('weight', 'kg')).toBe(2.5); expect(stepFor('weight', 'kg', 1)).toBe(1); expect(stepFor('weight', 'lb')).toBe(5); });
});

describe('set table', () => {
  const o = { weightUnit: 'kg', distanceUnit: 'km', rpe: true } as const;
  const keys = (t: ExerciseType) => columnsFor(t, o).map((c) => c.key).join(' ');
  it('has the right fields for every exercise type', () => {
    expect(keys('weight_reps')).toBe('weight reps rpe');
    expect(keys('reps_only')).toBe('reps rpe');
    expect(keys('bodyweight_plus')).toBe('weight reps rpe');
    expect(keys('bodyweight_minus')).toBe('weight reps rpe');
    expect(keys('duration')).toBe('time');
    expect(keys('weight_duration')).toBe('weight time');
    expect(keys('distance_duration')).toBe('distance time');
    expect(keys('weight_distance')).toBe('weight distance');
    expect(keys('custom_metric')).toBe('count time');
  });
  it('says when a weight is per hand', () => {
    expect(columnsFor('weight_reps', { ...o, loadEntry: 'per_side' })[0]?.heading).toEqual({ key: 'set.perHand', vars: { unit: 'kg' } });
  });
  const all: ExerciseType[] = ['weight_reps', 'reps_only', 'bodyweight_plus', 'bodyweight_minus', 'duration', 'weight_duration', 'distance_duration', 'weight_distance', 'custom_metric'];
  it('never overflows, on any phone, at any text size', () => {
    for (const screen of [320, 360, 393, 430]) for (const fs of [0.82, 1, 1.12, 1.35, 1.79, 3.1]) for (const t of all) {
      const l = tableLayout(screen - 32, columnsFor(t, o), fs);
      if (l.mode !== 'blocks') expect(l.widths.reduce((a, b) => a + b, 100)).toBeLessThanOrEqual(screen - 32);
    }
  });
  it('keeps last time in line on a normal phone, moves it below when RPE takes the room', () => {
    expect(tableLayout(361, columnsFor('weight_reps', { ...o, rpe: false }), 1).mode).toBe('table');
    expect(tableLayout(328, columnsFor('weight_reps', o), 1).mode).toBe('under');
    expect(tableLayout(361, columnsFor('weight_reps', o), 2).mode).toBe('blocks');
  });
  it('makes room for the stopwatch', () => {
    const plain = { ...o, rpe: false };
    expect(tableLayout(361, columnsFor('duration', plain), 1, { watch: true }).mode).toBe('table');
    expect(tableLayout(361, columnsFor('weight_duration', plain), 1).mode).toBe('table');
    expect(tableLayout(361, columnsFor('weight_duration', plain), 1, { watch: true }).mode).toBe('under');
  });
  it('gives the room of the tick to last time where nothing can be ticked', () => {
    expect(tableLayout(328, columnsFor('weight_reps', o), 1, { tick: false }).mode).toBe('table');
  });
});

describe('strip', () => {
  const g = (n: number, done: number) => Array.from({ length: n }, (_, i) => ({ done: i < done, load: 1 }));
  it('fits 150 sets in a small phone', () => {
    const bars = stripBars(Array.from({ length: 15 }, () => g(10, 0)), 288, 20);
    expect(bars).toHaveLength(150);
    const last = bars[149]!;
    expect(last.x + last.w).toBeLessThanOrEqual(288);
    expect(last.w).toBeGreaterThan(1);
  });
  it('marks the first open set as current', () => expect(stripBars([g(3, 3), g(3, 1)], 300, 20).findIndex((b) => b.current)).toBe(4));
  it('copes with nothing', () => expect(stripBars([[], []], 300, 20)).toEqual([]));
});

describe('time', () => {
  it('formats', () => { expect(clock(107)).toBe('1:47'); expect(clock(3725)).toBe('1:02:05'); expect(clock(-3)).toBe('0:00'); });
  it('counts down from the full value', () => { expect(secondsLeft(90_000, 1)).toBe(90); expect(secondsLeft(90_000, 90_000)).toBe(0); });
});
