import { eq } from 'drizzle-orm';
import type { Store } from './client';
import { meta } from './schema';

export const getMeta = (store: Store, key: string): string | null => store.db.select().from(meta).where(eq(meta.key, key)).get()?.value ?? null;

export const setMeta = (store: Store, key: string, value: string): void => {
  store.db.insert(meta).values({ key, value }).onConflictDoUpdate({ target: meta.key, set: { value } }).run();
};
