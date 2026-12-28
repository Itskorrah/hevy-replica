import { describe, expect, it, vi } from 'vitest';
import { migrate, NewerDatabaseError } from '../db/migrate';
import { SCHEMA_VERSION } from '../db/migrations';
import { rawDb } from './helpers';

const two = [{ version: 1, sql: 'CREATE TABLE a (x)' }, { version: 2, sql: 'CREATE TABLE b (x)' }];

describe('migrations', () => {
  it('builds a fresh database and remembers its version', () => {
    const { db } = rawDb();
    migrate(db);
    expect(db.userVersion()).toBe(SCHEMA_VERSION);
  });
  it('does nothing the second time', () => {
    const { db } = rawDb();
    migrate(db);
    expect(() => migrate(db)).not.toThrow();
  });
  it('copies the database first, but only when there is something to lose', () => {
    const { db } = rawDb();
    const backup = vi.fn();
    migrate(db, two.slice(0, 1), backup);
    expect(backup).not.toHaveBeenCalled();
    migrate(db, two, backup);
    expect(backup).toHaveBeenCalledTimes(1);
    expect(db.userVersion()).toBe(2);
  });
  it('leaves nothing behind from a step that fails', () => {
    const { db, raw } = rawDb();
    expect(() => migrate(db, [two[0]!, { version: 2, sql: 'CREATE TABLE b (x); CREATE TABLE a (x)' }])).toThrow();
    expect(db.userVersion()).toBe(1);
    expect(raw.prepare("select count(*) n from sqlite_master where name = 'b'").get()).toEqual({ n: 0 });
  });
  it('refuses a database from a newer app instead of damaging it', () => {
    const { db } = rawDb();
    db.exec('PRAGMA user_version = 99');
    expect(() => migrate(db)).toThrow(NewerDatabaseError);
  });
});
