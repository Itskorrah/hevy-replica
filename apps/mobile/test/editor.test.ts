import { weight } from '@log/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { loadSession } from '../db/session';
import { setEditor } from '../lib/editor';
import { formatter } from '../lib/format';
import { sessionStore } from '../lib/session';
import { benchExercise } from './fixtures';
import { testStore } from './helpers';

const { id: exerciseId, slug: _s, aliases: _a, barKind: _b, metric: _m, archivedAt: _r, ...rest } = benchExercise;
const kg = formatter({ locale: 'en-GB', decimal: '.', group: ',', clock24: true, weightUnit: 'kg', distanceUnit: 'km' });
const digit = (d: number) => ({ type: 'digit', digit: d }) as const;

const setup = () => {
  const store = testStore();
  const live = sessionStore(() => store);
  live.begin({ title: '', timeZone: 'UTC' });
  const set = (id: string) => ({ id, weight: weight(80, 'kg'), reps: 8 });
  live.send({ type: 'add_exercise', id: 'e', exercise: { ...rest, exerciseId }, restSeconds: 90, supersetGroup: null, sets: [set('a'), set('b'), { id: 'c' }] });
  const editor = setEditor({ live, format: () => kg, follow: () => true, rpe: () => false });
  const stored = () => loadSession(store)!.exercises[0]!.sets;
  return { live, editor, stored };
};

describe('typing into a set', () => {
  beforeEach(() => { vi.useFakeTimers(); });

  it('replaces the carried value and reaches the disk without closing', () => {
    const { editor, stored } = setup();
    editor.open('a', 'weight');
    editor.press(digit(9));
    editor.press(digit(0));
    expect(stored()[0]!.weight?.entered).toBe(80);
    vi.advanceTimersByTime(300);
    expect(stored()[0]!.weight?.entered).toBe(90);
    // Half-typed numbers never spread to the sets below.
    expect(stored()[1]!.weight?.entered).toBe(80);
  });
  it('carries on to later sets that held the same value, once finished', () => {
    const { editor, stored } = setup();
    editor.open('a', 'weight');
    editor.press(digit(9));
    vi.advanceTimersByTime(300);
    editor.press(digit(5));
    editor.open('a', 'reps');
    expect(stored().map((s) => s.weight?.entered)).toEqual([95, 95, undefined]);
  });
  it('changes nothing when a field is only looked at', () => {
    const { live, editor } = setup();
    const before = live.get().session;
    editor.open('a', 'weight');
    editor.close();
    expect(live.get().session).toBe(before);
  });
  it('stores what is typed before it logs', () => {
    const { editor, stored } = setup();
    editor.open('a', 'reps');
    editor.press(digit(6));
    expect(editor.tick('a')).toBe('logged');
    expect(stored()[0]).toMatchObject({ reps: 6, done: true });
    expect(editor.get()).toBeNull();
  });
  it('opens an incomplete set where something is missing', () => {
    const { editor, stored } = setup();
    expect(editor.tick('c')).toBe('fix');
    expect(editor.get()).toMatchObject({ setId: 'c', field: 'weight' });
    expect(stored()[2]!.done).toBe(false);
  });
  it('takes a tick back', () => {
    const { editor, stored } = setup();
    editor.tick('a');
    expect(editor.tick('a')).toBe('open');
    expect(stored()[0]!.done).toBe(false);
  });
  it('fills in an earlier set', () => {
    const { live, editor, stored } = setup();
    editor.open('c', 'reps');
    editor.fill(live.get().session!.exercises[0]!.sets[0]!);
    expect(stored()[2]).toMatchObject({ reps: 8, id: 'c' });
    expect(editor.get()).toMatchObject({ field: 'reps', entry: { text: '8', fresh: true } });
  });
});
