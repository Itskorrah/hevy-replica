import { eq } from 'drizzle-orm';
import { atomically, type Store } from './client';
import { enqueue } from './outbox';
import { profilePrivate } from './schema';
import { updateSettings } from './settings';

export type PrivateProfile = Omit<typeof profilePrivate.$inferSelect, 'id' | 'rev' | 'editedAt'>;

export const privateProfile = (store: Store): PrivateProfile | undefined => store.db.select().from(profilePrivate).where(eq(profilePrivate.id, 'me')).get();

export function savePrivateProfile(store: Store, patch: Partial<PrivateProfile>): void {
  const row = { ...patch, editedAt: store.now() };
  atomically(store, () => {
    store.db.insert(profilePrivate).values({ id: 'me', ...row }).onConflictDoUpdate({ target: profilePrivate.id, set: row }).run();
    enqueue(store, 'profile_private', 'me', 'upsert');
  });
}

/** What a new account starts with. Without the settings the server's defaults would replace what this phone took from its region. */
export function openAccount(store: Store, birthDate: string): void {
  savePrivateProfile(store, { birthDate, minAgeConfirmedAt: store.now() });
  updateSettings(store, {});
}
