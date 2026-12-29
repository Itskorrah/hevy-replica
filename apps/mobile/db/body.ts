import type { Weight } from '@log/core';
import { and, desc, eq, isNotNull, lte } from 'drizzle-orm';
import { atomically, type Store } from './client';
import { enqueue } from './outbox';
import { bodyMeasurements } from './schema';

/** What someone weighed on a day: the latest weigh-in up to then. */
export const bodyWeightOn = (store: Store, date: string): number | null =>
  store.db.select({ kg: bodyMeasurements.weightKg }).from(bodyMeasurements)
    .where(and(isNotNull(bodyMeasurements.weightKg), lte(bodyMeasurements.measuredOn, date)))
    .orderBy(desc(bodyMeasurements.measuredOn)).limit(1).get()?.kg ?? null;

/** Nobody weighs less or more. The server has the same limits. */
export const BODY_WEIGHT_KG = { min: 20, max: 500 };

/** One weigh-in a day: a second one replaces the first and leaves the day's other measures alone. */
export function saveBodyWeight(store: Store, date: string, weight: Weight): void {
  atomically(store, () => {
    const old = store.db.select().from(bodyMeasurements).where(eq(bodyMeasurements.measuredOn, date)).get();
    // The server keeps grams. A pound has more decimals, which stay in what was typed.
    const row = { weightKg: Math.round(weight.kg * 1000) / 1000, entered: { ...old?.entered, weight_kg: { value: weight.entered, unit: weight.unit } }, editedAt: store.now() };
    store.db.insert(bodyMeasurements).values({ measuredOn: date, ...row }).onConflictDoUpdate({ target: bodyMeasurements.measuredOn, set: row }).run();
    enqueue(store, 'measurement', date, 'upsert');
  });
}
