import { workoutTotals, type Workout } from '@log/core';
import { WorkoutPost } from '@log/design';
import { useRouter } from 'expo-router';
import { memo } from 'react';
import { settings } from '../../lib/boot';
import { figureOf, muscleLoads, recordsIn, today, training } from '../../lib/data';
import { muscleName } from '../../lib/exercises';
import { t } from '../../lib/i18n';
import { useResource } from '../../lib/live';
import { useFormat } from '../../lib/use';

const SHOWN = 3;

export const musclesText = (loads: ReturnType<typeof muscleLoads>): string =>
  Object.entries(loads).sort(([, a], [, b]) => b - a).map(([m]) => muscleName(m as Parameters<typeof muscleName>[0])).join(', ');

/** One of your own workouts, on Home and under You. */
export const WorkoutItem = memo(function WorkoutItem({ workout: w, plain }: { workout: Workout; plain?: boolean }) {
  const router = useRouter();
  const f = useFormat();
  const { countWarmups } = useResource(settings);
  // Records depend on every other workout.
  useResource(training);
  const totals = workoutTotals(w.exercises, { countWarmups, bodyWeightKg: w.bodyWeightKg });
  const records = recordsIn(w);
  const gold = new Set(records.map((r) => r.exerciseId));
  const loads = muscleLoads(w.exercises);
  return (
    <WorkoutPost
      author={t('history.author')} plain={plain}
      when={t('day.at', { day: f.day(w.localDate, today()), time: f.time(w.startedAt, w.timeZone) })}
      title={w.title} text={w.description || undefined}
      stats={[
        { label: t('workout.time'), value: f.length(w.durationS) },
        { label: t('workout.volume'), value: f.totalKg(totals.volumeKg) },
        records.length ? { label: t('workout.records'), value: String(records.length) } : { label: t('workout.sets'), value: String(totals.sets) },
      ]}
      muscles={plain ? undefined : loads} musclesLabel={musclesText(loads)}
      exercises={w.exercises.slice(0, SHOWN).map((e) => ({ name: e.name, sets: t('history.sets', { count: e.sets.length }), figure: figureOf(e.exerciseId), record: gold.has(e.exerciseId) }))}
      more={Math.max(0, w.exercises.length - SHOWN)}
      onOpen={() => router.push({ pathname: '/workouts/[id]', params: { id: w.id } })}
    />
  );
});
