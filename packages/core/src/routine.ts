import { matchPrevious, setClass } from './previous.ts';
import { startSession, type NewSet } from './session.ts';
import type { ExerciseSnapshot, LoggedSet, RepRange, Session, SessionExercise, SetValues, Visibility, Workout } from './types.ts';

/** What a routine asks for. A set has a number of reps or a range, never both. */
export interface RoutineSet extends Omit<LoggedSet, 'rpe'> { range: RepRange | null }
export interface RoutineExercise {
  id: string;
  exerciseId: string;
  supersetGroup: number | null;
  /** Null follows the person's own rest for that exercise. */
  restSeconds: number | null;
  note: string;
  sets: RoutineSet[];
}
export interface Routine {
  id: string;
  folderId: string | null;
  title: string;
  notes: string;
  position: number;
  visibility: Visibility;
  exercises: RoutineExercise[];
}
export interface Folder { id: string; title: string; position: number; collapsed: boolean }

type Id = () => string;
type Targets = Omit<SetValues, 'rpe'>;

const targets = (s: Targets): Targets => ({ weight: s.weight, reps: s.reps, durationS: s.durationS, distance: s.distance, customMetric: s.customMetric });
const equal = (a: Targets, b: Targets): boolean =>
  a.reps === b.reps && a.durationS === b.durationS && a.customMetric === b.customMetric && a.weight?.kg === b.weight?.kg && a.distance?.m === b.distance?.m;
/** An exercise with a rep range keeps its values whatever was lifted (behaviour-rules.md, section 3). */
export const usesRange = (e: { sets: { range?: RepRange | null }[] }): boolean => e.sets.some((s) => !!s.range);
const alone = <T extends { supersetGroup: number | null }>(list: T[]): T[] =>
  list.map((e) => (e.supersetGroup !== null && list.filter((x) => x.supersetGroup === e.supersetGroup).length < 2 ? { ...e, supersetGroup: null } : e));

/**
 * The sets a workout starts with. The routine's own values come first; what it leaves open is filled in from last time.
 * With a range the reps are those of last time, and the range stays visible beside them.
 */
export function setsFromRoutine(sets: RoutineSet[], previous: LoggedSet[], id: Id): NewSet[] {
  const last = matchPrevious(sets, previous);
  return sets.map(({ type, range, ...own }, i): NewSet => {
    const before = last[i];
    return {
      id: id(), type, range,
      weight: own.weight ?? before?.weight ?? null,
      reps: own.reps ?? before?.reps ?? null,
      durationS: own.durationS ?? before?.durationS ?? null,
      distance: own.distance ?? before?.distance ?? null,
      customMetric: own.customMetric ?? before?.customMetric ?? null,
      target: own.weight !== null || own.reps !== null || own.durationS !== null || own.distance !== null || own.customMetric !== null,
    };
  });
}

/** Opens a routine in the editor, which is the same bench a workout is logged on. Exercises that are unknown here are left out. */
export function editRoutine(r: Routine, exerciseOf: (id: string) => ExerciseSnapshot | null, o: { at: number; timeZone: string }): Session {
  return {
    ...startSession({ id: r.id, title: r.title, at: o.at, timeZone: o.timeZone, routineId: r.id }),
    note: r.notes, visibility: r.visibility, folderId: r.folderId, awakeAt: o.at,
    exercises: r.exercises.flatMap((e): SessionExercise[] => {
      const known = exerciseOf(e.exerciseId);
      return known ? [{
        ...known, id: e.id, supersetGroup: e.supersetGroup, restSeconds: e.restSeconds, note: e.note,
        sets: e.sets.map((s) => ({ ...s, rpe: null, done: false, completedAt: null, target: false })),
      }] : [];
    }),
  };
}

/** What is kept of a set: a whole range, or one number when only one end was typed. */
export function repGoal({ reps, range }: { reps: number | null; range?: RepRange | null }): Pick<RoutineSet, 'reps' | 'range'> {
  // Nobody plans no reps at all.
  const [low, high] = [range?.min || null, range?.max || null];
  if (!range) return { reps: reps || null, range: null };
  if (low === null || high === null || low === high) return { reps: low ?? high, range: null };
  return { reps: null, range: { min: Math.min(low, high), max: Math.max(low, high) } };
}

/** The other way round, on Save. */
export function toRoutine(s: Session, o: { title: string; position: number }): Routine {
  return {
    id: s.id, folderId: s.folderId ?? null, title: o.title, notes: s.note.trim(), position: o.position, visibility: s.visibility ?? 'private',
    exercises: alone(s.exercises.map((e): RoutineExercise => ({
      id: e.id, exerciseId: e.exerciseId, supersetGroup: e.supersetGroup, restSeconds: e.restSeconds, note: e.note.trim(),
      sets: e.sets.map((x): RoutineSet => ({ id: x.id, type: x.type, ...targets(x), ...repGoal(x) })),
    }))),
  };
}

/** A workout that was done, as a routine to do again. */
export const routineFromWorkout = (w: Workout, id: Id): Routine => ({
  id: id(), folderId: null, title: w.title, notes: '', position: 0, visibility: 'private',
  exercises: w.exercises.map((e): RoutineExercise => ({
    id: id(), exerciseId: e.exerciseId, supersetGroup: e.supersetGroup, restSeconds: e.restSeconds, note: '',
    sets: e.sets.map((s): RoutineSet => ({ id: id(), type: s.type, ...targets(s), ...repGoal(s) })),
  })),
});

export const copyRoutine = (r: Routine, title: string, id: Id): Routine => ({
  ...r, id: id(), title, visibility: 'private',
  exercises: r.exercises.map((e) => ({ ...e, id: id(), sets: e.sets.map((s) => ({ ...s, id: id() })) })),
});

/** A set that was not ticked still belongs to the workout's plan, but its numbers were not lifted. */
type DoneSet = LoggedSet & { range?: RepRange | null; done?: boolean };
interface Done { exerciseId: string; supersetGroup: number | null; restSeconds: number | null; sets: DoneSet[] }
const lifted = (s: DoneSet | null | undefined): s is DoneSet => !!s && s.done !== false;

/** Pairs the exercises of two lists. The same exercise twice is paired in order. */
function pair<A extends { exerciseId: string }, B extends { exerciseId: string }>(list: A[], others: B[]): Map<A, B> {
  const left = [...others];
  return new Map(list.flatMap((a) => {
    const at = left.findIndex((b) => b.exerciseId === a.exerciseId);
    return at < 0 ? [] : [[a, left.splice(at, 1)[0]!] as const];
  }));
}

/**
 * How a finished workout differs from its routine. `structure` means other exercises, another order or another number of
 * sets, and is worth a question. `values` are weights and reps, which follow the switch on the save screen.
 */
export interface RoutineChanges {
  structure: boolean;
  values: boolean;
  /** What the question names. Sets are those of exercises that are in both. */
  exercises: { added: number; removed: number };
  sets: { added: number; removed: number };
}
export function routineChanges(r: Routine, done: Done[]): RoutineChanges {
  const structure = r.exercises.length !== done.length
    || r.exercises.some((e, i) => e.exerciseId !== done[i]?.exerciseId || e.sets.length !== done[i]?.sets.length);
  const both = pair(r.exercises, done);
  const more = [...both].map(([e, today]) => today.sets.length - e.sets.length);
  const after = routineAfter(r, done, { structure: false, values: true }, () => '');
  return {
    structure, values: after !== r,
    exercises: { added: done.length - both.size, removed: r.exercises.length - both.size },
    sets: { added: more.reduce((n, x) => n + Math.max(0, x), 0), removed: more.reduce((n, x) => n + Math.max(0, -x), 0) },
  };
}

/** The routine after a workout. The same object when nothing in it changes. */
export function routineAfter(r: Routine, done: Done[], what: { structure: boolean; values: boolean }, id: Id): Routine {
  if (!what.structure) {
    if (!what.values) return r;
    const now = pair(r.exercises, done);
    let changed = false;
    const exercises = r.exercises.map((e) => {
      const today = now.get(e);
      if (!today || usesRange(e)) return e;
      const match = matchPrevious(e.sets, today.sets);
      if (e.sets.every((s, i) => { const m = match[i]; return !lifted(m) || equal(s, m); })) return e;
      changed = true;
      return { ...e, sets: e.sets.map((s, i) => { const m = match[i]; return lifted(m) ? { ...s, ...targets(m) } : s; }) };
    });
    return changed ? { ...r, exercises } : r;
  }
  const old = pair(done, r.exercises);
  return {
    ...r,
    exercises: alone(done.map((e): RoutineExercise => {
      const was = old.get(e);
      const before = matchPrevious(e.sets, was?.sets ?? []);
      const range = usesRange(e) || (!!was && usesRange(was));
      return {
        id: was?.id ?? id(), exerciseId: e.exerciseId, supersetGroup: e.supersetGroup, restSeconds: was ? was.restSeconds : e.restSeconds, note: was?.note ?? '',
        sets: e.sets.map((s, i): RoutineSet => {
          const kept = before[i];
          // What the routine asked for stays where it has a range, or where its values are not to be touched.
          if (kept && (range || !what.values || !lifted(s))) return { ...kept, type: s.type };
          return { id: kept?.id ?? id(), type: s.type, ...targets(s), ...repGoal(s) };
        }),
      };
    })),
  };
}

/** Seconds one set takes to do, and to get to the next exercise. Rough on purpose: it is shown as "about". */
const SET_S = 40;
const MOVE_S = 60;

/** How long a routine takes, for one that was never done. */
export function estimateS(exercises: { restSeconds: number | null; sets: { type: LoggedSet['type']; durationS: number | null }[] }[], restSeconds: number): number {
  return exercises.reduce((sum, e) => sum + MOVE_S + e.sets.reduce((n, s, i) => {
    // A drop set follows at once, and after the last set the walk to the next exercise is the rest.
    const next = e.sets[i + 1];
    return n + (s.durationS ?? SET_S) + (next && setClass(next.type) !== 'drop' ? e.restSeconds ?? restSeconds : 0);
  }, 0), 0);
}

/** The middle of what was measured, so one forgotten workout does not count. */
export function usualS(durations: number[]): number | null {
  const sorted = [...durations].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return !sorted.length ? null : sorted.length % 2 ? sorted[mid]! : Math.round((sorted[mid - 1]! + sorted[mid]!) / 2);
}

/** Puts one item at a place and numbers the list again. Returns only the items whose number changed, so only those are sent. */
export function reorder<T extends { id: string; position: number }>(list: T[], id: string, to: number): T[] {
  const item = list.find((x) => x.id === id);
  if (!item) return [];
  const rest = list.filter((x) => x !== item);
  rest.splice(Math.max(0, Math.min(rest.length, to)), 0, item);
  return rest.flatMap((x, position) => (x.position === position ? [] : [{ ...x, position }]));
}
