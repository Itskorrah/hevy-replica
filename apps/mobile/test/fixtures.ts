import type { Exercise, LoggedSet, Workout } from '@log/core';

export const benchExercise: Exercise = {
  id: '7f1c0000-0000-4000-8000-000000000001', slug: 'barbell-bench-press', name: 'Barbell bench press', aliases: ['flat bench'],
  type: 'weight_reps', equipment: 'barbell', primaryMuscle: 'chest', secondaryMuscles: ['triceps', 'shoulders'],
  bodyweightFactor: 0, loadEntry: 'total', barKind: 'standard', metric: null, archivedAt: null,
};

const set = (id: string, more: Partial<LoggedSet> = {}): LoggedSet => ({
  id, type: 'normal', weight: { kg: 45.3592, entered: 100, unit: 'lb' }, reps: 8, durationS: null, distance: null, customMetric: null, rpe: 8.5, ...more,
});

export const workout = (id: string, { startedAt = 1_700_000_000_000, sets = 2 }: { startedAt?: number; sets?: number } = {}): Workout => ({
  id, title: 'Push day', description: 'Felt good', routineId: null, startedAt, endedAt: startedAt + 3_600_000,
  timeZone: 'Europe/Vilnius', localDate: '2026-12-29', durationS: 3500, bodyWeightKg: null, visibility: 'private', media: [],
  exercises: [{
    id: `${id}-e1`, exerciseId: benchExercise.id, name: benchExercise.name, type: 'weight_reps', equipment: 'barbell',
    primaryMuscle: 'chest', secondaryMuscles: ['triceps', 'shoulders'], bodyweightFactor: 0, loadEntry: 'total',
    supersetGroup: null, restSeconds: 120, note: 'Pause on the chest',
    sets: [set(`${id}-s1`, { type: 'warmup', rpe: null }), set(`${id}-s2`)].slice(0, sets),
  }],
});
