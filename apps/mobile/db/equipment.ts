import { usualBars, usualPlates, type Bar, type PlateStock, type WeightUnit } from '@log/core';
import { desc, eq } from 'drizzle-orm';
import { atomically, type Store } from './client';
import { enqueue } from './outbox';
import { equipmentProfiles } from './schema';

/** The bars and plates someone trains with. */
export interface Rack { bars: Bar[]; plates: PlateStock[] }

const current = (store: Store) => store.db.select().from(equipmentProfiles).orderBy(desc(equipmentProfiles.isDefault), equipmentProfiles.id).limit(1).get();

/** What was chosen by hand, or what most gyms have. */
export function rackOf(store: Store, unit: WeightUnit): Rack {
  const row = current(store);
  return { bars: row?.bars.length ? row.bars : usualBars(unit), plates: row?.plates.length ? row.plates : usualPlates(unit) };
}

export function saveRack(store: Store, unit: WeightUnit, patch: Partial<Rack>, name: string): void {
  const old = current(store);
  const row = { ...rackOf(store, unit), ...patch, editedAt: store.now() };
  atomically(store, () => {
    const id = old?.id ?? store.id();
    store.db.insert(equipmentProfiles).values({ id, name, isDefault: true, ...row }).onConflictDoUpdate({ target: equipmentProfiles.id, set: row }).run();
    enqueue(store, 'equipment_profile', id, 'upsert');
  });
}

/** Back to what most gyms have. */
export function resetRack(store: Store): void {
  const old = current(store);
  if (!old) return;
  atomically(store, () => {
    enqueue(store, 'equipment_profile', old.id, 'delete');
    store.db.delete(equipmentProfiles).where(eq(equipmentProfiles.id, old.id)).run();
  });
}
