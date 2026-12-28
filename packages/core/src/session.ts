import { followLater, type FollowField } from './follow.ts';
import type { ExerciseSnapshot, LoggedSet, Session, SessionExercise, SessionSet, SetType, SetValues, Workout } from './types.ts';
import { workoutTotals, type Totals, type TotalsOptions } from './volume.ts';

type NewSet = { id: string; type?: SetType; /** Has its own target from a routine. */ target?: boolean } & Partial<SetValues>;

/**
 * Everything that can happen to a workout in progress. The phone, the lock screen and a watch all send these. New
 * things bring their own ID and every command its time, so applying one twice changes nothing.
 */
export type Command = { at: number } & (
  | { type: 'add_exercise'; id: string; exercise: ExerciseSnapshot; restSeconds: number | null; supersetGroup: number | null; note?: string; sets: NewSet[] }
  | { type: 'remove_exercise'; id: string }
  | { type: 'move_exercise'; id: string; to: number }
  | { type: 'edit_exercise'; id: string; values: Partial<Pick<SessionExercise, 'note' | 'restSeconds' | 'supersetGroup' | 'loadEntry'>> }
  | { type: 'add_set'; exerciseId: string; setId: string }
  | { type: 'edit_set'; setId: string; values: Partial<SetValues>; follow: boolean }
  | { type: 'set_type'; setId: string; to: SetType }
  | { type: 'delete_set'; setId: string }
  | { type: 'complete_set'; setId: string }
  | { type: 'uncomplete_set'; setId: string }
  | { type: 'adjust_rest'; seconds: number }
  | { type: 'skip_rest' }
  | { type: 'pause' }
  | { type: 'resume' }
  | { type: 'edit_workout'; values: Partial<Pick<Session, 'title' | 'note'>> }
);

const NOTHING: SetValues = { weight: null, reps: null, durationS: null, distance: null, customMetric: null, rpe: null };
const FOLLOWS: FollowField[] = ['weight', 'reps', 'durationS', 'distance', 'customMetric'];

const openSet = ({ id, type = 'normal', target = false, ...values }: NewSet): SessionSet => ({ ...NOTHING, ...values, id, type, target, done: false, completedAt: null });

export const startSession = (o: { id: string; title: string; at: number; timeZone: string; routineId?: string | null }): Session => ({
  id: o.id, title: o.title, note: '', routineId: o.routineId ?? null, startedAt: o.at, timeZone: o.timeZone,
  pausedAt: null, pausedMs: 0, rest: null, updatedAt: o.at, exercises: [],
});

const holderOf = (s: Session, setId: string): SessionExercise | undefined => s.exercises.find((e) => e.sets.some((x) => x.id === setId));

/** Replaces one exercise and leaves the others as the same objects, so only changed cards redraw. */
const withExercise = (s: Session, id: string, change: (e: SessionExercise) => SessionExercise): Session => ({
  ...s, exercises: s.exercises.map((e) => (e.id === id ? change(e) : e)),
});
const withSet = (s: Session, holder: SessionExercise, setId: string, change: (x: SessionSet) => SessionSet): Session =>
  withExercise(s, holder.id, (e) => ({ ...e, sets: e.sets.map((x) => (x.id === setId ? change(x) : x)) }));
const withoutRestOf = (s: Session, sets: { id: string }[]): Session => (s.rest && sets.some((x) => x.id === s.rest?.setId) ? { ...s, rest: null } : s);

/** Returns the same object when the command changes nothing. */
export function apply(session: Session, command: Command): Session {
  const next = change(session, command);
  return next === session ? session : { ...next, updatedAt: command.at };
}

function change(s: Session, c: Command): Session {
  switch (c.type) {
    case 'add_exercise': {
      if (s.exercises.some((e) => e.id === c.id)) return s;
      const added: SessionExercise = { ...c.exercise, id: c.id, restSeconds: c.restSeconds, supersetGroup: c.supersetGroup, note: c.note ?? '', sets: c.sets.map(openSet) };
      return { ...s, exercises: [...s.exercises, added] };
    }
    case 'remove_exercise': {
      const gone = s.exercises.find((e) => e.id === c.id);
      return gone ? withoutRestOf({ ...s, exercises: s.exercises.filter((e) => e !== gone) }, gone.sets) : s;
    }
    case 'move_exercise': {
      const from = s.exercises.findIndex((e) => e.id === c.id);
      const moved = s.exercises[from];
      const to = Math.max(0, Math.min(s.exercises.length - 1, c.to));
      if (!moved || from === to) return s;
      const exercises = s.exercises.filter((e) => e !== moved);
      exercises.splice(to, 0, moved);
      return { ...s, exercises };
    }
    case 'edit_exercise':
      return s.exercises.some((e) => e.id === c.id) ? withExercise(s, c.id, (e) => ({ ...e, ...c.values })) : s;
    case 'add_set': {
      const holder = s.exercises.find((e) => e.id === c.exerciseId);
      if (!holder || holder.sets.some((x) => x.id === c.setId)) return s;
      const last = holder.sets.at(-1);
      const copied: SetValues = last ? { weight: last.weight, reps: last.reps, durationS: last.durationS, distance: last.distance, customMetric: last.customMetric, rpe: null } : NOTHING;
      return withExercise(s, holder.id, (e) => ({ ...e, sets: [...e.sets, openSet({ ...copied, id: c.setId })] }));
    }
    case 'edit_set': {
      const holder = holderOf(s, c.setId);
      const before = holder?.sets.find((x) => x.id === c.setId);
      if (!holder || !before) return s;
      const edited = holder.sets.map((x) => (x === before ? { ...x, ...c.values } : x));
      const sets = c.follow ? FOLLOWS.filter((f) => f in c.values).reduce((all, field) => followLater(all, c.setId, field, before[field]), edited) : edited;
      return withExercise(s, holder.id, (e) => ({ ...e, sets }));
    }
    case 'set_type': {
      const holder = holderOf(s, c.setId);
      return holder ? withSet(s, holder, c.setId, (x) => ({ ...x, type: c.to })) : s;
    }
    case 'delete_set': {
      const holder = holderOf(s, c.setId);
      return holder ? withoutRestOf(withExercise(s, holder.id, (e) => ({ ...e, sets: e.sets.filter((x) => x.id !== c.setId) })), [{ id: c.setId }]) : s;
    }
    case 'complete_set': {
      const holder = holderOf(s, c.setId);
      const index = holder?.sets.findIndex((x) => x.id === c.setId) ?? -1;
      if (!holder || holder.sets[index]?.done) return s;
      const done = withSet(s, holder, c.setId, (x) => ({ ...x, done: true, completedAt: c.at }));
      // A drop set follows at once, so there is nothing to rest for.
      const rests = !!holder.restSeconds && holder.sets[index + 1]?.type !== 'drop';
      return { ...done, rest: rests ? { setId: c.setId, startedAt: c.at, endsAt: c.at + (holder.restSeconds ?? 0) * 1000 } : null };
    }
    case 'uncomplete_set': {
      const holder = holderOf(s, c.setId);
      if (!holder?.sets.some((x) => x.id === c.setId && x.done)) return s;
      return withoutRestOf(withSet(s, holder, c.setId, (x) => ({ ...x, done: false, completedAt: null })), [{ id: c.setId }]);
    }
    case 'adjust_rest': {
      if (!s.rest) return s;
      const endsAt = s.rest.endsAt + c.seconds * 1000;
      return { ...s, rest: s.rest.endsAt <= c.at || endsAt <= c.at ? null : { ...s.rest, endsAt } };
    }
    case 'skip_rest':
      return s.rest ? { ...s, rest: null } : s;
    case 'pause':
      return s.pausedAt === null ? { ...s, pausedAt: c.at } : s;
    case 'resume':
      return s.pausedAt === null ? s : { ...s, pausedAt: null, pausedMs: s.pausedMs + Math.max(0, c.at - s.pausedAt) };
    case 'edit_workout':
      return { ...s, ...c.values };
  }
}

/** Active time without pauses. */
export const elapsedMs = (s: Session, now: number): number => Math.max(0, (s.pausedAt ?? now) - s.startedAt - s.pausedMs);

const logged = ({ done: _done, completedAt: _completedAt, target: _target, ...set }: SessionSet): LoggedSet => set;
const lifted = (s: Session) => s.exercises.map((e) => ({ ...e, sets: e.sets.filter((x) => x.done).map(logged) }));

/** What the session becomes on Save. Sets that were not ticked are left out, and so are exercises without any. */
export function toWorkout(s: Session, o: { endedAt: number; localDate: string; bodyWeightKg: number | null; durationS?: number }): Workout {
  return {
    id: s.id, title: s.title, description: s.note, routineId: s.routineId, startedAt: s.startedAt, endedAt: o.endedAt,
    timeZone: s.timeZone, localDate: o.localDate, durationS: o.durationS ?? Math.round(elapsedMs(s, o.endedAt) / 1000),
    bodyWeightKg: o.bodyWeightKg, exercises: lifted(s).filter((e) => e.sets.length > 0),
  };
}

/** The figures above a running workout, and how many sets are still open. */
export function sessionTotals(s: Session, options: TotalsOptions): Pick<Totals, 'volumeKg' | 'sets'> & { open: number } {
  const { volumeKg, sets } = workoutTotals(lifted(s), options);
  return { volumeKg, sets, open: s.exercises.reduce((n, e) => n + e.sets.filter((x) => !x.done).length, 0) };
}
