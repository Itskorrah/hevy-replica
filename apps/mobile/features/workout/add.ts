import { prefill, previousSession, type LoggedSet, type SessionExercise } from '@log/core';
import { randomUUID } from 'expo-crypto';
import { exercisePref } from '../../db/exercises';
import { getStore, settings } from '../../lib/boot';
import { library, live, sessionsOf } from '../../lib/data';

/** What was done last time, for the "Last" column and for the first values. */
export const lastSets = (exerciseId: string, routineId: string | null): LoggedSet[] =>
  previousSession(sessionsOf(exerciseId), settings.get().previousValuesMode === 'same_routine' ? 'same_routine' : 'any_workout', routineId)?.sets ?? [];

export function addExercises(ids: string[], superset = false): void {
  const { session } = live.get();
  if (!session) return;
  const taken = session.exercises.map((e) => e.supersetGroup ?? 0);
  const supersetGroup = superset ? Math.max(0, ...taken) + 1 : null;
  for (const id of ids) {
    const e = library.get().byId.get(id);
    if (!e) continue;
    const pref = exercisePref(getStore(), id);
    live.send({
      type: 'add_exercise',
      id: randomUUID(),
      exercise: {
        exerciseId: id, name: e.name, type: e.type, equipment: e.equipment, primaryMuscle: e.primaryMuscle, secondaryMuscles: e.secondaryMuscles,
        bodyweightFactor: e.bodyweightFactor, loadEntry: pref.loadEntry ?? e.loadEntry,
      },
      restSeconds: pref.restSeconds ?? settings.get().defaultRestSeconds,
      supersetGroup,
      sets: prefill(lastSets(id, session.routineId), randomUUID),
    });
  }
}

/** A, B, C by group, and the place inside it. Groups of one do not count. */
export function supersetsOf(exercises: SessionExercise[]): Map<string, { letter: string; position: number; color: 1 | 2 | 3 | 4 }> {
  const groups = Map.groupBy(exercises.filter((e) => e.supersetGroup !== null), (e) => e.supersetGroup);
  const out = new Map<string, { letter: string; position: number; color: 1 | 2 | 3 | 4 }>();
  let n = 0;
  for (const members of groups.values()) {
    if (members.length < 2) continue;
    members.forEach((e, i) => out.set(e.id, { letter: String.fromCharCode(65 + (n % 26)), position: i + 1, color: ((n % 4) + 1) as 1 | 2 | 3 | 4 }));
    n += 1;
  }
  return out;
}
