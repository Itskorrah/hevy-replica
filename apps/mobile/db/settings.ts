import { eq } from 'drizzle-orm';
import { atomically, type Store } from './client';
import { enqueue } from './outbox';
import { userSettings } from './schema';

export type Settings = typeof userSettings.$inferSelect;
export type SettingsPatch = Partial<Omit<Settings, 'id' | 'rev' | 'editedAt'>>;
/** What the phone's region suggests. Used once, at first start. */
export type RegionDefaults = Pick<Settings, 'weightUnit' | 'distanceUnit' | 'bodyUnit' | 'firstWeekday'>;

/** The same defaults as public.user_settings in replica/schema.sql. */
const DEFAULTS: Omit<Settings, keyof RegionDefaults | 'editedAt'> = {
  id: 'me', theme: 'system', locale: null, defaultRestSeconds: 90, previousValuesMode: 'any_workout',
  countWarmups: false, showRpe: false, smartSupersetScroll: true, keepAwake: true, livePrBanner: true,
  inlineStopwatch: true, laterSetsFollow: true, plateCalculator: true,
  timerSound: 'default', vibrate: true, timerVolume: 'high', tickVolume: 'normal', prVolume: 'normal',
  warmupSteps: [], rounding: {}, defaultWorkoutVisibility: 'private',
  showHeartRateDefault: false, showOnGymPages: false, backUpProgressPhotos: false, rev: 0,
};

const read = (store: Store) => store.db.select().from(userSettings).where(eq(userSettings.id, 'me')).get();

export function ensureSettings(store: Store, region: RegionDefaults): Settings {
  const existing = read(store);
  if (existing) return existing;
  // Not queued: untouched defaults must never overwrite what an account already has.
  store.db.insert(userSettings).values({ ...DEFAULTS, ...region, editedAt: 0 }).run();
  return read(store)!;
}

export function updateSettings(store: Store, patch: SettingsPatch): Settings {
  atomically(store, () => {
    store.db.update(userSettings).set({ ...patch, editedAt: store.now() }).where(eq(userSettings.id, 'me')).run();
    enqueue(store, 'settings', 'me', 'upsert');
  });
  return read(store)!;
}
