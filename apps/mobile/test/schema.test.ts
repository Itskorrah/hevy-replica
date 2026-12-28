import { getTableConfig, SQLiteTable } from 'drizzle-orm/sqlite-core';
import { describe, expect, it } from 'vitest';
import * as schema from '../db/schema';
import { testStore } from './helpers';

const tables = Object.values(schema).filter((v) => (v as unknown) instanceof SQLiteTable).map((t) => getTableConfig(t as unknown as SQLiteTable));

describe('typed tables', () => {
  const { raw } = testStore();
  const inDb = (raw.prepare("select name from sqlite_master where type = 'table' and name not like 'sqlite_%'").all() as { name: string }[]).map((r) => r.name).sort();

  it('cover every table', () => expect(tables.map((t) => t.name).sort()).toEqual(inDb));
  it.each(tables.map((t) => [t.name, t] as const))('match the columns of %s', (name, table) => {
    const real = raw.prepare(`pragma table_info(${name})`).all() as { name: string; notnull: number; pk: number }[];
    expect(table.columns.map((c) => c.name).sort()).toEqual(real.map((c) => c.name).sort());
    for (const column of table.columns) {
      const col = real.find((c) => c.name === column.name)!;
      expect(column.notNull || column.primary, `${name}.${column.name} null rule`).toBe(col.notnull === 1 || col.pk > 0);
    }
  });
});
