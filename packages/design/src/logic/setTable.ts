import type { ExerciseType, LoadEntry } from '@log/core';
import type { StringKey, Vars } from '../strings';

export type { ExerciseType, LoadEntry };
export type FieldKey = 'weight' | 'reps' | 'rpe' | 'time' | 'distance' | 'count';

export interface Column {
  key: FieldKey;
  /** Heading: a translated string, or the bare unit. */
  heading: { key: StringKey; vars?: Vars } | { text: string };
  width: number;
}

export interface ColumnOptions {
  weightUnit: 'kg' | 'lb';
  distanceUnit: 'km' | 'mi' | 'm' | 'yd';
  loadEntry?: LoadEntry;
  rpe?: boolean;
  metric?: 'steps' | 'floors';
  /** Reps may be a range, which needs more room. */
  ranges?: boolean;
}

const W = { weight: 88, reps: 60, range: 92, rpe: 46, time: 108, distance: 92, count: 92 } as const;

/** The fields each exercise type logs, in the order the keypad walks through them. */
export function columnsFor(type: ExerciseType, o: ColumnOptions): Column[] {
  const unit = o.weightUnit;
  const weight: Column = {
    key: 'weight',
    width: W.weight,
    heading:
      type === 'bodyweight_plus' ? { key: 'set.added', vars: { unit } }
      : type === 'bodyweight_minus' ? { key: 'set.assist', vars: { unit } }
      : o.loadEntry === 'per_side' ? { key: 'set.perHand', vars: { unit } }
      : { text: unit },
  };
  const reps: Column = { key: 'reps', width: o.ranges ? W.range : W.reps, heading: { key: 'set.reps' } };
  const time: Column = { key: 'time', width: W.time, heading: { key: 'set.time' } };
  const distance: Column = { key: 'distance', width: W.distance, heading: { text: o.distanceUnit } };
  const rpe: Column[] = o.rpe ? [{ key: 'rpe', width: W.rpe, heading: { key: 'set.rpe' } }] : [];
  switch (type) {
    case 'weight_reps':
    case 'bodyweight_plus':
    case 'bodyweight_minus': return [weight, reps, ...rpe];
    case 'reps_only': return [reps, ...rpe];
    case 'duration': return [time];
    case 'weight_duration': return [weight, time];
    case 'distance_duration': return [distance, time];
    case 'weight_distance': return [weight, distance];
    case 'custom_metric':
      return [{ key: 'count', width: W.count, heading: { key: o.metric === 'floors' ? 'set.floors' : 'set.steps' } }, time];
  }
}

export const MARK_WIDTH = 44;
export const TICK_WIDTH = 56;
export const WATCH_WIDTH = 44;
export const LAST_MIN = 64;
/** Figures in the table stop growing here. Above it the table turns into blocks. */
export const TABLE_MAX_SCALE = 1.35;

export interface TableLayout {
  /** `table`: one line per set, in the order set, last time, values, tick. `under`: last time moves below the figures. `blocks`: one block per set. */
  mode: 'table' | 'under' | 'blocks';
  scale: number;
  widths: number[];
}

/** Chooses the set table's layout from the space there is, never from the device. */
export function tableLayout(available: number, columns: Column[], fontScale: number, { tick = true, watch = false }: { tick?: boolean; watch?: boolean } = {}): TableLayout {
  const scale = Math.min(Math.max(fontScale, 1), TABLE_MAX_SCALE);
  const widths = columns.map((col) => Math.round(col.width * scale));
  const left = available - MARK_WIDTH - (tick ? TICK_WIDTH : 0) - (watch ? WATCH_WIDTH : 0) - widths.reduce((a, b) => a + b, 0);
  if (fontScale >= 1.5 || left < 0) return { mode: 'blocks', scale: 1, widths: [] };
  return { mode: left >= LAST_MIN * scale ? 'table' : 'under', scale, widths };
}
