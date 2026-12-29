import { followLater, type FollowField } from './follow.ts';
import type { Clock, ExerciseSnapshot, LoggedSet, RepRange, Session, SessionExercise, SessionSet, SetType, SetValues, Visibility, Workout } from './types.ts';
import { canLog } from './check.ts';
import { clockRanMs, startClock, watchS } from './clock.ts';
import { workoutTotals, type Totals, type TotalsOptions } from './volume.ts';

export type NewSet = { id: string; type?: SetType; /** Has its own target from a routine. */ target?: boolean; range?: RepRange | null } & Partial<SetValues>;
/** A routine asks for reps or a range; a workout logs reps. */
type Edited = Partial<SetValues> & { range?: RepRange | null };

/**
 * Everything that can happen to a workout in progress. The phone, the lock screen and a watch all send these. New
 * things bring their own ID and every command its time, so applying one twice changes nothing.
 */
export type Command = { at: number } & (
  | { type: 'add_exercise'; id: string; exercise: ExerciseSnapshot; restSeconds: number | null; supersetGroup: number | null; note?: string; sets: NewSet[] }
  | { type: 'remove_exercise'; id: string }
  | { type: 'move_exercise'; id: string; to: number }
  /** Another exercise in the same place, with its own new id and sets. It stays in the superset. */
  | { type: 'replace_exercise'; id: string; by: { id: string; exercise: ExerciseSnapshot; restSeconds: number | null; sets: NewSet[] } }
  /** Undo of a removal: back where it was, ticks included. */
  | { type: 'restore_exercise'; to: number; exercise: SessionExercise }
  /** Exactly these exercises form a superset, or with one or none of them the group ends. */
  | { type: 'superset'; ids: string[] }
  | { type: 'edit_exercise'; id: string; values: Partial<Pick<SessionExercise, 'note' | 'restSeconds' | 'supersetGroup' | 'loadEntry'>> }
  | { type: 'add_set'; exerciseId: string; setId: string }
  /** `from` is what the set held when typing began, because half-typed numbers are stored on the way. */
  | { type: 'edit_set'; setId: string; values: Edited; follow: boolean; from?: Edited }
  /** In a routine: a number of reps, or from one number to another. */
  | { type: 'reps_as'; exerciseId: string; range: boolean }
  | { type: 'set_type'; setId: string; to: SetType }
  | { type: 'delete_set'; setId: string }
  | { type: 'restore_set'; exerciseId: string; to: number; set: SessionSet }
  /** Warm-ups on top. They take the place of earlier ones that were not done. */
  | { type: 'warm_up'; exerciseId: string; sets: NewSet[] }
  /** The stopwatch of a timed set. Stopping it, or logging the set, fills in the time. */
  | { type: 'start_watch'; setId: string }
  | { type: 'stop_watch' }
  | { type: 'start_clock'; kind: Clock['kind']; seconds: number }
  | { type: 'pause_clock' }
  | { type: 'resume_clock' }
  | { type: 'reset_clock' }
  | { type: 'complete_set'; setId: string }
  | { type: 'uncomplete_set'; setId: string }
  /** Ticks every open set that has its values. Starts no rest. */
  | { type: 'complete_open' }
  | { type: 'adjust_rest'; seconds: number }
  | { type: 'skip_rest' }
  | { type: 'pause' }
  | { type: 'resume' }
  | { type: 'edit_workout'; values: Partial<Pick<Session, 'title' | 'note' | 'startedAt' | 'visibility' | 'media' | 'folderId'>> }
  /** The person is still there after a long silence. */
  | { type: 'stay' }
  /** `endedAt` is for a workout that was forgotten: it ended with its last set. */
  | { type: 'finish'; endedAt?: number }
  | { type: 'edit_length'; durationS: number }
  /** What the routine takes over: its exercises and sets, and its weights and reps. */
  | { type: 'update_routine'; structure?: boolean; values?: boolean }
  /** Back from the save screen to the workout. */
  | { type: 'reopen' }
);

const NOTHING: SetValues = { weight: null, reps: null, durationS: null, distance: null, customMetric: null, rpe: null };
const FOLLOWS: FollowField[] = ['weight', 'reps', 'durationS', 'distance', 'customMetric'];

const openSet = ({ id, type = 'normal', target = false, ...values }: NewSet): SessionSet => ({ ...NOTHING, ...values, id, type, target, done: false, completedAt: null });

/** What a workout started by an older version of the app lacks. */
export const LATER: Pick<Session, 'rest' | 'finishing' | 'watch' | 'clock' | 'visibility' | 'media' | 'awakeAt'> = {
  rest: null, finishing: null, watch: null, clock: null, visibility: null, media: [], awakeAt: null,
};

export const startSession = (o: { id: string; title: string; at: number; timeZone: string; routineId?: string | null }): Session => ({
  id: o.id, title: o.title, note: '', routineId: o.routineId ?? null, startedAt: o.at, timeZone: o.timeZone,
  pausedAt: null, pausedMs: 0, ...LATER, updatedAt: o.at, exercises: [],
});

const holderOf = (s: Session, setId: string): SessionExercise | undefined => s.exercises.find((e) => e.sets.some((x) => x.id === setId));

/** Replaces one exercise and leaves the others as the same objects, so only changed cards redraw. */
const withExercise = (s: Session, id: string, change: (e: SessionExercise) => SessionExercise): Session => ({
  ...s, exercises: s.exercises.map((e) => (e.id === id ? change(e) : e)),
});
const withSet = (s: Session, holder: SessionExercise, setId: string, change: (x: SessionSet) => SessionSet): Session =>
  withExercise(s, holder.id, (e) => ({ ...e, sets: e.sets.map((x) => (x.id === setId ? change(x) : x)) }));
const withoutRestOf = (s: Session, sets: { id: string }[]): Session => (s.rest && sets.some((x) => x.id === s.rest?.setId) ? { ...s, rest: null } : s);
/** For sets that are going away: their rest and their stopwatch go too. */
const withoutTimersOf = (s: Session, sets: { id: string }[]): Session => {
  const rested = withoutRestOf(s, sets);
  return rested.watch && sets.some((x) => x.id === rested.watch?.setId) ? { ...rested, watch: null } : rested;
};
/** Writes the time of the running stopwatch into its set and stops it. */
const watched = (s: Session, at: number): Session => {
  const { watch } = s;
  const holder = watch && holderOf(s, watch.setId);
  if (!watch) return s;
  // A tap on start and stop within a second is a slip, and a set of 0 seconds cannot be logged.
  const seconds = Math.min(MAX_LENGTH_S, watchS(watch, at));
  const stopped = { ...s, watch: null };
  return holder && seconds > 0 ? withSet(stopped, holder, watch.setId, (x) => ({ ...x, durationS: seconds })) : stopped;
};
const insert = <T,>(list: T[], at: number, item: T): T[] => [...list.slice(0, at), item, ...list.slice(at)];
/** Puts these exercises, and nobody else, in one group. */
const regroup = (s: Session, ids: string[]): Session => {
  const group = Math.max(0, ...s.exercises.map((e) => e.supersetGroup ?? 0)) + 1;
  const old = new Set(s.exercises.filter((e) => ids.includes(e.id)).map((e) => e.supersetGroup));
  const next = s.exercises.map((e) => {
    const to = ids.includes(e.id) ? (ids.length > 1 ? group : null) : e.supersetGroup !== null && old.has(e.supersetGroup) ? null : e.supersetGroup;
    return to === e.supersetGroup ? e : { ...e, supersetGroup: to };
  });
  return { ...s, exercises: next };
};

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
      return gone ? withoutTimersOf({ ...s, exercises: s.exercises.filter((e) => e !== gone) }, gone.sets) : s;
    }
    case 'replace_exercise': {
      const gone = s.exercises.find((e) => e.id === c.id);
      if (!gone || s.exercises.some((e) => e.id === c.by.id)) return s;
      const by: SessionExercise = { ...c.by.exercise, id: c.by.id, restSeconds: c.by.restSeconds, supersetGroup: gone.supersetGroup, note: '', sets: c.by.sets.map(openSet) };
      return withoutTimersOf({ ...s, exercises: s.exercises.map((e) => (e === gone ? by : e)) }, gone.sets);
    }
    case 'restore_exercise':
      return s.exercises.some((e) => e.id === c.exercise.id) ? s : { ...s, exercises: insert(s.exercises, c.to, c.exercise) };
    case 'superset': {
      const ids = s.exercises.filter((e) => c.ids.includes(e.id)).map((e) => e.id);
      return ids.length ? regroup(s, ids) : s;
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
      return withExercise(s, holder.id, (e) => ({ ...e, sets: [...e.sets, openSet({ ...copied, id: c.setId, ...(last?.range && { range: last.range }) })] }));
    }
    case 'edit_set': {
      const holder = holderOf(s, c.setId);
      const before = holder?.sets.find((x) => x.id === c.setId);
      if (!holder || !before) return s;
      const edited = holder.sets.map((x) => (x === before ? { ...x, ...c.values } : x));
      const sets = c.follow ? FOLLOWS.filter((f) => f in c.values).reduce((all, field) => followLater(all, c.setId, field, (c.from ?? before)[field] ?? null), edited) : edited;
      const { range } = c.values;
      const was = (c.from ?? before).range;
      // A range is one value: both ends follow together.
      const ranged = c.follow && range && was ? sets.map((x, i) => (i > holder.sets.indexOf(before) && x.range?.min === was.min && x.range.max === was.max ? { ...x, range } : x)) : sets;
      return withExercise(s, holder.id, (e) => ({ ...e, sets: ranged }));
    }
    case 'reps_as': {
      const holder = s.exercises.find((e) => e.id === c.exerciseId);
      if (!holder || holder.sets.every((x) => !!x.range === c.range)) return s;
      // The number stays when it becomes a range, and the lower end stays when the range goes.
      return withExercise(s, holder.id, (e) => ({
        ...e, sets: e.sets.map((x) => (!!x.range === c.range ? x : c.range ? { ...x, reps: null, range: { min: x.reps, max: null } } : { ...x, reps: x.range?.min ?? x.range?.max ?? null, range: null })),
      }));
    }
    case 'set_type': {
      const holder = holderOf(s, c.setId);
      return holder ? withSet(s, holder, c.setId, (x) => ({ ...x, type: c.to })) : s;
    }
    case 'delete_set': {
      const holder = holderOf(s, c.setId);
      return holder ? withoutTimersOf(withExercise(s, holder.id, (e) => ({ ...e, sets: e.sets.filter((x) => x.id !== c.setId) })), [{ id: c.setId }]) : s;
    }
    case 'restore_set': {
      const holder = s.exercises.find((e) => e.id === c.exerciseId);
      return !holder || holderOf(s, c.set.id) ? s : withExercise(s, holder.id, (e) => ({ ...e, sets: insert(e.sets, c.to, c.set) }));
    }
    case 'warm_up': {
      const holder = s.exercises.find((e) => e.id === c.exerciseId);
      if (!holder || !c.sets.length || holder.sets.some((x) => x.id === c.sets[0]?.id)) return s;
      const stale = (x: SessionSet) => x.type === 'warmup' && !x.done;
      const next = withExercise(s, holder.id, (e) => ({ ...e, sets: [...c.sets.map((x) => openSet({ ...x, type: 'warmup' })), ...e.sets.filter((x) => !stale(x))] }));
      return withoutTimersOf(next, holder.sets.filter(stale));
    }
    case 'start_watch': {
      if (s.watch?.setId === c.setId || !holderOf(s, c.setId)) return s;
      return { ...watched(s, c.at), rest: null, watch: { setId: c.setId, startedAt: c.at } };
    }
    case 'stop_watch':
      return watched(s, c.at);
    case 'start_clock':
      return { ...s, clock: startClock(c.kind, c.kind === 'timer' ? c.seconds : 0, c.at) };
    case 'pause_clock':
      return s.clock && s.clock.startedAt !== null ? { ...s, clock: { ...s.clock, ranMs: clockRanMs(s.clock, c.at), startedAt: null } } : s;
    case 'resume_clock':
      return s.clock && s.clock.startedAt === null ? { ...s, clock: { ...s.clock, startedAt: c.at } } : s;
    case 'reset_clock':
      return s.clock ? { ...s, clock: null } : s;
    case 'complete_set': {
      if (s.watch?.setId === c.setId) return change(watched(s, c.at), c);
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
    case 'stay':
      return { ...s, awakeAt: c.at };
    case 'finish':
      return s.finishing ? s : { ...watched(s, c.at), rest: null, clock: null, finishing: { at: Math.max(s.startedAt, c.endedAt ?? c.at), durationS: null } };
    case 'edit_length':
      return s.finishing ? { ...s, finishing: { ...s.finishing, durationS: c.durationS } } : s;
    case 'update_routine':
      return s.finishing ? { ...s, finishing: { ...s.finishing, routine: { structure: c.structure ?? s.finishing.routine?.structure ?? false, values: c.values ?? s.finishing.routine?.values ?? true } } } : s;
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

const logged = ({ done: _done, completedAt: _completedAt, target: _target, range: _range, ...set }: SessionSet): LoggedSet => set;
/** Ticked, and still a set: its numbers can be emptied or mistyped after the tick. */
export const isLogged = (set: SessionSet, type: SessionExercise['type']): boolean => set.done && canLog(set, type);
const lifted = (s: Session) => s.exercises.map((e) => ({ ...e, sets: e.sets.filter((x) => isLogged(x, e.type)).map(logged) }));

/** What the session becomes on Save. Sets that were not ticked, or make no sense, are left out, and so are exercises without any. */
export function toWorkout(s: Session, o: { now: number; title: string; localDate: string; bodyWeightKg: number | null; visibility: Visibility }): Workout {
  const durationS = lengthS(s, o.now);
  // A length typed by hand moves the end. Otherwise pauses are part of the span, but not of the length.
  const endedAt = s.finishing && s.finishing.durationS === null ? s.finishing.at : s.finishing ? s.startedAt + durationS * 1000 : o.now;
  // A superset can lose its partner, by removal or because nothing of it was logged.
  const kept = lifted(s).filter((e) => e.sets.length > 0);
  const exercises = kept.map((e) => (e.supersetGroup !== null && kept.filter((x) => x.supersetGroup === e.supersetGroup).length < 2 ? { ...e, supersetGroup: null } : e));
  return {
    id: s.id, title: o.title, description: s.note.trim(), routineId: s.routineId, startedAt: s.startedAt, endedAt: Math.max(endedAt, s.startedAt),
    timeZone: s.timeZone, localDate: o.localDate, durationS,
    bodyWeightKg: o.bodyWeightKg, visibility: s.visibility ?? o.visibility, media: s.media, exercises,
  };
}

/** The other way round: a saved workout opened to be changed. Everything in it was done. */
export function fromWorkout(w: Workout, at: number): Session {
  return {
    ...startSession({ id: w.id, title: w.title, at: w.startedAt, timeZone: w.timeZone, routineId: w.routineId }),
    note: w.description, visibility: w.visibility, media: w.media, updatedAt: at, awakeAt: at,
    // Its length is kept as a pause, so that the end stays where it was until someone changes one of them.
    pausedMs: w.endedAt - w.startedAt - w.durationS * 1000, finishing: { at: w.endedAt, durationS: null },
    exercises: w.exercises.map((e) => ({ ...e, sets: e.sets.map((x) => ({ ...x, done: true, completedAt: null, target: false })) })),
  };
}

/** Whether anything was changed since `fromWorkout`. */
export const isChanged = (s: Session): boolean => s.updatedAt !== s.awakeAt;

/** Nobody rests this long: the workout was forgotten. */
export const FORGOTTEN_MS = 12 * 3600 * 1000;
/** When the last set was logged, or null if none was. */
export const lastSetAt = (s: Session): number | null => s.exercises.flatMap((e) => e.sets).reduce<number | null>((max, x) => (x.done && x.completedAt !== null && x.completedAt > (max ?? 0) ? x.completedAt : max), null);
export const isForgotten = (s: Session, now: number): boolean => !s.finishing && now - Math.max(s.updatedAt, s.awakeAt ?? 0) >= FORGOTTEN_MS;

/** Where to go after logging a set: in a superset the next exercise with something left, else the next set here or further down. */
export function nextSet(s: Session, setId: string, superset: boolean): string | null {
  const holder = holderOf(s, setId);
  if (!holder) return null;
  const group = superset && holder.supersetGroup !== null ? s.exercises.filter((e) => e.supersetGroup === holder.supersetGroup) : [holder];
  const at = group.indexOf(holder);
  for (const e of [...group.slice(at + 1), ...group.slice(0, at + 1), ...s.exercises.slice(s.exercises.indexOf(holder) + 1)]) {
    const open = e.sets.find((x) => !x.done);
    if (open) return open.id;
  }
  return null;
}

/** The figures above a running workout, and how many sets are still open. */
export function sessionTotals(s: Session, options: TotalsOptions): Pick<Totals, 'volumeKg' | 'sets'> & { open: number } {
  const { volumeKg, sets } = workoutTotals(lifted(s), options);
  return { volumeKg, sets, open: s.exercises.reduce((n, e) => n + e.sets.filter((x) => !isLogged(x, e.type)).length, 0) };
}
