import { exercises } from '@log/content';
import { distance, weight, type ExerciseType, type SetValues } from '@log/core';
import { randomUUID } from 'expo-crypto';
import { File, Paths } from 'expo-file-system';
import { live, timeZone } from '../../lib/data';
import { addExercises } from '../workout/add';
import { desks, feedback, tickSet } from '../workout/desk';

const frame = () => new Promise<void>((done) => { requestAnimationFrame(() => done()); });
const wait = (ms: number) => new Promise((done) => { setTimeout(done, ms); });

/** A workout with this many exercises of five sets, all filled in and none logged. */
export function longWorkout(count: number): void {
  live.discard();
  live.begin({ title: 'Timing', timeZone: timeZone() });
  addExercises(desks.live, exercises.filter((e) => e.type === 'weight_reps').slice(0, count).map((e) => e.id));
  for (const e of live.get().session?.exercises ?? []) {
    while ((live.get().session?.exercises.find((x) => x.id === e.id)?.sets.length ?? 5) < 5) live.send({ type: 'add_set', exerciseId: e.id, setId: randomUUID() });
    for (const s of live.get().session?.exercises.find((x) => x.id === e.id)?.sets ?? []) live.send({ type: 'edit_set', setId: s.id, values: { weight: weight(60, 'kg'), reps: 8 }, follow: false });
  }
}

const EXAMPLES: Record<ExerciseType, Partial<SetValues>> = {
  weight_reps: { weight: weight(60, 'kg'), reps: 8 },
  reps_only: { reps: 15 },
  bodyweight_plus: { weight: weight(10, 'kg'), reps: 6 },
  bodyweight_minus: { weight: weight(20, 'kg'), reps: 9 },
  duration: { durationS: 75 },
  weight_duration: { weight: weight(16, 'kg'), durationS: 45 },
  weight_distance: { weight: weight(32, 'kg'), distance: distance(40, 'm') },
  distance_duration: { distance: distance(5.25, 'km'), durationS: 1690 },
  custom_metric: { customMetric: 24 },
};

/** One exercise of every set type we have, with the first set logged. */
export function everyType(): void {
  live.discard();
  live.begin({ title: 'Every set type', timeZone: timeZone() });
  addExercises(desks.live, [...new Map(exercises.map((e) => [e.type, e.id])).values()]);
  for (const e of live.get().session?.exercises ?? []) {
    const set = e.sets[0];
    if (!set) continue;
    live.send({ type: 'edit_set', setId: set.id, values: EXAMPLES[e.type], follow: false });
    tickSet(desks.live, set.id, 78);
  }
}

/** Ticks every set with the workout on screen, and times each from the tap's handler to the second frame after it. */
export async function timeTicks(): Promise<string> {
  // Until a cold start has finished drawing. In its first second one tick can take about 150 ms.
  await wait(5000);
  const total: number[] = [];
  const write: number[] = [];
  for (const { id } of live.get().session?.exercises.flatMap((e) => e.sets) ?? []) {
    const start = performance.now();
    // With its sound and vibration, as the button does it.
    feedback(!!tickSet(desks.live, id, null).record);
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
  const slowest = total.map((ms, tick) => ({ tick, ms: Math.round(ms) })).sort((a, b) => b.ms - a.ms).slice(0, 5);
  const result = JSON.stringify({ dev: __DEV__, ticks: total.length, handlerMs: of(write), onScreenMs: of(total), slowest });
  new File(Paths.document, 'ticks.json').write(result);
  return result;
}
