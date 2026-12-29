import { randomUUID } from 'node:crypto';
import { distance, EXERCISE_TYPES, fromWorkout, toWorkout, weight, type Media, type SetValues } from '@log/core';
import { columnsFor } from '@log/design/table';
import * as fc from 'fast-check';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { seedExercises } from '../db/exercises';
import { refusedCount } from '../db/outbox';
import { ensureSettings } from '../db/settings';
import { exchange } from '../db/sync';
import { mediaSent, unsentMedia } from '../db/media';
import { listWorkouts } from '../db/workouts';
import { FIELD } from '../lib/format';
import { sessionStore, type Action } from '../lib/session';
import { benchExercise } from './fixtures';
import { testStore } from './helpers';
import { havePostgres, startServer } from './server';

const exercises = EXERCISE_TYPES.map((type, i) => ({ ...benchExercise, id: `7f1c0000-0000-4000-8000-0000000001${10 + i}`, slug: `every-type-${i}`, name: `Exercise ${i}`, type, metric: type === 'custom_metric' ? 'steps' as const : null }));
const phone = () => {
  const store = { ...testStore(), id: () => randomUUID() as string };
  ensureSettings(store, { weightUnit: 'kg', distanceUnit: 'km', bodyUnit: 'cm', firstWeekday: 1 });
  seedExercises(store, exercises, 1);
  return store;
};

// Everything the keypad can produce, sensible or not, and emptied fields.
const typed = (whole: number, decimals: number) => fc.oneof(fc.constant(0), fc.nat(20), fc.nat(10 ** whole - 1), fc.nat(10 ** (whole + decimals) - 1).map((n) => n / 10 ** decimals));
const values: fc.Arbitrary<Partial<SetValues>> = fc.oneof(
  fc.option(fc.tuple(typed(4, 3), fc.constantFrom('kg' as const, 'lb' as const))).map((w) => ({ weight: w && weight(...w) })),
  fc.option(typed(4, 0)).map((reps) => ({ reps })),
  fc.option(typed(6, 0)).map((durationS) => ({ durationS })),
  fc.option(fc.tuple(typed(5, 3), fc.constantFrom('km' as const, 'mi' as const, 'm' as const, 'yd' as const))).map((d) => ({ distance: d && distance(...d) })),
  fc.option(typed(6, 0)).map((customMetric) => ({ customMetric })),
  fc.constantFrom(null, 6, 7.5, 10).map((rpe) => ({ rpe })),
);
const step = fc.record({
  wait: fc.oneof({ weight: 20, arbitrary: fc.nat(600) }, { weight: 1, arbitrary: fc.nat(60 * 3600) }),
  pick: fc.nat(100),
  act: fc.oneof(
    { weight: 2, arbitrary: fc.record({ do: fc.constant('exercise' as const), type: fc.nat(EXERCISE_TYPES.length - 1), rest: fc.option(fc.nat(300)) }) },
    { weight: 6, arbitrary: fc.record({ do: fc.constant('edit' as const), values, follow: fc.boolean() }) },
    { weight: 6, arbitrary: fc.record({ do: fc.constant('complete_set' as const) }) },
    { weight: 1, arbitrary: fc.record({ do: fc.constant('uncomplete_set' as const) }) },
    { weight: 1, arbitrary: fc.record({ do: fc.constant('type' as const), to: fc.constantFrom('normal' as const, 'warmup' as const, 'failure' as const, 'drop' as const) }) },
    { weight: 2, arbitrary: fc.record({ do: fc.constantFrom('add_set' as const, 'complete_open' as const, 'pause' as const, 'resume' as const, 'delete_set' as const) }) },
    { weight: 2, arbitrary: fc.record({ do: fc.constantFrom('watch' as const, 'warm_up' as const, 'superset' as const, 'replace' as const, 'remove' as const, 'undo' as const, 'move' as const) }) },
  ),
});
/** What the save screen can still change. */
const ending = fc.record({
  forgotten: fc.option(fc.nat(3600)), length: fc.option(fc.integer({ min: 60, max: 24 * 3600 })), earlier: fc.option(fc.nat(400 * 24 * 3600)),
  visibility: fc.constantFrom(null, 'everyone' as const, 'followers' as const, 'private' as const), photos: fc.nat(2), video: fc.boolean(),
});

describe.skipIf(!havePostgres)('what a person can log', () => {
  let pg: Awaited<ReturnType<typeof startServer>>;
  beforeAll(async () => {
    pg = await startServer(benchExercise);
    for (const e of exercises) await pg.db.query(`insert into public.exercises (id, slug, name, type, equipment, primary_muscle, custom_metric_name) values ($1, $2, $3, $4, 'barbell', 'chest', $5)`, [e.id, e.slug, e.name, e.type, e.metric]);
  }, 60_000);
  afterAll(() => pg?.stop());

  it('is always taken by the server, and is the same on another phone', async () => {
    let sets = 0;
    await fc.assert(fc.asyncProperty(fc.array(step, { minLength: 10, maxLength: 60 }), ending, async (steps, end) => {
      const [a, b] = [phone(), phone()];
      a.clock.now = 1_700_000_000_000;
      const live = sessionStore(() => a);
      live.begin({ title: 'Anything', timeZone: 'Europe/Vilnius' });
      const send = (action: Action) => live.send(action);
      for (const { wait, pick, act } of [{ wait: 0, pick: 0, act: { do: 'exercise' as const, type: 0, rest: null } }, ...steps]) {
        a.clock.now += wait * 1000;
        const list = live.get().session!.exercises;
        const all = list.flatMap((e) => e.sets);
        const setId = all[pick % Math.max(1, all.length)]?.id ?? '';
        if (!list.length && act.do !== 'exercise') continue;
        if (act.do === 'exercise') {
          const e = exercises[act.type]!;
          const { id: exerciseId, name, type, equipment, primaryMuscle, secondaryMuscles, bodyweightFactor, loadEntry } = e;
          const filled = { weight: weight(60, 'kg'), reps: 8, durationS: 60, distance: distance(2, 'km'), customMetric: 40 };
          send({ type: 'add_exercise', id: randomUUID(), exercise: { exerciseId, name, type, equipment, primaryMuscle, secondaryMuscles, bodyweightFactor, loadEntry }, restSeconds: act.rest, supersetGroup: null, sets: [{ id: randomUUID(), ...filled }, { id: randomUUID() }] });
        } else if (act.do === 'edit') {
          // Only the columns this kind of exercise has.
          const type = list.find((e) => e.sets.some((s) => s.id === setId))?.type ?? 'reps_only';
          const shown: string[] = columnsFor(type, { weightUnit: 'kg', distanceUnit: 'km', rpe: true }).map((c) => c.key);
          const [field] = Object.keys(act.values) as (keyof SetValues)[];
          if (field && shown.includes(field === 'rpe' ? 'rpe' : FIELD[field])) send({ type: 'edit_set', setId, values: act.values, follow: act.follow });
        }
        else if (act.do === 'type') send({ type: 'set_type', setId, to: act.to });
        else if (act.do === 'add_set') send({ type: 'add_set', exerciseId: list[pick % list.length]!.id, setId: randomUUID() });
        else if (act.do === 'complete_set' || act.do === 'uncomplete_set' || act.do === 'delete_set') send({ type: act.do, setId });
        else if (act.do === 'watch') { if (setId) send(pick % 2 ? { type: 'start_watch', setId } : { type: 'stop_watch' }); }
        else if (act.do === 'warm_up') send({ type: 'warm_up', exerciseId: list[pick % list.length]!.id, sets: [{ id: randomUUID(), weight: weight(40, 'kg'), reps: 5 }] });
        else if (act.do === 'superset') send({ type: 'superset', ids: list.filter((_, i) => (pick >> i) % 2).map((e) => e.id) });
        else if (act.do === 'replace') { const { id, sets: _s, ...exercise } = list[pick % list.length]!; send({ type: 'replace_exercise', id, by: { id: randomUUID(), exercise, restSeconds: 60, sets: [{ id: randomUUID(), reps: 5, weight: weight(50, 'kg'), durationS: 30 }] } }); }
        else if (act.do === 'remove' || act.do === 'undo') {
          const exercise = list[pick % list.length]!;
          send({ type: 'remove_exercise', id: exercise.id });
          if (act.do === 'undo') send({ type: 'restore_exercise', to: list.indexOf(exercise), exercise });
        }
        else if (act.do === 'move') send({ type: 'move_exercise', id: list[0]!.id, to: pick });
        else send({ type: act.do });
      }
      const { startedAt } = live.get().session!;
      send({ type: 'finish', endedAt: end.forgotten === null ? undefined : startedAt + end.forgotten * 1000 });
      if (end.length !== null) send({ type: 'edit_length', durationS: end.length });
      if (end.earlier !== null) send({ type: 'edit_workout', values: { startedAt: startedAt - end.earlier * 1000 } });
      const media = [...Array(end.photos).fill('image'), ...(end.video ? ['video'] : [])].map((kind): Media => ({ id: randomUUID(), kind, width: 1600, height: 1200 }));
      send({ type: 'edit_workout', values: { visibility: end.visibility, media } });
      const workout = toWorkout(live.get().session!, { now: a.clock.now, title: 'Anything', localDate: '2026-12-29', bodyWeightKg: null, visibility: 'private' });
      fc.pre(workout.exercises.length > 0); // the screen does not save an empty one
      sets += workout.exercises.flatMap((e) => e.sets).length;
      live.complete(workout);
      // Opened to be changed and saved without a change, it is still the same.
      expect(toWorkout(fromWorkout(workout, a.clock.now), { now: a.clock.now, title: workout.title, localDate: workout.localDate, bodyWeightKg: null, visibility: 'private' })).toEqual(workout);
      const user = await pg.account();
      const server = pg.server(user);
      expect(unsentMedia(a)).toHaveLength(media.length);
      await exchange(a, server);
      for (const m of media) mediaSent(a, { id: m.id, of: 'workout', ownerId: workout.id }, `${user}/${workout.id}/${m.id}`, null);
      await exchange(a, server);
      expect(a.raw.prepare('select refused from outbox where refused is not null').pluck().all()).toEqual([]);
      expect(refusedCount(a)).toBe(0);
      await exchange(b, server);
      expect(listWorkouts(b)).toEqual([workout]);
    }), { numRuns: Number(process.env.SYNC_RUNS ?? 150) });
    expect(sets).toBeGreaterThan(150);
  }, 120_000);
});
