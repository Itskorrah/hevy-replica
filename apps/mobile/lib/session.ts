import { apply, startSession, type Command, type Session, type Workout } from '@log/core';
import { atomically, type Store } from '../db/client';
import { clearSession, loadSession, saveSession, type Slot } from '../db/session';
import { saveWorkout } from '../db/workouts';

/** A command without its time, which is added when it is sent. */
export type Action = Command extends infer C ? (C extends Command ? Omit<C, 'at'> : never) : never;

export interface Live {
  session: Session | null;
  /** The last change did not reach the disk, so it is not shown either. */
  failed: boolean;
}

export type SessionStore = ReturnType<typeof sessionStore>;

/**
 * A workout being logged, or an earlier one being changed. Every change is on disk before anything on the screen says it happened, so what you see
 * is always what survives the app being killed.
 */
export function sessionStore(open: () => Store, slot: Slot = 'current') {
  let live: Live | null = null;
  const listeners = new Set<() => void>();
  let trace: ((step: 'before' | 'after', session: Session | null, saved: string | null) => void) | undefined;
  const get = (): Live => (live ??= { session: loadSession(open(), slot), failed: false });
  const show = (next: Live) => {
    live = next;
    listeners.forEach((l) => l());
  };
  /** Runs the write, then shows its result. When it fails, the screen keeps what is really stored. */
  const store = (write: () => void, session: Session | null, saved: string | null = null): boolean => {
    try {
      trace?.('before', session, saved);
      write();
    } catch (error) {
      console.error(error);
      show({ session: get().session, failed: true });
      return false;
    }
    // Before the screen shows it, so everything shown is in the journal.
    trace?.('after', session, saved);
    show({ session, failed: false });
    return true;
  };
  return {
    get,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    /** Starts a workout. Does nothing while one is running: that one has to be finished or discarded first. */
    begin(o: { title: string; timeZone: string; routineId?: string | null }): boolean {
      if (get().session) return false;
      const session = startSession({ ...o, id: open().id(), at: open().now() });
      return store(() => saveSession(open(), session, slot), session);
    },
    /** Opens an earlier workout. Unsaved changes to another one are gone: the screen asks before that. */
    load: (session: Session): boolean => store(() => saveSession(open(), session, slot), session),
    /** True when the change is stored, or was already true. */
    send(action: Action): boolean {
      const { session } = get();
      if (!session) return false;
      const next = apply(session, { ...action, at: open().now() } as Command);
      return next === session || store(() => saveSession(open(), next, slot), next);
    },
    discard: (): boolean => store(() => clearSession(open(), slot), null),
    /** The finished workout is written and the running one removed in one step: there is never both or neither. */
    complete(workout: Workout, { source, also }: { source?: 'phone' | 'manual'; /** Written with it, such as the routine it changed. */ also?: () => void } = {}): boolean {
      const { session } = get();
      if (!session) return false;
      const completedAt = Object.fromEntries(session.exercises.flatMap((e) => e.sets).flatMap((s) => (s.completedAt === null ? [] : [[s.id, s.completedAt]])));
      return store(() => atomically(open(), () => {
        saveWorkout(open(), workout, { completedAt, source });
        also?.();
        clearSession(open(), slot);
      }), null, workout.id);
    },
    /** Watches every write. Only the kill test does (features/lab). */
    trace: (watch: typeof trace) => { trace = watch; },
    /** Hides the storage warning. */
    settle: () => show({ ...get(), failed: false }),
  };
}
