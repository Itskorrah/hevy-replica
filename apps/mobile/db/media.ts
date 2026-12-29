import type { Media } from '@log/core';
import { eq, isNull } from 'drizzle-orm';
import { atomically, type Store } from './client';
import { enqueue } from './outbox';
import { exerciseMedia, workoutMedia } from './schema';
import { loadSession } from './session';

/** A file belongs to a workout or to an own exercise. */
export interface OwnedMedia extends Media { of: 'workout' | 'exercise'; ownerId: string }

/** Every photo and video that something saved or an open workout shows. */
export function mediaInUse(store: Store): Set<string> {
  const saved = [workoutMedia, exerciseMedia].flatMap((table) => store.db.select({ id: table.id }).from(table).all()).map((m) => m.id);
  const open = (['current', 'past'] as const).flatMap((slot) => loadSession(store, slot)?.media ?? []).map((m) => m.id);
  return new Set([...saved, ...open]);
}

/** Files still to be sent: they have no address on the server yet. */
export const unsentMedia = (store: Store): OwnedMedia[] => [
  ...store.db.select().from(workoutMedia).where(isNull(workoutMedia.storagePath)).all()
    .map(({ id, kind, width, height, workoutId }): OwnedMedia => ({ id, kind, width, height, of: 'workout', ownerId: workoutId })),
  ...store.db.select().from(exerciseMedia).where(isNull(exerciseMedia.storagePath)).all()
    .map(({ id, kind, width, height, exerciseId }): OwnedMedia => ({ id, kind, width, height, of: 'exercise', ownerId: exerciseId })),
];

/** The file has arrived, so what shows it is sent once more, now with it. */
export function mediaSent(store: Store, m: Pick<OwnedMedia, 'id' | 'of' | 'ownerId'>, storagePath: string, thumbnailPath: string | null): void {
  const table = m.of === 'workout' ? workoutMedia : exerciseMedia;
  atomically(store, () => {
    store.db.update(table).set({ storagePath, thumbnailPath }).where(eq(table.id, m.id)).run();
    enqueue(store, m.of, m.ownerId, 'upsert');
  });
}

export function mediaPath(store: Store, id: string): { of: OwnedMedia['of']; storagePath: string | null; thumbnailPath: string | null } | undefined {
  for (const [of, table] of [['workout', workoutMedia], ['exercise', exerciseMedia]] as const) {
    const row = store.db.select({ storagePath: table.storagePath, thumbnailPath: table.thumbnailPath }).from(table).where(eq(table.id, id)).get();
    if (row) return { of, ...row };
  }
  return undefined;
}
