import { CONTENT_VERSION, exercises } from '@log/content';
import { getCalendars, getLocales } from 'expo-localization';
import type { Store } from '../db/client';
import { openStore } from '../db/open';
import { seedExercises } from '../db/exercises';
import { ensureSettings, updateSettings, type SettingsPatch } from '../db/settings';
import { regionDefaults } from './region';
import { resource } from './live';

let store: Store | null = null;

export const region = () => regionDefaults({ measurementSystem: getLocales()[0]?.measurementSystem ?? null, firstWeekday: getCalendars()[0]?.firstWeekday ?? null });

/** Opens the database and prepares what every screen needs. Throws if the data cannot be opened. */
export function boot(): void {
  if (store) return;
  const opened = openStore();
  ensureSettings(opened, region());
  seedExercises(opened, exercises, CONTENT_VERSION);
  store = opened;
}

export function getStore(): Store {
  if (!store) throw new Error('The database is not open');
  return store;
}

export const settings = resource(() => ensureSettings(getStore(), region()));

/** Stores what someone chose in the settings and shows it everywhere at once. */
export function changeSettings(patch: SettingsPatch): void {
  updateSettings(getStore(), patch);
  settings.refresh();
}
