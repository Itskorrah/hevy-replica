import { fieldToFix, wrongFields, type LoggedSet, type RepRange, type Session, type SessionExercise, type SessionSet, type SetValues } from '@log/core';
import { digitsToSeconds, pressKey, secondsToDigits, type Entry, type Key } from '@log/design/keypad';
import { columnsFor } from '@log/design/table';
import { FIELD, type FieldKey, type Format } from './format';
import type { sessionStore } from './session';

type Live = ReturnType<typeof sessionStore>;
type Typed = Exclude<FieldKey, 'rpe'>;
/** A range is typed as two numbers: `reps` is its lower end and `repsTo` its upper one. */
export type EditField = FieldKey | 'repsTo';

/** The keypad and the field it is filling. */
export interface Edit {
  exerciseId: string;
  setId: string;
  field: EditField;
  entry: Entry;
  touched: boolean;
  /** What the set held when typing began: sets below follow it only from there. */
  from: Partial<SetValues> & { range?: RepRange | null };
}
interface Options { live: Live; format: () => Format; follow: () => boolean; rpe: () => boolean; /** A routine: reps may be a range. */ plan?: boolean; delay?: number }

export function findSet(session: Session | null, setId: string): { exercise: SessionExercise; set: SessionSet } | null {
  for (const exercise of session?.exercises ?? []) {
    const set = exercise.sets.find((s) => s.id === setId);
    if (set) return { exercise, set };
  }
  return null;
}

/**
 * Typing into sets. Half-typed numbers are stored a moment after the last key, so even a flat battery costs at most
 * the last digits; closing the field, logging the set or leaving the app stores them at once.
 */
export function setEditor({ live, format, follow, rpe, plan = false, delay = 300 }: Options) {
  let edit: Edit | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const listeners = new Set<() => void>();
  const show = (next: Edit | null) => {
    edit = next;
    listeners.forEach((l) => l());
  };

  const end = (field: EditField) => (field === 'repsTo' ? 'max' : 'min');
  const ranged = (set: SessionSet, field: EditField) => (plan && (field === 'reps' || field === 'repsTo') ? set.range ?? null : null);
  const values = (e: Edit): Edit['from'] | null => {
    const hit = findSet(live.get().session, e.setId);
    if (!hit || e.field === 'rpe') return null;
    const range = ranged(hit.set, e.field);
    if (range) return { range: { ...range, [end(e.field)]: e.entry.text === '' ? null : Number(e.entry.text) } };
    if (e.field === 'repsTo') return null;
    const text = e.field === 'time' ? String(digitsToSeconds(e.entry.text)) : e.entry.text;
    return format().parse(e.field, e.entry.text === '' ? '' : text, hit.exercise.type);
  };
  const store = (final: boolean): boolean => {
    clearTimeout(timer);
    if (!edit?.touched) return true;
    const typed = values(edit);
    if (!typed) return true;
    const stored = live.send({ type: 'edit_set', setId: edit.setId, values: typed, follow: final && follow(), from: edit.from });
    if (final && stored) edit = { ...edit, touched: false };
    return stored;
  };
  const entryFor = (set: SessionSet, field: EditField, exercise: SessionExercise): Entry => {
    const range = ranged(set, field);
    if (range || field === 'repsTo') return { text: String(range?.[end(field)] ?? ''), fresh: true };
    const text = format().raw(set, field, exercise.type);
    return { text: field === 'time' && text !== '' ? secondsToDigits(Number(text)) : text, fresh: true };
  };
  const open = (setId: string, field: EditField) => {
    store(true);
    const hit = findSet(live.get().session, setId);
    if (hit) show({ exerciseId: hit.exercise.id, setId, field, entry: entryFor(hit.set, field, hit.exercise), touched: false, from: hit.set });
  };
  const fieldsOf = (exercise: SessionExercise, set: SessionSet): EditField[] =>
    columnsFor(exercise.type, { weightUnit: 'kg', distanceUnit: 'km', rpe: rpe() }).flatMap((c): EditField[] => (ranged(set, c.key) ? ['reps', 'repsTo'] : [c.key]));
  const close = () => {
    store(true);
    show(null);
  };

  return {
    get: () => edit,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    open, close,
    /** Stores what is typed and keeps typing. For when the app goes to the background. */
    flush: () => void store(false),
    press(key: Key) {
      if (!edit || edit.field === 'rpe') return;
      show({ ...edit, entry: pressKey(edit.field === 'repsTo' ? 'reps' : edit.field, edit.entry, key), touched: true });
      clearTimeout(timer);
      timer = setTimeout(() => store(false), delay);
    },
    rate(value: number | null) {
      if (edit) live.send({ type: 'edit_set', setId: edit.setId, values: { rpe: value }, follow: false });
    },
    /** Takes over the numbers of an earlier set. */
    fill(from: LoggedSet) {
      if (!edit) return;
      const { setId, field } = edit;
      const { weight, reps, durationS, distance, customMetric } = from;
      clearTimeout(timer);
      live.send({ type: 'edit_set', setId, values: { weight, reps, durationS, distance, customMetric }, follow: follow(), from: edit.from });
      edit = null;
      open(setId, field);
    },
    /** The field after this one, or null on the last. */
    after(e: Edit): EditField | null {
      const hit = findSet(live.get().session, e.setId);
      const fields = hit ? fieldsOf(hit.exercise, hit.set) : [];
      return fields[fields.indexOf(e.field) + 1] ?? null;
    },
    /** Logs a set, or takes that back. A set that is not complete opens where something is missing. */
    tick(setId: string): 'logged' | 'open' | 'fix' | 'failed' {
      if (!store(true)) return 'failed';
      const hit = findSet(live.get().session, setId);
      if (!hit) return 'failed';
      if (hit.set.done) return live.send({ type: 'uncomplete_set', setId }) ? 'open' : 'failed';
      const fix = fieldToFix(hit.set, hit.exercise.type);
      if (fix) {
        open(setId, FIELD[fix]);
        return 'fix';
      }
      if (!live.send({ type: 'complete_set', setId })) return 'failed';
      show(null);
      return 'logged';
    },
  };
}
export type Editor = ReturnType<typeof setEditor>;

/** The fields that hold a value nobody lifts. */
export const invalidFields = (set: SessionSet): Typed[] => wrongFields(set).map((f) => FIELD[f]);
