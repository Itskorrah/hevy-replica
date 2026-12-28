import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Client } from 'pg';
import type { Answer, Page, Server } from '../db/sync';

const BIN = process.env.PG_BIN ?? '/opt/homebrew/opt/postgresql@17/bin';
const REPLICA = join(import.meta.dirname, '../../../replica');
export const havePostgres = existsSync(join(BIN, 'initdb'));

/** The real schema on a throwaway PostgreSQL, the same way replica/schema-test/run.sh does it. */
export async function startServer(exercise: { id: string; slug: string | null; name: string }) {
  const dir = mkdtempSync(join(tmpdir(), 'sync-'));
  const run = (program: string, ...args: string[]) => execFileSync(join(BIN, program), args, { stdio: 'pipe', env: { ...process.env, LC_ALL: 'en_US.UTF-8' } });
  run('initdb', '-D', join(dir, 'data'), '-U', 'postgres', '-A', 'trust', '--locale=C', '-E', 'UTF8');
  run('pg_ctl', '-D', join(dir, 'data'), '-w', '-l', join(dir, 'log'), '-o', `-c listen_addresses='' -c unix_socket_directories='${dir}' -c fsync=off`, 'start');
  for (const file of ['schema-test/shim.sql', 'schema.sql']) run('psql', '-h', dir, '-U', 'postgres', '-X', '-q', '-v', 'ON_ERROR_STOP=1', '-f', join(REPLICA, file));
  const db = new Client({ host: dir, user: 'postgres' });
  await db.connect();
  await db.query(`insert into public.exercises (id, slug, name, type, equipment, primary_muscle) values ($1, $2, $3, 'weight_reps', 'barbell', 'chest')`, [exercise.id, exercise.slug, exercise.name]);

  /** Calls the function as this person, with a client's rights. */
  const call = async <T>(user: string, sql: string, values: unknown[]): Promise<T> => {
    await db.query('begin');
    try {
      await db.query(`select set_config('request.jwt.claim.sub', $1, true)`, [user]);
      await db.query('set local role authenticated');
      const { rows } = await db.query<{ answer: T }>(sql, values);
      await db.query('commit');
      return rows[0]!.answer;
    } catch (error) {
      await db.query('rollback');
      throw error;
    }
  };
  return {
    db,
    account: async (): Promise<string> => (await db.query<{ id: string }>('insert into auth.users default values returning id')).rows[0]!.id,
    server: (user: string, limit = 100): Server => ({
      push: (changes) => call<Answer[]>(user, 'select public.sync_push(null, $1) as answer', [JSON.stringify(changes)]),
      pull: (since) => call<Page>(user, 'select public.sync_pull($1, $2) as answer', [since, limit]),
    }),
    stop: async () => {
      await db.end();
      run('pg_ctl', '-D', join(dir, 'data'), '-m', 'immediate', 'stop');
      rmSync(dir, { recursive: true, force: true });
    },
  };
}
