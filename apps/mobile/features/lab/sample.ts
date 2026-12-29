import { exercises } from '@log/content';
import { addDays, localDateOf, weight, type LoggedSet, type Workout } from '@log/core';
import { atomically } from '../../db/client';
import { saveWorkout } from '../../db/workouts';
import { getStore } from '../../lib/boot';
import { live, timeZone, trainingChanged } from '../../lib/data';

/** slug, first weight, step per week, reps, sets, rest */
type Plan = [string, number, number, number, number, number];
const DAYS: { title: string; hour: number; plan: Plan[] }[] = [
  { title: 'Push day', hour: 18, plan: [['barbell-bench-press', 70, 1.25, 8, 4, 150], ['barbell-overhead-press', 40, 0.75, 8, 3, 120], ['incline-dumbbell-bench-press', 22, 0.5, 10, 3, 90], ['triceps-pushdown', 25, 0.5, 12, 3, 60]] },
  { title: 'Pull day', hour: 18, plan: [['deadlift', 110, 2.5, 5, 3, 180], ['pull-up', 0, 0.5, 8, 4, 120], ['seated-cable-row', 55, 1, 10, 3, 90], ['dumbbell-curl', 12, 0.25, 12, 3, 60]] },
  { title: 'Leg day', hour: 9, plan: [['barbell-back-squat', 90, 2, 6, 4, 180], ['romanian-deadlift', 80, 1.5, 8, 3, 120], ['leg-extension', 45, 1, 12, 3, 60], ['plank', 0, 0, 60, 3, 60]] },
];
const bySlug = new Map(exercises.map((e) => [e.slug, e]));

/** The same training every time, ending yesterday: three days a week, slowly heavier, with weeks that go less well. */
export function sampleWorkouts(count: number): Workout[] {
  const id = getStore().id;
  const today = localDateOf(new Date());
  return Array.from({ length: count }, (_, i): Workout => {
    const n = count - 1 - i;
    const day = DAYS[i % 3]!;
    const week = Math.floor(i / 3);
    const date = addDays(today, -1 - Math.floor((n * 7) / 3));
    const startedAt = new Date(`${date}T00:00:00`).getTime() + (day.hour * 60 + ((i * 7) % 40)) * 60_000;
    const durationS = 3000 + ((i * 431) % 1500);
    return {
      id: id(), title: day.title, description: i % 5 === 4 ? 'Slept badly, kept it light.' : '', routineId: null,
      startedAt, endedAt: startedAt + durationS * 1000, timeZone: timeZone(), localDate: date, durationS, bodyWeightKg: 78, visibility: 'private', media: [],
      exercises: day.plan.map(([slug, from, step, reps, sets, restSeconds]) => {
        const e = bySlug.get(slug)!;
        const kg = Math.max(0, Math.round((from + step * Math.min(week, 60) - (i % 5 === 4 ? step * 3 : 0)) / 1.25) * 1.25);
        return {
          id: id(), exerciseId: e.id, name: e.name, type: e.type, equipment: e.equipment, primaryMuscle: e.primaryMuscle, secondaryMuscles: e.secondaryMuscles,
          bodyweightFactor: e.bodyweightFactor, loadEntry: e.loadEntry, supersetGroup: null, restSeconds, note: '',
          sets: Array.from({ length: sets }, (_s, k): LoggedSet => {
            const warmup = k === 0 && sets === 4 && from > 0;
            return {
              id: id(), type: warmup ? 'warmup' : 'normal', weight: e.type === 'duration' ? null : weight(warmup ? Math.round(kg / 2 / 2.5) * 2.5 : kg, 'kg'),
              reps: e.type === 'duration' ? null : Math.max(1, reps - (k === sets - 1 ? i % 3 : 0)), durationS: e.type === 'duration' ? reps + (week % 5) * 5 : null,
              distance: null, customMetric: null, rpe: null,
            };
          }),
        };
      }),
    };
  });
}

export function addSample(count: number): void {
  const list = sampleWorkouts(count);
  atomically(getStore(), () => list.forEach((w) => saveWorkout(getStore(), w)));
  trainingChanged();
}

/** Everything someone could have logged goes. Only the lab can do this. */
export function clearTraining(): void {
  const { db } = getStore();
  live.discard();
  for (const table of ['workouts', 'outbox', 'exercise_prefs']) db.run(`delete from ${table}`);
  trainingChanged();
}
