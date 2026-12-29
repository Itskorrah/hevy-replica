import { followLater, type FollowField } from './follow.ts';
import type { ExerciseSnapshot, LoggedSet, Session, SessionExercise, SessionSet, SetType, SetValues, Workout } from './types.ts';
import { canLog } from './check.ts';
import { workoutTotals, type Totals, type TotalsOptions } from './volume.ts';

export type NewSet = { id: string; type?: SetType; /** Has its own target from a routine. */ target?: boolean } & Partial<SetValues>;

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
  /** `from` is what the set held when typing began, because half-typed numbers are stored on the way. */
  | { type: 'edit_set'; setId: string; values: Partial<SetValues>; follow: boolean; from?: Partial<SetValues> }
  | { type: 'set_type'; setId: string; to: SetType }
  | { type: 'delete_set'; setId: string }
  | { type: 'complete_set'; setId: string }
  | { type: 'uncomplete_set'; setId: string }
  /** Ticks every open set that has its values. Starts no rest. */
  | { type: 'complete_open' }
  | { type: 'adjust_rest'; seconds: number }
  | { type: 'skip_rest' }
  | { type: 'pause' }
  | { type: 'resume' }
  | { type: 'edit_workout'; values: Partial<Pick<Session, 'title' | 'note' | 'startedAt'>> }
  | { type: 'finish' }
  | { type: 'edit_length'; durationS: number }
  /** Back from the save screen to the workout. */
  | { type: 'reopen' }
);

const NOTHING: SetValues = { weight: null, reps: null, durationS: null, distance: null, customMetric: null, rpe: null };
const FOLLOWS: FollowField[] = ['weight', 'reps', 'durationS', 'distance', 'customMetric'];

const openSet = ({ id, type = 'normal', target = false, ...values }: NewSet): SessionSet => ({ ...NOTHING, ...values, id, type, target, done: false, completedAt: null });

export const startSession = (o: { id: string; title: string; at: number; timeZone: string; routineId?: string | null }): Session => ({
  id: o.id, title: o.title, note: '', routineId: o.routineId ?? null, startedAt: o.at, timeZone: o.timeZone,
  pausedAt: null, pausedMs: 0, rest: null, finishing: null, updatedAt: o.at, exercises: [],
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
      const sets = c.follow ? FOLLOWS.filter((f) => f in c.values).reduce((all, field) => followLater(all, c.setId, field, (c.from ?? before)[field] ?? null), edited) : edited;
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
    case 'complete_open': {
      const ready = (e: SessionExercise) => e.sets.some((x) => !x.done && canLog(x, e.type));
      if (!s.exercises.some(ready)) return s;
      return { ...s, exercises: s.exercises.map((e) => (ready(e) ? { ...e, sets: e.sets.map((x) => (!x.done && canLog(x, e.type) ? { ...x, done: true, completedAt: c.at } : x)) } : e)) };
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
    case 'edit_workout': {
      // Moving the start moves the whole workout, so its length stays the same.
      const moved = c.values.startedAt === undefined ? 0 : c.values.startedAt - s.startedAt;
      return { ...s, ...c.values, ...(moved && s.finishing && { finishing: { ...s.finishing, at: s.finishing.at + moved } }) };
    }
    case 'finish':
      return s.finishing ? s : { ...s, rest: null, finishing: { at: c.at, durationS: null } };
    case 'edit_length':
      return s.finishing ? { ...s, finishing: { ...s.finishing, durationS: c.durationS } } : s;
    case 'reopen': {
      if (!s.finishing) return s;
      return { ...s, finishing: null };
    }
  }
}

/** Active time without pauses. */
export const elapsedMs = (s: Session, now: number): number => Math.max(0, (s.pausedAt ?? now) - s.startedAt - s.pausedMs);

/** Nobody trains for longer: someone forgot to finish. The server takes no more either. */
export const MAX_LENGTH_S = 24 * 3600;
/** Seconds for the save screen: the length typed by hand, or what was measured until Finish. */
export const lengthS = (s: Session, now: number): number => Math.min(MAX_LENGTH_S, s.finishing?.durationS ?? Math.round(elapsedMs(s, s.finishing?.at ?? now) / 1000));

const logged = ({ done: _done, completedAt: _completedAt, target: _target, ...set }: SessionSet): LoggedSet => set;
/** Ticked, and still a set: its numbers can be emptied or mistyped after the tick. */
export const isLogged = (set: SessionSet, type: SessionExercise['type']): boolean => set.done && canLog(set, type);
const lifted = (s: Session) => s.exercises.map((e) => ({ ...e, sets: e.sets.filter((x) => isLogged(x, e.type)).map(logged) }));

/** What the session becomes on Save. Sets that were not ticked, or make no sense, are left out, and so are exercises without any. */
export function toWorkout(s: Session, o: { now: number; title: string; localDate: string; bodyWeightKg: number | null }): Workout {
  const durationS = lengthS(s, o.now);
  // A length typed by hand moves the end. Otherwise pauses are part of the span, but not of the length.
  const endedAt = s.finishing && s.finishing.durationS === null ? s.finishing.at : s.finishing ? s.startedAt + durationS * 1000 : o.now;
  return {
    id: s.id, title: o.title, description: s.note.trim(), routineId: s.routineId, startedAt: s.startedAt, endedAt: Math.max(endedAt, s.startedAt),
    timeZone: s.timeZone, localDate: o.localDate, durationS,
    bodyWeightKg: o.bodyWeightKg, exercises: lifted(s).filter((e) => e.sets.length > 0),
  };
}

/** The figures above a running workout, and how many sets are still open. */
export function sessionTotals(s: Session, options: TotalsOptions): Pick<Totals, 'volumeKg' | 'sets'> & { open: number } {
  const { volumeKg, sets } = workoutTotals(lifted(s), options);
  return { volumeKg, sets, open: s.exercises.reduce((n, e) => n + e.sets.filter((x) => !isLogged(x, e.type)).length, 0) };
}
