import { and, desc, isNotNull, lte } from 'drizzle-orm';
import type { Store } from './client';
import { bodyMeasurements } from './schema';

/** What someone weighed on a day: the latest weigh-in up to then. */
export const bodyWeightOn = (store: Store, date: string): number | null =>
  store.db.select({ kg: bodyMeasurements.weightKg }).from(bodyMeasurements)
    .where(and(isNotNull(bodyMeasurements.weightKg), lte(bodyMeasurements.measuredOn, date)))
    .orderBy(desc(bodyMeasurements.measuredOn)).limit(1).get()?.kg ?? null;
