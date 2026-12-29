import { eq, getTableColumns } from 'drizzle-orm';
import type { SQLiteColumn, SQLiteTable } from 'drizzle-orm/sqlite-core';
import type { Store } from './client';
import { bodyMeasurements, equipmentProfiles, exercisePrefs, exercises, pinnedNotes, profilePrivate, routineFolders, routines, userSettings, workouts } from './schema';

export type Kind =
  | 'settings' | 'profile_private' | 'exercise' | 'exercise_pref' | 'pinned_note' | 'folder' | 'routine' | 'workout'
  | 'measurement' | 'progress_photo' | 'equipment_profile' | 'trainer_profile' | 'trainer_rule'
  | 'trainer_program' | 'trainer_workout' | 'import_batch';

interface Place { table: SQLiteTable; key: SQLiteColumn; rev: SQLiteColumn; /** There is only one, with the key "me". */ single?: boolean }

/** The kinds that are exchanged with the server so far. private.sync_target in replica/schema.sql has the same list. */
export const PLACES: Partial<Record<Kind, Place>> = {
  settings: { table: userSettings, key: userSettings.id, rev: userSettings.rev, single: true },
  profile_private: { table: profilePrivate, key: profilePrivate.id, rev: profilePrivate.rev, single: true },
  exercise: { table: exercises, key: exercises.id, rev: exercises.rev },
  folder: { table: routineFolders, key: routineFolders.id, rev: routineFolders.rev },
  routine: { table: routines, key: routines.id, rev: routines.rev },
  exercise_pref: { table: exercisePrefs, key: exercisePrefs.exerciseId, rev: exercisePrefs.rev },
  pinned_note: { table: pinnedNotes, key: pinnedNotes.id, rev: pinnedNotes.rev },
  equipment_profile: { table: equipmentProfiles, key: equipmentProfiles.id, rev: equipmentProfiles.rev },
  measurement: { table: bodyMeasurements, key: bodyMeasurements.measuredOn, rev: bodyMeasurements.rev },
  workout: { table: workouts, key: workouts.id, rev: workouts.rev },
};

export const readItem = (store: Store, { table, key }: Place, id: string): Record<string, unknown> | undefined =>
  store.db.select().from(table).where(eq(key, id)).get();

/** The revision this phone last saw of an item. 0 when the server never had it. */
export function revOf(store: Store, kind: Kind, id: string): number {
  const place = PLACES[kind];
  return place ? Number(readItem(store, place, id)?.rev ?? 0) : 0;
}

/** Columns ending in "_at" are milliseconds here and dates on the server. Everything else travels as it is. */
const isTime = (column: SQLiteColumn) => column.name.endsWith('_at');

export function toWire(table: SQLiteTable, row: Record<string, unknown>, without: string[]): Record<string, unknown> {
  return Object.fromEntries(Object.entries(getTableColumns(table)).filter(([prop]) => !without.includes(prop))
    .map(([prop, column]) => [column.name, isTime(column) && typeof row[prop] === 'number' ? new Date(row[prop]).toISOString() : row[prop]]));
}

/** Leaves out what the document does not have, so a newer server or an older one is no problem. */
export function fromWire(table: SQLiteTable, doc: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(getTableColumns(table)).filter(([, column]) => column.name in doc)
    .map(([prop, column]) => { const v = doc[column.name]; return [prop, isTime(column) && typeof v === 'string' ? Date.parse(v) : v]; }));
}
