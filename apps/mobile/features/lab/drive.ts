import { exercises } from '@log/content';
import { toWorkout } from '@log/core';
import { randomUUID } from 'expo-crypto';
import { openDatabaseSync } from 'expo-sqlite';
import { getStore } from '../../lib/boot';
import { live, timeZone, today, trainingChanged } from '../../lib/data';
import { addExercises } from '../workout/add';
import { desks, tickSet } from '../workout/desk';

const { editor } = desks.live;

const pick = <T,>(list: T[]): T | undefined => list[Math.floor(Math.random() * list.length)];
const wait = (ms: number) => new Promise((done) => { setTimeout(done, ms); });

/**
 * Logs without stopping, with up to `pause` milliseconds in between, through the same calls as the buttons. A journal in a file of its own notes
 * what is about to be written and what the screen has shown. `replica/lab/kill-test.py` kills the app at a random
 * moment and checks that the database still holds everything the screen had shown.
 */
export async function drive(pause: number): Promise<never> {
  const journal = openDatabaseSync('journal.db');
  journal.execSync('PRAGMA journal_mode = WAL; CREATE TABLE IF NOT EXISTS log (n INTEGER PRIMARY KEY, step TEXT, session TEXT, saved TEXT, sets INTEGER); DELETE FROM log;');
  const note = (step: string, session: unknown, saved: string | null, sets: number) =>
    journal.runSync('INSERT INTO log (step, session, saved, sets) VALUES (?, ?, ?, ?)', step, session ? JSON.stringify(session) : null, saved, sets);
  let sets = 0;
  live.trace((step, session, saved) => {
    if (step === 'before') sets = live.get().session?.exercises.flatMap((e) => e.sets).filter((s) => s.done).length ?? 0;
    note(step, session, saved, saved ? sets : 0);
  });
  // First of all, before anything can start a workout: what the app came back with.
  note('after', live.get().session, null, 0);

  for (;;) {
    act();
    await wait(Math.random() * pause);
  }
}

function act(): void {
  const { session } = live.get();
  if (!session) {
    live.begin({ title: '', timeZone: timeZone() });
    return addExercises(desks.live, [pick(exercises)!.id, pick(exercises)!.id]);
  }
  const all = session.exercises.flatMap((e) => e.sets);
  const open = all.filter((s) => !s.done);
  const chance = Math.random();
  if (session.finishing || (all.length > 30 && chance < 0.2)) {
    if (!session.finishing) return void live.send({ type: 'finish' });
    live.complete(toWorkout(session, { now: getStore().now(), title: 'Kill test', localDate: today(), bodyWeightKg: null, visibility: 'private' }));
    return trainingChanged();
  }
  const set = pick(open);
  if (!set || chance < 0.2) return void live.send({ type: 'add_set', exerciseId: pick(session.exercises)!.id, setId: randomUUID() });
  if (chance < 0.7) {
    // An empty set opens the keypad instead, so the numbers are typed the way a finger does.
    if (tickSet(desks.live, set.id, null).logged) return;
    for (let i = 0; i < 4 && editor.get(); i += 1) {
      editor.press({ type: 'digit', digit: 1 + Math.floor(Math.random() * 8) });
      tickSet(desks.live, set.id, null);
    }
    return editor.close();
  }
  if (chance < 0.8) return void live.send({ type: 'edit_workout', values: { note: `Note ${Math.floor(Math.random() * 1e6)}` } });
  if (chance < 0.9) return void live.send({ type: 'delete_set', setId: set.id });
  const done = pick(all.filter((s) => s.done));
  if (done) tickSet(desks.live, done.id, null);
}
