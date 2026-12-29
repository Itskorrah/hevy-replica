import { isImprovement, recordEvents, type RecordKind, type Session, type SessionExercise } from '@log/core';
import { createContext, useContext, useSyncExternalStore } from 'react';
import { settings } from '../../lib/boot';
import { format, live, past, planned, sessionsOf } from '../../lib/data';
import { findSet, setEditor, type Editor } from '../../lib/editor';
import type { SessionStore } from '../../lib/session';
import { playRecord, playTick, vibrate } from '../../lib/sounds';

/**
 * Where a workout is worked on. The same screen logs the running one, changes an earlier one and plans a routine; each
 * has its own store and its own keypad, so looking up last week never disturbs today.
 */
export interface Desk { kind: 'live' | 'past' | 'routine'; live: SessionStore; editor: Editor }

const desk = (kind: Desk['kind'], store: SessionStore): Desk => ({
  kind, live: store, editor: setEditor({ live: store, format: format.get, follow: () => settings.get().laterSetsFollow, rpe: () => kind !== 'routine' && settings.get().showRpe, plan: kind === 'routine' }),
});
export const desks: Record<Desk['kind'], Desk> = { live: desk('live', live), past: desk('past', past), routine: desk('routine', planned) };

const Context = createContext<Desk>(desks.live);
export const DeskProvider = Context.Provider;
export const useDesk = () => useContext(Context);
export const useSession = () => { const { live: store } = useDesk(); return useSyncExternalStore(store.subscribe, store.get); };
export const useEdit = () => { const { editor } = useDesk(); return useSyncExternalStore(editor.subscribe, editor.get); };

/** Which logged sets are records right now, and of what kind. */
export function liveRecords(e: SessionExercise, session: Pick<Session, 'id' | 'startedAt'>, bodyWeightKg: number | null): Map<string, RecordKind> {
  // An earlier workout being changed is in the history already, as it was.
  const others = sessionsOf(e.exerciseId).filter((s) => s.workoutId !== session.id);
  const sets = e.sets.filter((s) => s.done);
  const found = new Map<string, RecordKind>();
  if (!others.length || !sets.length) return found;
  const here = { workoutId: session.id, achievedAt: session.startedAt, bodyWeightKg, loadEntry: e.loadEntry, sets };
  const at = others.findLastIndex((s) => s.achievedAt <= session.startedAt) + 1;
  for (const r of recordEvents([...others.slice(0, at), here, ...others.slice(at)], e, { countWarmups: settings.get().countWarmups })) {
    if (r.workoutId === session.id && r.setId && isImprovement(r) && !found.has(r.setId)) found.set(r.setId, r.kind);
  }
  return found;
}

/** Ticks a set, or takes the tick back. Tells which record it broke, if any. */
export function tickSet({ live: store, editor }: Desk, setId: string, bodyWeightKg: number | null): { logged: boolean; record?: { kind: RecordKind; name: string } } {
  // Its time is what the stopwatch shows.
  if (store.get().session?.watch?.setId === setId) store.send({ type: 'stop_watch' });
  if (editor.tick(setId) !== 'logged') return { logged: false };
  const { session } = store.get();
  const hit = findSet(session, setId);
  const kind = session && hit && settings.get().livePrBanner ? liveRecords(hit.exercise, session, bodyWeightKg).get(setId) : undefined;
  return { logged: true, record: hit && kind ? { kind, name: hit.exercise.name } : undefined };
}

/** What a logged set feels and sounds like. */
export function feedback(record: boolean): void {
  vibrate(record ? 'record' : 'tick');
  if (record) playRecord();
  else playTick();
}
