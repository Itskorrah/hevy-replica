import { randomUUID } from 'node:crypto';
import type { Workout } from '@log/core';
import * as fc from 'fast-check';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { allExercises, exercisePref, saveExercisePref, seedExercises } from '../db/exercises';
import { getMeta, setMeta } from '../db/meta';
import { waiting } from '../db/outbox';
import { openAccount, privateProfile } from '../db/profile';
import { ensureSettings, updateSettings, type RegionDefaults } from '../db/settings';
import { exchange, type Server } from '../db/sync';
import { deleteWorkout, getWorkout, listWorkouts, saveWorkout } from '../db/workouts';
import { benchExercise, workout } from './fixtures';
import { testStore } from './helpers';
import { havePostgres, startServer } from './server';

const REGION = { weightUnit: 'kg', distanceUnit: 'km', bodyUnit: 'cm', firstWeekday: 1 } as const;
const phone = (region: RegionDefaults = REGION) => {
  const store = { ...testStore(), id: () => randomUUID() as string };
  ensureSettings(store, region);
  seedExercises(store, [benchExercise], 1);
  return store;
};
/** The fixture with ids the server accepts. */
const logged = (title: string, sets = 2): Workout => {
  const w = workout(randomUUID(), { sets });
  return { ...w, title, exercises: w.exercises.map((e) => ({ ...e, id: randomUUID(), sets: e.sets.map((s) => ({ ...s, id: randomUUID() })) })) };
};
const everything = (store: ReturnType<typeof phone>) => ({
  workouts: listWorkouts(store, { limit: 1000 }),
  units: ensureSettings(store, REGION).weightUnit,
  rest: exercisePref(store, benchExercise.id).restSeconds,
});

if (!havePostgres) console.warn('PostgreSQL 17 is missing, so the sync tests did not run. See replica/schema-test/run.sh.');

describe.skipIf(!havePostgres)('sync against the real schema', () => {
  let pg: Awaited<ReturnType<typeof startServer>>;
  beforeAll(async () => { pg = await startServer(benchExercise); }, 60_000);
  afterAll(() => pg?.stop());

  it('brings a workout to a second phone exactly as it was logged, with nothing sent twice', async () => {
    const [a, b] = [phone(), phone()];
    const server = pg.server(await pg.account());
    const w = logged('Push day');
    saveWorkout(a, w, { completedAt: { [w.exercises[0]!.sets[0]!.id]: 1_700_000_100_000 } });
    updateSettings(a, { weightUnit: 'lb' });
    saveExercisePref(a, benchExercise.id, { restSeconds: 150 });
    expect(await exchange(a, server)).toBe(1); // the private profile that comes with every account
    expect(waiting(a)).toBe(0);
    await exchange(b, server);
    expect(everything(b)).toEqual({ workouts: [w], units: 'lb', rest: 150 });
    expect(everything(b)).toEqual(everything(a));
    expect(b.raw.prepare('select completed_at from workout_sets order by position').pluck().all()).toEqual([1_700_000_100_000, null]);
    expect([await exchange(a, server), await exchange(b, server)]).toEqual([0, 0]);
  });

  it('keeps the units of the region when an account is made, and brings them along', async () => {
    const [a, b] = [phone({ weightUnit: 'lb', distanceUnit: 'mi', bodyUnit: 'in', firstWeekday: 0 }), phone()];
    const server = pg.server(await pg.account());
    openAccount(a, '1990-02-28');
    await exchange(a, server);
    await exchange(b, server);
    for (const store of [a, b]) {
      expect(ensureSettings(store, REGION)).toMatchObject({ weightUnit: 'lb', distanceUnit: 'mi', bodyUnit: 'in', firstWeekday: 0 });
      expect(privateProfile(store)).toMatchObject({ birthDate: '1990-02-28', minAgeConfirmedAt: a.clock.now });
    }
  });

  it('is safe to repeat when the answer gets lost', async () => {
    const [a, b] = [phone(), phone()];
    const server = pg.server(await pg.account());
    const w = logged('Once');
    saveWorkout(a, w);
    const cut: Server = { ...server, push: async (changes) => { await server.push(changes); throw new Error('no signal'); } };
    await expect(exchange(a, cut)).rejects.toThrow('no signal');
    expect(waiting(a)).toBe(1);
    await exchange(a, server);
    await exchange(b, server);
    expect(listWorkouts(b)).toEqual([w]);
  });

  it('keeps an edit made while the older one was on its way', async () => {
    const a = phone();
    const server = pg.server(await pg.account());
    const w = logged('Before');
    saveWorkout(a, w);
    let first = true;
    await exchange(a, { ...server, push: async (changes) => {
      const answers = await server.push(changes);
      if (first) { first = false; a.clock.now += 1000; saveWorkout(a, { ...w, title: 'After' }); }
      return answers;
    } });
    const b = phone();
    await exchange(b, server);
    expect(listWorkouts(b).map((x) => x.title)).toEqual(['After']);
    expect(listWorkouts(a).map((x) => x.title)).toEqual(['After']);
  });

  it('keeps a change made while the news of a deletion was on its way', async () => {
    const [a, b] = [phone(), phone()];
    const server = pg.server(await pg.account());
    const w = logged('Shared');
    saveWorkout(a, w);
    await exchange(a, server);
    await exchange(b, server);
    b.clock.now += 1000;
    deleteWorkout(b, w.id);
    await exchange(b, server);
    a.clock.now += 2000;
    await exchange(a, { ...server, pull: async (since) => { const page = await server.pull(since); saveWorkout(a, { ...w, title: 'Changed later' }); return page; } });
    await exchange(a, server);
    await exchange(b, server);
    expect(listWorkouts(a).map((x) => x.title)).toEqual(['Changed later']);
    expect(listWorkouts(b)).toEqual(listWorkouts(a));
  });

  it('calls it a conflict only when two phones changed the same version', async () => {
    const [a, b] = [phone(), phone()];
    const account = await pg.account();
    const server = pg.server(account);
    const conflicts = async () => (await pg.db.query<{ title: string }>(`select losing_version ->> 'title' as title from public.sync_conflicts where user_id = $1`, [account])).rows.map((r) => r.title);
    const w = logged('1');
    for (const [store, title] of [[a, '1'], [a, '2'], [b, '3'], [a, '4']] as const) {
      await exchange(store, server);
      store.clock.now = 1_700_000_000_000 + Number(title) * 1000;
      saveWorkout(store, { ...w, title });
      await exchange(store, server);
    }
    await exchange(b, server);
    expect(await conflicts()).toEqual([]);
    a.clock.now = b.clock.now += 10_000;
    saveWorkout(a, { ...w, title: '5' });
    b.clock.now += 1000;
    saveWorkout(b, { ...w, title: '6' });
    await exchange(b, server);
    await exchange(a, server);
    expect(await conflicts()).toEqual(['5']);
  });

  it('keeps a refused item on the phone, and still sends the rest', async () => {
    const [a, b] = [phone(), phone()];
    const server = pg.server(await pg.account());
    const bad = logged('x'.repeat(121));
    saveWorkout(a, bad);
    const good = logged('Fine');
    saveWorkout(a, good);
    await exchange(a, server);
    expect(waiting(a)).toBe(1);
    expect(getWorkout(a, bad.id)).toEqual(bad);
    await exchange(b, server);
    expect(listWorkouts(b)).toEqual([good]);
  });

  it('shows a workout with an exercise that this version of the app does not know yet', async () => {
    const [a, b] = [phone(), phone()];
    const server = pg.server(await pg.account());
    const newer = { ...benchExercise, id: randomUUID(), slug: 'newer-exercise', name: 'Newer exercise' };
    await pg.db.query(`insert into public.exercises (id, slug, name, type, primary_muscle) values ($1, $2, $3, 'weight_reps', 'chest')`, [newer.id, newer.slug, newer.name]);
    seedExercises(a, [newer], 2);
    const w = logged('With something new');
    const used = { ...w, exercises: w.exercises.map((e) => ({ ...e, exerciseId: newer.id, name: newer.name })) };
    saveWorkout(a, used);
    await exchange(a, server);
    await exchange(b, server);
    expect(listWorkouts(b)).toEqual([used]);
    seedExercises(b, [newer], 2);
    expect(allExercises(b).find((e) => e.id === newer.id)).toEqual(newer);
  });

  it('starts over when the app learns a new kind', async () => {
    const [a, b] = [phone(), phone()];
    const server = pg.server(await pg.account());
    saveWorkout(a, logged('One'));
    await exchange(a, server);
    await exchange(b, server);
    b.raw.exec('delete from workouts'); // as if this version had not known workouts
    expect(await exchange(b, server)).toBe(0);
    setMeta(b, 'sync_kinds', 'settings');
    expect(await exchange(b, server)).toBe(1);
    expect(Number(getMeta(b, 'pulled_rev'))).toBeGreaterThan(0);
  });

  it('shows nobody the training of someone else', async () => {
    const [a, b] = [phone(), phone()];
    saveWorkout(a, logged('Mine'));
    await exchange(a, pg.server(await pg.account()));
    await exchange(b, pg.server(await pg.account()));
    expect(listWorkouts(b)).toEqual([]);
  });

  // Three phones of one person do random things, with and without signal, also while a request is on its way.
  // The later action on an item wins, on every phone.
  const change = fc.oneof(
    { weight: 3, arbitrary: fc.record({ do: fc.constant('add' as const), sets: fc.integer({ min: 1, max: 2 }) }) },
    { weight: 4, arbitrary: fc.record({ do: fc.constant('edit' as const), pick: fc.nat(50) }) },
    { weight: 2, arbitrary: fc.record({ do: fc.constant('delete' as const), pick: fc.nat(50) }) },
    { weight: 1, arbitrary: fc.record({ do: fc.constant('unit' as const), lb: fc.boolean() }) },
    { weight: 1, arbitrary: fc.record({ do: fc.constant('rest' as const), seconds: fc.nat(300) }) },
  );
  type Change = typeof change extends fc.Arbitrary<infer C> ? C : never;
  const step = fc.record({
    phone: fc.nat(2),
    act: fc.oneof(
      { weight: 3, arbitrary: change },
      { weight: 2, arbitrary: fc.record({ do: fc.constant('sync' as const), lose: fc.constantFrom('nothing', 'nothing', 'question', 'answer', 'page'), pushing: fc.option(change), pulling: fc.option(change) }) },
    ),
  });
  it('keeps a workout deleted that was edited before the last of two deletions', async () => {
    const [a, b, c] = [phone(), phone(), phone()];
    const server = pg.server(await pg.account(), 3);
    const w = logged('Push', 1);
    saveWorkout(a, w);
    for (const store of [a, b, c]) await exchange(store, server);
    const at = a.clock.now + 60_000;
    a.clock.now = at; deleteWorkout(a, w.id);
    b.clock.now = at + 1000; saveWorkout(b, { ...w, title: 'Changed' });
    c.clock.now = at + 2000; deleteWorkout(c, w.id);
    for (const store of [a, c, b, a, b, c]) await exchange(store, server);
    for (const store of [a, b, c]) expect(listWorkouts(store, { limit: 10 })).toEqual([]);
  });
  it('leaves all phones equal and loses no workout, whatever happens in between', async () => {
    await fc.assert(fc.asyncProperty(fc.array(step, { minLength: 5, maxLength: 40 }), async (steps) => {
      const phones = [phone(), phone(), phone()];
      const server = pg.server(await pg.account(), 3);
      const truth = new Map<string, string | null>();
      let unit = 'kg';
      let rest: number | null = null;
      let clock = 1_700_000_000_000;
      let n = 0;
      const act = (store: ReturnType<typeof phone>, a: Change) => {
        store.clock.now = clock += 1000;
        const own = listWorkouts(store, { limit: 1000 });
        if (a.do === 'add') { const w = logged(`T${n += 1}`, a.sets); saveWorkout(store, w); truth.set(w.id, w.title); }
        else if (a.do === 'unit') { unit = a.lb ? 'lb' : 'kg'; updateSettings(store, { weightUnit: a.lb ? 'lb' : 'kg' }); }
        else if (a.do === 'rest') { rest = a.seconds; saveExercisePref(store, benchExercise.id, { restSeconds: a.seconds }); }
        else if (own.length) {
          const w = own[a.pick % own.length]!;
          if (a.do === 'edit') { const title = `T${n += 1}`; saveWorkout(store, { ...w, title }); truth.set(w.id, title); } else { deleteWorkout(store, w.id); truth.set(w.id, null); }
        }
      };
      for (const { phone: which, act: a } of steps) {
        const store = phones[which]!;
        if (a.do !== 'sync') { act(store, a); continue; }
        const lost = () => { throw new Error('no signal'); };
        let { pushing, pulling } = a;
        await exchange(store, {
          push: async (c) => {
            if (a.lose === 'question') lost();
            const answers = await server.push(c);
            if (pushing) { const now = pushing; pushing = null; act(store, now); }
            return a.lose === 'answer' ? lost() : answers;
          },
          pull: async (since) => {
            const page = await server.pull(since);
            if (pulling) { const now = pulling; pulling = null; act(store, now); }
            return a.lose === 'page' ? lost() : page;
          },
        }).catch((e: Error) => { if (e.message !== 'no signal') throw e; });
      }
      for (const store of [...phones, ...phones]) await exchange(store, server);
      const left = Object.fromEntries([...truth].filter(([, title]) => title !== null));
      for (const store of phones) {
        expect(waiting(store)).toBe(0);
        expect(Object.fromEntries(listWorkouts(store, { limit: 1000 }).map((w) => [w.id, w.title]))).toEqual(left);
        expect(everything(store)).toEqual(everything(phones[0]!));
      }
      expect([everything(phones[0]!).units, everything(phones[0]!).rest]).toEqual([unit, rest]);
    }), { numRuns: Number(process.env.SYNC_RUNS ?? 80) });
  }, 120_000);
});
