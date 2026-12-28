import { drizzle } from 'drizzle-orm/expo-sqlite';
import { randomUUID } from 'expo-crypto';
import { backupDatabaseSync, openDatabaseSync } from 'expo-sqlite';
import type { Store } from './client';
import { migrate, PRAGMAS } from './migrate';
import * as schema from './schema';

/** Each account gets its own file. Before sign-up everything lives in this one. */
export const LOCAL_DATABASE = 'local.db';

export function openStore(name: string = LOCAL_DATABASE): Store {
  const sqlite = openDatabaseSync(name);
  sqlite.execSync(PRAGMAS);
  migrate(
    {
      exec: (sql) => sqlite.execSync(sql),
      userVersion: () => sqlite.getFirstSync<{ user_version: number }>('PRAGMA user_version')?.user_version ?? 0,
    },
    undefined,
    () => backupDatabaseSync({ sourceDatabase: sqlite, destDatabase: openDatabaseSync(`${name}.before-update`) }),
  );
  return { db: drizzle(sqlite, { schema }), id: randomUUID, now: Date.now };
}
