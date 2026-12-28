import { exercises } from '@log/content';
import { weight } from '@log/core';
import { randomUUID } from 'expo-crypto';
import { File, Paths } from 'expo-file-system';
import { live, timeZone } from '../../lib/data';
import { addExercises } from '../workout/add';
import { tickSet } from '../workout/editor';

const frame = () => new Promise<void>((done) => { requestAnimationFrame(() => done()); });
const wait = (ms: number) => new Promise((done) => { setTimeout(done, ms); });

/** A workout with this many exercises of five sets, all filled in and none logged. */
export function longWorkout(count: number): void {
  live.discard();
  live.begin({ title: 'Timing', timeZone: timeZone() });
  addExercises(exercises.filter((e) => e.type === 'weight_reps').slice(0, count).map((e) => e.id));
  for (const e of live.get().session?.exercises ?? []) {
    while ((live.get().session?.exercises.find((x) => x.id === e.id)?.sets.length ?? 5) < 5) live.send({ type: 'add_set', exerciseId: e.id, setId: randomUUID() });
    for (const s of live.get().session?.exercises.find((x) => x.id === e.id)?.sets ?? []) live.send({ type: 'edit_set', setId: s.id, values: { weight: weight(60, 'kg'), reps: 8 }, follow: false });
  }
}

/** Ticks every set with the workout on screen, and times each from the tap's handler to the second frame after it. */
export async function timeTicks(): Promise<string> {
  await wait(1500);
  const total: number[] = [];
  const write: number[] = [];
  for (const { id } of live.get().session?.exercises.flatMap((e) => e.sets) ?? []) {
    const start = performance.now();
    tickSet(id, null);
    write.push(performance.now() - start);
    await frame();
    await frame();
    total.push(performance.now() - start);
    await wait(120);
  }
  const of = (list: number[]) => {
    const s = [...list].sort((a, b) => a - b);
    const at = (p: number) => Math.round((s[Math.min(s.length - 1, Math.floor(s.length * p))] ?? 0) * 10) / 10;
    return { median: at(0.5), p95: at(0.95), max: at(1) };
  };
  const result = JSON.stringify({ dev: __DEV__, ticks: total.length, handlerMs: of(write), onScreenMs: of(total) });
  new File(Paths.document, 'ticks.json').write(result);
  return result;
}
