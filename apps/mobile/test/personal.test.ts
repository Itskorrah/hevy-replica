import { randomUUID } from 'node:crypto';
import { usualBars, usualPlates, weight } from '@log/core';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { bodyWeightOn, saveBodyWeight } from '../db/body';
import { rackOf, resetRack, saveRack } from '../db/equipment';
import { seedExercises } from '../db/exercises';
import { allPinnedNotes, savePinnedNote } from '../db/notes';
import { refusedCount, waiting } from '../db/outbox';
import { ensureSettings } from '../db/settings';
import { exchange } from '../db/sync';
import { benchExercise } from './fixtures';
import { testStore } from './helpers';
import { havePostgres, startServer } from './server';

const phone = () => {
  const store = { ...testStore(), id: () => randomUUID() as string };
  ensureSettings(store, { weightUnit: 'kg', distanceUnit: 'km', bodyUnit: 'cm', firstWeekday: 1 });
  seedExercises(store, [benchExercise], 1);
  return store;
};

describe('notes, plates and body weight on the phone', () => {
  it('keeps a pinned note until it is emptied', () => {
    const a = phone();
    savePinnedNote(a, benchExercise.id, '  Seat on 4 ');
    expect([...allPinnedNotes(a)]).toEqual([[benchExercise.id, 'Seat on 4']]);
    savePinnedNote(a, benchExercise.id, 'Seat on 5');
    expect([...allPinnedNotes(a).values()]).toEqual(['Seat on 5']);
    savePinnedNote(a, benchExercise.id, '   ');
    expect(allPinnedNotes(a).size).toBe(0);
  });
  it('starts with the usual plates of the unit and goes back to them', () => {
    const a = phone();
    expect(rackOf(a, 'lb')).toEqual({ bars: usualBars('lb'), plates: usualPlates('lb') });
    saveRack(a, 'kg', { plates: [{ weight: weight(1.25, 'kg'), pairs: 2 }] }, 'Mine');
    expect(rackOf(a, 'kg')).toEqual({ bars: usualBars('kg'), plates: [{ weight: weight(1.25, 'kg'), pairs: 2 }] });
    resetRack(a);
    expect(rackOf(a, 'kg').plates).toEqual(usualPlates('kg'));
  });
  it('uses the latest weigh-in up to a day, one a day', () => {
    const a = phone();
    saveBodyWeight(a, '2026-12-01', weight(80, 'kg'));
    saveBodyWeight(a, '2026-12-20', weight(79, 'kg'));
    saveBodyWeight(a, '2026-12-20', weight(78, 'kg'));
    expect(['2026-11-30', '2026-12-01', '2026-12-19', '2026-12-29'].map((d) => bodyWeightOn(a, d))).toEqual([null, 80, 80, 78]);
  });
});

describe.skipIf(!havePostgres)('the same on another phone', () => {
  let pg: Awaited<ReturnType<typeof startServer>>;
  beforeAll(async () => { pg = await startServer(benchExercise); }, 60_000);
  afterAll(() => pg?.stop());

  it('brings notes, plates and body weight along, and takes them away again', async () => {
    const [a, b] = [phone(), phone()];
    const server = pg.server(await pg.account());
    savePinnedNote(a, benchExercise.id, 'Seat on 4');
    saveRack(a, 'kg', { plates: [{ weight: weight(20, 'kg'), pairs: 3 }] }, 'Mine');
    saveBodyWeight(a, '2026-12-20', weight(172, 'lb'));
    await exchange(a, server);
    expect([refusedCount(a), waiting(a)]).toEqual([0, 0]);
    await exchange(b, server);
    const of = (s: typeof a) => ({ notes: [...allPinnedNotes(s)], rack: rackOf(s, 'kg'), body: bodyWeightOn(s, '2026-12-29') });
    expect(of(b)).toEqual(of(a));
    expect(of(b).body).toBeCloseTo(78.02, 2);

    b.clock.now += 1000;
    savePinnedNote(b, benchExercise.id, '');
    resetRack(b);
    await exchange(b, server);
    await exchange(a, server);
    expect(of(a)).toMatchObject({ notes: [], rack: { plates: usualPlates('kg') } });
  });
});
