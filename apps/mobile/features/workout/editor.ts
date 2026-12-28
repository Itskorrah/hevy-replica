import { isImprovement, recordEvents, type RecordKind, type Session, type SessionExercise } from '@log/core';
import { settings } from '../../lib/boot';
import { format, live, sessionsOf } from '../../lib/data';
import { findSet, setEditor } from '../../lib/editor';

/** The keypad of the running workout. One for the whole app, so leaving the screen loses nothing. */
export const editor = setEditor({ live, format: format.get, follow: () => settings.get().laterSetsFollow, rpe: () => settings.get().showRpe });

/** Which logged sets are records right now, and of what kind. */
export function liveRecords(e: SessionExercise, session: Pick<Session, 'id' | 'startedAt'>, bodyWeightKg: number | null): Map<string, RecordKind> {
  const past = sessionsOf(e.exerciseId);
  const sets = e.sets.filter((s) => s.done);
  const found = new Map<string, RecordKind>();
  if (!past.length || !sets.length) return found;
  const history = [...past, { workoutId: session.id, achievedAt: Math.max(session.startedAt, (past.at(-1)?.achievedAt ?? 0) + 1), bodyWeightKg, loadEntry: e.loadEntry, sets }];
  for (const r of recordEvents(history, e, { countWarmups: settings.get().countWarmups })) {
    if (r.workoutId === session.id && r.setId && isImprovement(r) && !found.has(r.setId)) found.set(r.setId, r.kind);
  }
  return found;
}

/** Ticks a set, or takes the tick back. Tells which record it broke, if any. */
export function tickSet(setId: string, bodyWeightKg: number | null): { logged: boolean; record?: { kind: RecordKind; name: string } } {
  if (editor.tick(setId) !== 'logged') return { logged: false };
  const { session } = live.get();
  const hit = findSet(session, setId);
  const kind = session && hit && settings.get().livePrBanner ? liveRecords(hit.exercise, session, bodyWeightKg).get(setId) : undefined;
  return { logged: true, record: hit && kind ? { kind, name: hit.exercise.name } : undefined };
}
