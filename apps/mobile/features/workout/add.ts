import { prefill, previousSession, type ExerciseSnapshot, type LoggedSet, type NewSet, type Session, type SessionExercise, type Workout } from '@log/core';
import type { Superset } from '@log/design';
import { randomUUID } from 'expo-crypto';
import { exercisePref } from '../../db/exercises';
import { getStore, settings } from '../../lib/boot';
import { library, sessionsOf } from '../../lib/data';
import { t } from '../../lib/i18n';
import { notify } from '../../lib/notice';
import type { Desk } from './desk';

type Where = Pick<Session, 'id' | 'startedAt' | 'routineId'>;

/** What was done the time before, for the "Last" column and for the first values. */
export function lastSets(exerciseId: string, { id, startedAt, routineId }: Where): LoggedSet[] {
  const earlier = sessionsOf(exerciseId).filter((s) => s.workoutId !== id && s.startedAt <= startedAt);
  return previousSession(earlier, settings.get().previousValuesMode === 'same_routine' ? 'same_routine' : 'any_workout', routineId)?.sets ?? [];
}

/** An exercise as it goes into a workout: with the person's own rest and the sets of last time. */
function fresh(exerciseId: string, where: Where): { id: string; exercise: ExerciseSnapshot; restSeconds: number | null; sets: NewSet[] } | null {
  const e = library.get().byId.get(exerciseId);
  if (!e) return null;
  const pref = exercisePref(getStore(), exerciseId);
  return {
    id: randomUUID(),
    exercise: {
      exerciseId, name: e.name, type: e.type, equipment: e.equipment, primaryMuscle: e.primaryMuscle, secondaryMuscles: e.secondaryMuscles,
      bodyweightFactor: e.bodyweightFactor, loadEntry: pref.loadEntry ?? e.loadEntry,
    },
    restSeconds: pref.restSeconds ?? settings.get().defaultRestSeconds,
    sets: prefill(lastSets(exerciseId, where), randomUUID),
  };
}

export function addExercises({ live }: Desk, ids: string[], superset = false): void {
  const { session } = live.get();
  if (!session) return;
  const taken = session.exercises.map((e) => e.supersetGroup ?? 0);
  const supersetGroup = superset ? Math.max(0, ...taken) + 1 : null;
  for (const exerciseId of ids) {
    const added = fresh(exerciseId, session);
    if (added) live.send({ type: 'add_exercise', ...added, supersetGroup });
  }
}

export function replaceExercise({ live }: Desk, id: string, exerciseId: string): void {
  const { session } = live.get();
  const old = session?.exercises.find((e) => e.id === id);
  const by = session && fresh(exerciseId, session);
  if (!old || !by || !live.send({ type: 'replace_exercise', id, by })) return;
  notify(t('workout.replaced', { name: old.name }), () => {
    const to = live.get().session?.exercises.findIndex((e) => e.id === by.id) ?? -1;
    if (to < 0) return;
    live.send({ type: 'remove_exercise', id: by.id });
    live.send({ type: 'restore_exercise', to, exercise: old });
  });
}

/** The exercises of an earlier workout once more, with the weights and reps of that day and nothing ticked. */
export function repeatExercises({ live }: Desk, w: Workout): void {
  for (const e of w.exercises) {
    const known = library.get().byId.get(e.exerciseId);
    const { id: _id, sets, supersetGroup, restSeconds, note: _note, ...snapshot } = e;
    live.send({
      type: 'add_exercise', id: randomUUID(), exercise: { ...snapshot, name: known?.name ?? e.name }, supersetGroup,
      restSeconds: restSeconds ?? exercisePref(getStore(), e.exerciseId).restSeconds ?? settings.get().defaultRestSeconds, sets: prefill(sets, randomUUID),
    });
  }
}

/** A, B, C by group, and the place inside it. Groups of one do not count. */
export function supersetsOf(exercises: SessionExercise[]): Map<string, Superset> {
  const groups = Map.groupBy(exercises.filter((e) => e.supersetGroup !== null), (e) => e.supersetGroup);
  const out = new Map<string, Superset>();
  let n = 0;
  for (const members of groups.values()) {
    if (members.length < 2) continue;
    members.forEach((e, i) => out.set(e.id, { letter: String.fromCharCode(65 + (n % 26)), position: i + 1, color: ((n % 4) + 1) as Superset['color'] }));
    n += 1;
  }
  return out;
}
