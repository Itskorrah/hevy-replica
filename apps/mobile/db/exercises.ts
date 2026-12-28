import type { Exercise } from '@log/core';
import { atomically, type Store } from './client';
import { getMeta, setMeta } from './meta';
import { exercises } from './schema';

type Row = typeof exercises.$inferSelect;

const toRow = (e: Exercise) => ({
  id: e.id, slug: e.slug, name: e.name, aliases: e.aliases, type: e.type, equipment: e.equipment,
  primaryMuscle: e.primaryMuscle, secondaryMuscles: e.secondaryMuscles, bodyweightFactor: e.bodyweightFactor,
  loadEntry: e.loadEntry, barKind: e.barKind, customMetricName: e.metric, archivedAt: e.archivedAt,
});

const fromRow = (r: Row): Exercise => ({
  id: r.id, slug: r.slug, name: r.name, aliases: r.aliases, type: r.type, equipment: r.equipment,
  primaryMuscle: r.primaryMuscle, secondaryMuscles: r.secondaryMuscles, bodyweightFactor: r.bodyweightFactor,
  loadEntry: r.loadEntry, barKind: r.barKind, metric: r.customMetricName as Exercise['metric'], archivedAt: r.archivedAt,
});

/** Writes the built-in library once per content version. Own exercises have other ids and are never touched. */
export function seedExercises(store: Store, list: Exercise[], version: number): void {
  if (Number(getMeta(store, 'content_version') ?? 0) >= version) return;
  atomically(store, () => {
    for (const e of list) {
      const row = toRow(e);
      store.db.insert(exercises).values(row).onConflictDoUpdate({ target: exercises.id, set: row }).run();
    }
    setMeta(store, 'content_version', String(version));
  });
}

export const allExercises = (store: Store): Exercise[] => store.db.select().from(exercises).all().map(fromRow);
