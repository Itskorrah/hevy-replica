import { muscleSets, workoutTotals, type Muscle, type RecordKind } from '@log/core';
import { BodyDiagram, EmptyState, ExerciseCard, size, space, SplitBars, StatRow, T, useTheme } from '@log/design';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo } from 'react';
import { View } from 'react-native';
import { getWorkout } from '../../db/workouts';
import { getStore, settings } from '../../lib/boot';
import { figureOf, muscleLoads, recordsIn, today, training } from '../../lib/data';
import { muscleName } from '../../lib/exercises';
import { t } from '../../lib/i18n';
import { useResource } from '../../lib/live';
import { useFormat } from '../../lib/use';
import { Screen } from '../shell/Screen';
import { SetList } from './SetList';
import { musclesText } from './WorkoutItem';

/** S25, your own workout. */
export function WorkoutScreen() {
  const { c } = useTheme();
  const router = useRouter();
  const f = useFormat();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { countWarmups } = useResource(settings);
  const { version } = useResource(training);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- read again when saved training changes
  const w = useMemo(() => getWorkout(getStore(), id), [id, version]);
  const back = () => router.back();
  if (!w) return <Screen title="" onBack={back}><EmptyState icon="info" title={t('history.missing')} /></Screen>;

  const totals = workoutTotals(w.exercises, { countWarmups, bodyWeightKg: w.bodyWeightKg });
  const records = recordsIn(w);
  const loads = muscleLoads(w.exercises);
  const tags = new Map<string, RecordKind>();
  for (const { event } of records) if (event.setId && !tags.has(event.setId)) tags.set(event.setId, event.kind);
  const muscles = (Object.entries(muscleSets(w.exercises, { countWarmups })) as [Muscle, number][]).sort((a, b) => b[1] - a[1]);
  return (
    <Screen title={w.title} onBack={back}>
      <View style={{ paddingHorizontal: size.gutter, gap: space[4] }}>
        <T color="textMuted">{t('day.at', { day: f.day(w.localDate, today()), time: f.time(w.startedAt, w.timeZone) })}</T>
        {!!w.description && <T>{w.description}</T>}
        <StatRow stats={[
          { label: t('workout.time'), value: f.length(w.durationS) },
          { label: t('workout.volume'), value: f.totalKg(totals.volumeKg) },
          { label: t('workout.sets'), value: String(totals.sets) },
          ...(records.length ? [{ label: t('workout.records'), value: String(records.length) }] : []),
        ]} />
      </View>
      {w.exercises.map((e) => (
        <ExerciseCard key={e.id} name={e.name} figure={figureOf(e.exerciseId)} note={e.note} load={e.equipment === 'dumbbell' ? e.loadEntry : undefined} onName={() => router.push({ pathname: '/exercises/[id]', params: { id: e.exerciseId } })}>
          <SetList exerciseId={e.exerciseId} type={e.type} loadEntry={e.loadEntry} sets={e.sets} records={tags} />
        </ExerciseCard>
      ))}
      {muscles.length > 0 && (
        <View style={{ backgroundColor: c.surface, paddingVertical: space[4], paddingHorizontal: size.gutter, gap: space[4] }}>
          <View accessible accessibilityRole="image" accessibilityLabel={musclesText(loads)} style={{ flexDirection: 'row', justifyContent: 'center', gap: space[5] }}>
            <BodyDiagram side="front" height={180} loads={loads} label="" />
            <BodyDiagram side="back" height={180} loads={loads} label="" />
          </View>
          <SplitBars title={t('history.muscles')} rows={muscles.map(([m, n]) => ({ label: muscleName(m), value: n }))} format={f.count} />
        </View>
      )}
    </Screen>
  );
}
