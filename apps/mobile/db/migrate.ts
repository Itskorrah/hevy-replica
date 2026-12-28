import { MIGRATIONS, SCHEMA_VERSION, type Migration } from './migrations';

/** The few things migration needs, so it runs the same on the phone and in tests. */
export interface RawDb {
  exec(sql: string): void;
  userVersion(): number;
}

export class NewerDatabaseError extends Error {
  constructor(version: number) {
    super(`This database is version ${version}; the app knows up to ${SCHEMA_VERSION}. Update the app.`);
  }
}

/** Each step runs in its own transaction with its version number, so a kill in between is safe. */
export function migrate(db: RawDb, migrations: Migration[] = MIGRATIONS, backup?: () => void): void {
  const from = db.userVersion();
  const latest = migrations[migrations.length - 1]?.version ?? 0;
  if (from > latest) throw new NewerDatabaseError(from);
  const pending = migrations.filter((m) => m.version > from);
  // A copy first, whenever there is something to lose.
  if (from > 0 && pending.length) backup?.();
  for (const m of pending) {
    db.exec('BEGIN IMMEDIATE');
    try {
      db.exec(m.sql);
      db.exec(`PRAGMA user_version = ${m.version}`);
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }
}

/** Write-ahead log with full sync: a dead battery costs at most the digits being typed. */
export const PRAGMAS = 'PRAGMA journal_mode = WAL; PRAGMA synchronous = FULL; PRAGMA foreign_keys = ON;';
