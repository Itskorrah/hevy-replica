import { estimatedOneRepMax } from './e1rm.ts';
import type { ExerciseType, LoadEntry, LoggedSet, Weight } from './types.ts';
import { counts, setVolume, type VolumeExercise } from './volume.ts';

export type RecordKind =
  | 'heaviest_weight' | 'best_e1rm' | 'best_set_volume' | 'best_session_volume'
  | 'most_reps_set' | 'most_reps_session' | 'longest_time' | 'longest_distance' | 'best_pace';

/**
 * behaviour-rules.md, section 9. The original lists none for weight and short distance; ours tracks weight
 * and distance. For cardio, "best time" means the fastest pace.
 */
const KINDS: Record<ExerciseType, RecordKind[]> = {
  weight_reps: ['heaviest_weight', 'best_e1rm', 'best_set_volume', 'best_session_volume'],
  reps_only: ['most_reps_set', 'most_reps_session'],
  bodyweight_minus: ['most_reps_set', 'most_reps_session'],
  bodyweight_plus: ['heaviest_weight', 'best_set_volume'],
  duration: ['longest_time'],
  weight_duration: ['heaviest_weight', 'longest_time'],
  distance_duration: ['longest_distance', 'longest_time', 'best_pace'],
  weight_distance: ['heaviest_weight', 'longest_distance'],
  custom_metric: ['longest_time'],
};
export const recordKinds = (type: ExerciseType): RecordKind[] => KINDS[type];

/** The exercise as it is now. `loadEntry` decides which typed weights can be compared. */
export type RecordExercise = VolumeExercise;

/** One workout's sets of one exercise. */
export interface RecordHistory {
  workoutId: string;
  achievedAt: number;
  bodyWeightKg: number | null;
  loadEntry: LoadEntry;
  sets: LoggedSet[];
}

export interface RecordEvent {
  kind: RecordKind;
  /** Kilograms, reps, seconds, metres, or seconds per kilometre for pace. */
  value: number;
  previous: number | null;
  workoutId: string;
  setId: string | null;
  achievedAt: number;
  current: boolean;
}

/** A first time sets the mark; only beating it earns gold. */
export const isImprovement = (event: RecordEvent): boolean => event.previous !== null;

export const lowerIsBetter = (kind: RecordKind): boolean => kind === 'best_pace';

interface Best { value: number; setId: string | null }

/** One session's candidate for a kind, or null. Ties inside a session go to the earlier set. */
function candidate(kind: RecordKind, sets: (LoggedSet & { from: RecordHistory })[], ex: RecordExercise): Best | null {
  if (kind === 'best_session_volume' || kind === 'most_reps_session') {
    const total = sets.reduce((sum, s) => sum + (kind === 'most_reps_session' ? (s.reps ?? 0) : setVolume(s, { ...ex, loadEntry: s.from.loadEntry }, s.from)), 0);
    return total > 0 ? { value: total, setId: null } : null;
  }
  let best: Best | null = null;
  for (const s of sets) {
    const lifted = (s.reps ?? 0) > 0 || ex.type === 'weight_duration' || ex.type === 'weight_distance';
    // One dumbbell and two are different numbers for the same lift, so only the same meaning is compared.
    const comparable = lifted && s.from.loadEntry === ex.loadEntry && s.weight ? s.weight.kg : null;
    const value =
      kind === 'heaviest_weight' ? comparable
      : kind === 'best_e1rm' ? (comparable === null ? null : estimatedOneRepMax(comparable, s.reps ?? 0))
      : kind === 'best_set_volume' ? setVolume(s, { ...ex, loadEntry: s.from.loadEntry }, s.from)
      : kind === 'most_reps_set' ? s.reps
      : kind === 'longest_time' ? s.durationS
      : kind === 'longest_distance' ? (s.distance?.m ?? null)
      : s.durationS && s.distance?.m ? s.durationS / (s.distance.m / 1000) : null;
    if (value === null || value === undefined || !(value > 0)) continue;
    if (!best || (lowerIsBetter(kind) ? value < best.value : value > best.value)) best = { value, setId: s.id };
  }
  return best;
}

/** Groups by workout, oldest first, so an exercise done twice in one session counts as one. */
function sessions(history: RecordHistory[], countWarmups: boolean) {
  const byWorkout = new Map<string, { workoutId: string; achievedAt: number; sets: (LoggedSet & { from: RecordHistory })[] }>();
  for (const entry of history) {
    const session = byWorkout.get(entry.workoutId) ?? { workoutId: entry.workoutId, achievedAt: entry.achievedAt, sets: [] };
    for (const set of entry.sets) if (counts(set, countWarmups)) session.sets.push({ ...set, from: entry });
    byWorkout.set(entry.workoutId, session);
  }
  return [...byWorkout.values()].sort((a, b) => a.achievedAt - b.achievedAt || a.workoutId.localeCompare(b.workoutId));
}

export interface SessionBests { workoutId: string; achievedAt: number; values: Partial<Record<RecordKind, number>> }

/** The best of every workout, oldest first. The points of an exercise's graphs. */
export function sessionBests(history: RecordHistory[], ex: RecordExercise, { countWarmups }: { countWarmups: boolean }): SessionBests[] {
  return sessions(history, countWarmups).map(({ workoutId, achievedAt, sets }) => ({
    workoutId, achievedAt,
    values: Object.fromEntries(recordKinds(ex.type).flatMap((kind) => {
      const best = candidate(kind, sets, ex);
      return best ? [[kind, best.value]] : [];
    })),
  }));
}

/** Goes through the history in time order. Each new best makes one event; the last one is current. */
export function recordEvents(history: RecordHistory[], ex: RecordExercise, { countWarmups }: { countWarmups: boolean }): RecordEvent[] {
  const events: RecordEvent[] = [];
  const latest = new Map<RecordKind, RecordEvent>();
  for (const session of sessions(history, countWarmups)) {
    for (const kind of recordKinds(ex.type)) {
      const found = candidate(kind, session.sets, ex);
      if (!found) continue;
      const before = latest.get(kind);
      if (before && !(lowerIsBetter(kind) ? found.value < before.value - 1e-9 : found.value > before.value + 1e-9)) continue;
      const event: RecordEvent = { kind, value: found.value, previous: before?.value ?? null, workoutId: session.workoutId, setId: found.setId, achievedAt: session.achievedAt, current: true };
      if (before) before.current = false;
      latest.set(kind, event);
      events.push(event);
    }
  }
  return events;
}

export interface RepRecord { reps: number; weight: Weight; workoutId: string; achievedAt: number }

/** The heaviest weight for each rep count. A table on the exercise page; no banner, no medal. */
export function repRecords(history: RecordHistory[], ex: RecordExercise, { countWarmups }: { countWarmups: boolean }): RepRecord[] {
  if (!recordKinds(ex.type).includes('heaviest_weight')) return [];
  const rows = new Map<number, RepRecord>();
  for (const session of sessions(history, countWarmups)) {
    for (const s of session.sets) {
      if (!s.reps || !s.weight || s.from.loadEntry !== ex.loadEntry) continue;
      const row = rows.get(s.reps);
      if (!row || s.weight.kg > row.weight.kg) rows.set(s.reps, { reps: s.reps, weight: s.weight, workoutId: session.workoutId, achievedAt: session.achievedAt });
    }
  }
  return [...rows.values()].sort((a, b) => a.reps - b.reps);
}
