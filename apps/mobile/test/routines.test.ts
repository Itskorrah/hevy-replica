import type { Routine } from '@log/core';
import { describe, expect, it } from 'vitest';
import { allExercises, archiveExercise, ownMedia, saveOwnExercise, seedExercises } from '../db/exercises';
import { mediaInUse } from '../db/media';
import { pending, waiting } from '../db/outbox';
import {
  allFolders, allRoutines, deleteFolder, deleteRoutine, foldFolder, getRoutine, lastPlace, moveFolder, moveRoutine, routineUse, saveFolder, saveRoutine,
} from '../db/routines';
import { saveWorkout } from '../db/workouts';
import { benchExercise, workout } from './fixtures';
import { testStore } from './helpers';

const routine = (id: string, more: Partial<Routine> = {}): Routine => ({
  id, folderId: null, title: id, notes: 'Slow', position: 0, visibility: 'private', ...more,
  exercises: [{
    id: `${id}-e`, exerciseId: benchExercise.id, supersetGroup: null, restSeconds: null, note: 'Pause',
    sets: [
      { id: `${id}-1`, type: 'warmup', weight: { kg: 45.3592, entered: 100, unit: 'lb' }, reps: 8, durationS: null, distance: null, customMetric: null, range: null },
      { id: `${id}-2`, type: 'normal', weight: null, reps: null, durationS: null, distance: null, customMetric: null, range: { min: 8, max: 12 } },
    ],
  }],
});
const store = () => { const s = testStore(); seedExercises(s, [benchExercise], 1); return s; };
const order = (s: ReturnType<typeof store>, folderId: string | null = null) => allRoutines(s).filter((r) => r.folderId === folderId).map((r) => r.id);

describe('routines', () => {
  it('come back exactly as they were saved, and are queued once', () => {
    const s = store();
    const r = routine('a');
    saveRoutine(s, r);
    saveRoutine(s, r);
    expect(getRoutine(s, 'a')).toEqual(r);
    expect(waiting(s)).toBe(1);
  });
  it('move within a folder and between folders, and only what moved is sent', () => {
    const s = store();
    saveFolder(s, { id: 'f', title: 'Push' });
    ['a', 'b', 'c'].forEach((id, position) => saveRoutine(s, routine(id, { position })));
    s.raw.exec('delete from outbox');
    moveRoutine(s, 'c', null, 1);
    expect(order(s)).toEqual(['a', 'c', 'b']);
    expect(pending(s).map((o) => o.entityKey).sort()).toEqual(['b', 'c']);
    moveRoutine(s, 'a', 'f', 0);
    expect([order(s), order(s, 'f')]).toEqual([['c', 'b'], ['a']]);
    expect(lastPlace(s, 'f')).toBe(1);
  });
  it('stay when their folder goes, behind the others', () => {
    const s = store();
    saveFolder(s, { id: 'f', title: 'Push' });
    saveRoutine(s, routine('a'));
    saveRoutine(s, routine('b', { folderId: 'f', position: 0 }));
    saveRoutine(s, routine('c', { folderId: 'f', position: 1 }));
    deleteFolder(s, 'f');
    expect(order(s)).toEqual(['a', 'b', 'c']);
    expect(allFolders(s)).toEqual([]);
  });
  it('are deleted whole, and workouts done with them stay', () => {
    const s = store();
    saveRoutine(s, routine('a'));
    saveWorkout(s, { ...workout('w'), routineId: 'a' });
    expect(routineUse(s).get('a')).toEqual({ lastAt: 1_700_000_000_000, lastDate: '2026-12-29', durations: [3500] });
    deleteRoutine(s, 'a');
    expect(allRoutines(s)).toEqual([]);
    expect(s.raw.prepare('select count(*) from routine_sets').pluck().get()).toBe(0);
    expect(s.raw.prepare('select routine_id from workouts').pluck().get()).toBe('a');
  });
});

describe('folders', () => {
  it('keep their order, and folding one is not an edit', () => {
    const s = store();
    for (const id of ['a', 'b', 'c']) saveFolder(s, { id, title: id });
    moveFolder(s, 'c', 0);
    s.raw.exec('delete from outbox');
    foldFolder(s, 'a', true);
    expect(allFolders(s).map((f) => [f.id, f.collapsed])).toEqual([['c', false], ['a', true], ['b', false]]);
    expect(waiting(s)).toBe(0);
  });
});

describe('own exercises', () => {
  const mine = { id: 'x', name: 'Hall press', type: 'weight_reps', equipment: 'machine', primaryMuscle: 'chest', secondaryMuscles: ['chest', 'triceps'], loadEntry: 'total', barKind: null, metric: null } as const;
  const media = { id: 'm', kind: 'image', width: 8, height: 6 } as const;
  const get = (s: ReturnType<typeof store>) => allExercises(s).find((e) => e.id === 'x');
  it('are saved with a picture, and never change their type afterwards', () => {
    const s = store();
    saveOwnExercise(s, { ...mine, secondaryMuscles: [...mine.secondaryMuscles], media });
    saveOwnExercise(s, { ...mine, secondaryMuscles: ['triceps'], type: 'duration', name: 'Other hall press', media });
    expect(get(s)).toMatchObject({ name: 'Other hall press', type: 'weight_reps', secondaryMuscles: ['triceps'], own: true, slug: null });
    expect(ownMedia(s)).toEqual(new Map([['x', media]]));
    expect(mediaInUse(s)).toEqual(new Set(['m']));
    saveOwnExercise(s, { ...mine, secondaryMuscles: [], media: null });
    expect(ownMedia(s).size).toBe(0);
  });
  it('leave the library when deleted and can come back', () => {
    const s = store();
    saveOwnExercise(s, { ...mine, secondaryMuscles: [], media: null });
    archiveExercise(s, 'x', true);
    expect(get(s)?.archivedAt).toBe(s.clock.now);
    archiveExercise(s, 'x', false);
    expect(get(s)?.archivedAt).toBeNull();
  });
  it('are not the built-in ones', () => expect(allExercises(store()).some((e) => e.own)).toBe(false));
});
