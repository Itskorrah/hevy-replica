import { figures } from '@log/content';
import {
  isImprovement, localDateOf, muscleSets, recordEvents, type Exercise, type MuscleSets, type RecordEvent, type Workout,
} from '@log/core';
import { getCalendars, getLocales } from 'expo-localization';
import type { FigureSpec } from '@log/design/figure';
import { allExercises, exerciseUse } from '../db/exercises';
import { allPinnedNotes } from '../db/notes';
import { countWorkouts, exerciseSessions, type ExerciseSession } from '../db/workouts';
import { getStore, settings } from './boot';
import { formatter } from './format';
import { resource } from './live';
import { sessionStore } from './session';

/** The workout in progress. */
export const live = sessionStore(getStore);
/** An earlier workout that is being changed. */
export const past = sessionStore(getStore, 'past');

export const format = resource(() => {
  const place = getLocales()[0];
  const { weightUnit, distanceUnit } = settings.get();
  return formatter({
    locale: place?.languageTag ?? 'en',
    decimal: place?.decimalSeparator === ',' ? ',' : '.',
    group: place?.digitGroupingSeparator ?? ',',
    clock24: getCalendars()[0]?.uses24hourClock ?? true,
    weightUnit, distanceUnit: distanceUnit === 'mi' ? 'mi' : 'km',
  });
});

export const library = resource(() => {
  const all = allExercises(getStore());
  return { byId: new Map(all.map((e) => [e.id, e])), list: all.filter((e) => e.archivedAt === null).sort((a, b) => a.name.localeCompare(b.name)) };
});
export const exerciseUses = resource(() => exerciseUse(getStore()));

/** The pinned note of each exercise that has one. */
export const pinned = resource(() => allPinnedNotes(getStore()));

/** Goes up whenever saved training changes, for everything worked out from it. */
let version = 0;
export const training = resource(() => ({ version, count: countWorkouts(getStore()) }));

const history = new Map<string, ExerciseSession[]>();
const records = new Map<string, RecordEvent[]>();

const remembered = <K, V>(map: Map<K, V>, key: K, make: () => V): V => {
  const hit = map.get(key);
  if (hit !== undefined) return hit;
  const made = make();
  map.set(key, made);
  return made;
};

/** Every session of one exercise, oldest first. */
export const sessionsOf = (exerciseId: string): ExerciseSession[] => remembered(history, exerciseId, () => exerciseSessions(getStore(), exerciseId));

/** Every record ever set with an exercise, compared the way the exercise counts its load today. */
export const recordsOf = (e: Pick<Exercise, 'type' | 'bodyweightFactor' | 'loadEntry'> & { exerciseId: string }): RecordEvent[] =>
  remembered(records, e.exerciseId, () => recordEvents(sessionsOf(e.exerciseId), library.get().byId.get(e.exerciseId) ?? e, { countWarmups: settings.get().countWarmups }));

/** The records a workout set, by exercise. First times are not among them. */
export const recordsIn = (w: Workout): { exerciseId: string; event: RecordEvent }[] =>
  [...new Map(w.exercises.map((e) => [e.exerciseId, e])).values()]
    .flatMap((e) => recordsOf(e).filter((r) => r.workoutId === w.id && isImprovement(r)).map((event) => ({ exerciseId: e.exerciseId, event })));

/** Call after saved workouts changed. */
export function trainingChanged(): void {
  version += 1;
  history.clear();
  records.clear();
  exerciseUses.refresh();
  pinned.refresh();
  training.refresh();
}
settings.subscribe(() => {
  records.clear();
  format.refresh();
});

export function figureOf(exerciseId: string): FigureSpec | undefined {
  const slug = library.get().byId.get(exerciseId)?.slug;
  return slug ? figures[slug] : undefined;
}

export const today = () => localDateOf(new Date());
export const timeZone = () => getCalendars()[0]?.timeZone ?? 'UTC';

type Load = 0 | 1 | 2 | 3 | 4;
type Drawn = Exclude<keyof MuscleSets, 'cardio' | 'full_body' | 'other'>;

/** How dark each muscle is drawn: the hardest worked one is always the darkest. */
export function muscleLoads(exercises: Workout['exercises']): Partial<Record<Drawn, Load>> {
  const sets = Object.entries(muscleSets(exercises, { countWarmups: false })) as [keyof MuscleSets, number][];
  const top = Math.max(...sets.map(([, n]) => n), 0);
  return Object.fromEntries(sets.filter(([m]) => m !== 'cardio' && m !== 'full_body' && m !== 'other').map(([m, n]) => [m, Math.max(1, Math.ceil((n / top) * 4))]));
}
