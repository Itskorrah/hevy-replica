import {
  addDays, distance, parseDecimal, shownDistance, shownKg, shownWeight, weight,
  type DistanceUnit, type ExerciseType, type RecordKind, type RepRange, type SetValues, type ValueField, type WeightUnit,
} from '@log/core';
import { t, type TextKey } from './i18n';

/** Fields as the set table names them. */
export type FieldKey = 'weight' | 'reps' | 'rpe' | 'time' | 'distance' | 'count';
/** A set of a routine can ask for a range instead of a number. */
type Planned = SetValues & { range?: RepRange | null };
export const STORED: Record<Exclude<FieldKey, 'rpe'>, ValueField> = { weight: 'weight', reps: 'reps', time: 'durationS', distance: 'distance', count: 'customMetric' };
export const FIELD: Record<ValueField, Exclude<FieldKey, 'rpe'>> = { weight: 'weight', reps: 'reps', durationS: 'time', distance: 'distance', customMetric: 'count' };

export interface Region { locale: string; decimal: '.' | ','; group: string; clock24: boolean; weightUnit: WeightUnit; distanceUnit: 'km' | 'mi' }
export type Format = ReturnType<typeof formatter>;

const clock = (total: number) => {
  const s = Math.max(0, Math.round(total));
  const two = (n: number) => String(n).padStart(2, '0');
  const h = Math.floor(s / 3600);
  return h ? `${h}:${two(Math.floor((s % 3600) / 60))}:${two(s % 60)}` : `${Math.floor(s / 60)}:${two(s % 60)}`;
};

/** Numbers and dates as the person's region writes them, in the units they chose. */
export function formatter({ locale, decimal, group, clock24, weightUnit, distanceUnit }: Region) {
  // The phone's own separators: an English app in Lithuania still writes 82,5.
  const big = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, group);
  /** For typed values: no grouping, because the same text goes into the keypad. */
  const plain = (n: number) => String(n).replace('.', decimal);
  const days = new Intl.DateTimeFormat(locale, { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' });
  const oldDays = new Intl.DateTimeFormat(locale, { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' });
  const longDays = new Intl.DateTimeFormat(locale, { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' });
  const shortDays = new Intl.DateTimeFormat(locale, { timeZone: 'UTC', day: 'numeric', month: 'short' });

  /** Carries are measured in metres or yards, runs in kilometres or miles. */
  const distanceUnitFor = (type: ExerciseType): Exclude<DistanceUnit, 'ft'> => (type === 'weight_distance' ? (distanceUnit === 'mi' ? 'yd' : 'm') : distanceUnit);

  /** The number of one field, with a point. Empty when there is none. */
  const raw = (set: SetValues, key: FieldKey, type: ExerciseType): string => {
    const n =
      key === 'weight' ? set.weight && shownWeight(set.weight, weightUnit)
      : key === 'distance' ? set.distance && shownDistance(set.distance, distanceUnitFor(type))
      : key === 'rpe' ? set.rpe : set[STORED[key]] as number | null;
    return n === null ? '' : String(n);
  };
  const goal = ({ min, max }: RepRange): string | null => (min === null && max === null ? null : `${min ?? ''}–${max ?? ''}`);
  const cell = (set: Planned, key: FieldKey, type: ExerciseType): string | null => {
    if (key === 'reps' && set.range && set.reps === null) return goal(set.range);
    const text = raw(set, key, type);
    return text === '' ? null : key === 'time' ? clock(Number(text)) : text.replace('.', decimal);
  };
  const spokenTime = (s: number) => {
    const [h, m, rest] = [Math.floor(s / 3600), Math.floor((s % 3600) / 60), Math.round(s % 60)];
    return [h && t('say.hours', { count: h }), m && t('say.minutes', { count: m }), (rest || s < 60) && t('say.seconds', { count: rest })].filter(Boolean).join(' ');
  };
  const spokenGoal = ({ min, max }: RepRange) => t('say.range', { from: min ?? '…', to: max ?? '…' });
  const spoken = (set: Planned, key: FieldKey, type: ExerciseType): string | undefined => {
    const text = cell(set, key, type);
    if (text === null) return undefined;
    if (key === 'time') return spokenTime(set.durationS ?? 0);
    if (key === 'weight') return t(`say.${weightUnit}`, { n: text });
    if (key === 'reps' && set.range && set.reps === null) return spokenGoal(set.range);
    if (key === 'reps') return t('say.reps', { count: set.reps ?? 0 });
    if (key === 'distance') return t(`say.${distanceUnitFor(type)}`, { n: text });
    return text;
  };
  const totalKg = (kg: number) => `${big(shownKg(kg, weightUnit))} ${weightUnit}`;
  const oneKg = (kg: number) => `${plain(shownKg(kg, weightUnit))} ${weightUnit}`;

  return {
    weightUnit, decimal, distanceUnitFor, raw, cell, spoken, goal, clock, totalKg, oneKg, plain, spokenTime,
    whole: big, count: (n: number) => plain(Math.round(n * 10) / 10),
    /** Digits on the keypad back to a stored value. An empty field clears it. */
    parse(key: Exclude<FieldKey, 'rpe'>, text: string, type: ExerciseType): Partial<SetValues> {
      const n = parseDecimal(text);
      if (key === 'weight') return { weight: n === null ? null : weight(n, weightUnit) };
      if (key === 'distance') return { distance: n === null ? null : distance(n, distanceUnitFor(type)) };
      return { [STORED[key]]: n === null ? null : Math.round(n) };
    },
    /** One set in as few characters as it takes: "82.5 × 8". */
    set(set: SetValues, type: ExerciseType): string {
      const [w, r, d, m, n] = (['weight', 'reps', 'time', 'distance', 'count'] as const).map((k) => cell(set, k, type));
      const pair = (a: string | null | undefined, b: string | null | undefined, by = ' × ') => [a, b].filter(Boolean).join(by) || '–';
      switch (type) {
        case 'weight_reps': return pair(w, r);
        case 'reps_only': return r ?? '–';
        case 'bodyweight_plus': return pair(w && set.weight?.entered ? `+${w}` : null, r);
        case 'bodyweight_minus': return pair(w && set.weight?.entered ? `−${w}` : null, r);
        case 'duration': return d ?? '–';
        case 'weight_duration': return pair(w, d);
        case 'distance_duration': return pair(m && `${m} ${distanceUnitFor(type)}`, d, ' · ');
        case 'weight_distance': return pair(w, m && `${m} ${distanceUnitFor(type)}`);
        case 'custom_metric': return pair(n, d, ' · ');
      }
    },
    spokenSet: (set: SetValues, type: ExerciseType): string =>
      (['weight', 'reps', 'distance', 'count', 'time'] as const).map((k) => spoken(set, k, type)).filter(Boolean).join(', '),
    /** "58 min", "1 h 12 min". */
    length(seconds: number): string {
      const minutes = Math.max(1, Math.round(seconds / 60));
      const h = Math.floor(minutes / 60);
      return h ? [t('time.h', { n: h }), minutes % 60 && t('time.min', { n: minutes % 60 })].filter(Boolean).join(' ') : t('time.min', { n: minutes });
    },
    record(kind: RecordKind, value: number): string {
      switch (kind) {
        case 'heaviest_weight': return oneKg(value);
        // An estimate: more than one decimal would pretend to know.
        case 'best_e1rm': return `${plain(Math.round(shownKg(value, weightUnit) * 10) / 10)} ${weightUnit}`;
        case 'best_set_volume': case 'best_session_volume': return totalKg(value);
        case 'most_reps_set': case 'most_reps_session': return t('unit.reps', { count: value });
        case 'longest_time': return clock(value);
        case 'longest_distance': return value < 1000 && distanceUnit === 'km' ? `${big(value)} m` : `${plain(shownDistance(distance(value, 'm'), distanceUnit))} ${distanceUnit}`;
        case 'best_pace': return `${clock(distanceUnit === 'mi' ? value * 1.609344 : value)} /${distanceUnit}`;
      }
    },
    /** The day it was where the person trained. */
    day(date: string, today: string): string {
      if (date === today) return t('day.today');
      if (date === addDays(today, -1)) return t('day.yesterday');
      return (date.slice(0, 4) === today.slice(0, 4) ? days : oldDays).format(new Date(`${date}T00:00:00Z`));
    },
    /** With the year, for a date far away. */
    date: (date: string) => longDays.format(new Date(`${date}T00:00:00Z`)),
    shortDay: (date: string) => shortDays.format(new Date(`${date}T00:00:00Z`)),
    time(at: number, timeZone: string): string {
      const how = { hour: 'numeric', minute: '2-digit', hourCycle: clock24 ? 'h23' : 'h12' } as const;
      try {
        return new Intl.DateTimeFormat(locale, { ...how, timeZone }).format(at);
      } catch {
        // A zone this phone does not know.
        return new Intl.DateTimeFormat(locale, how).format(at);
      }
    },
  };
}

export const recordName = (kind: RecordKind): string => t(`record.${kind}` as TextKey);
/** Short enough for the "Last" column. */
export const recordTag = (kind: RecordKind): string => t(`record.${kind}.short` as TextKey);
