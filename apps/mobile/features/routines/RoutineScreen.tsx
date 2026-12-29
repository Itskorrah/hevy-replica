import { estimateS, usualS, workoutTotals, type Routine } from '@log/core';
import { Button, EmptyState, ExerciseCard, IconButton, LineChart, size, space, StatRow, Strip, T, useTheme } from '@log/design';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { routineWorkouts } from '../../db/workouts';
import { getStore, settings } from '../../lib/boot';
import { figureOf, library, routines, routineUses, today, training } from '../../lib/data';
import { t } from '../../lib/i18n';
import { useResource } from '../../lib/live';
import { useFormat, useWorkout } from '../../lib/use';
import { SetList } from '../history/SetList';
import { Screen } from '../shell/Screen';
import { openWorkout, stripOf } from '../shell/WorkoutBar';
import { supersetsOf, usualRest } from '../workout/add';
import { fromRoutine, useStart } from '../workout/useStart';
import { useEditRoutine } from './useEditRoutine';
import { useRoutineMenu } from './useRoutineMenu';

/** S14. */
export function RoutineScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const r = useResource(routines).byId.get(id);
  if (!r) return <Screen title="" onBack={() => router.back()}><EmptyState icon="info" title={t('routine.missing')} /></Screen>;
  return <Own r={r} />;
}

function Own({ r }: { r: Routine }) {
  const { c } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const f = useFormat();
  const { byId } = useResource(library);
  const use = useResource(routineUses).get(r.id);
  const { session } = useWorkout();
  const { start, dialog } = useStart();
  const editing = useEditRoutine();
  const menu = useRoutineMenu({ edit: editing.edit, onDeleted: () => router.back() });
  const supersets = supersetsOf(r.exercises);
  const rests = r.exercises.map((e) => ({ ...e, restSeconds: e.restSeconds ?? usualRest(e.exerciseId) }));
  const usual = usualS(use?.durations ?? []);
  const running = !!session;
  return (
    <Screen
      title={r.title} onBack={() => router.back()} bar={false}
      end={<IconButton icon="more" label={t('routine.menu')} onPress={() => menu.open(r)} />}
      footer={
        <View style={{ padding: size.gutter, paddingBottom: insets.bottom + space[3], backgroundColor: c.surface }}>
          {running
            ? <Button label={t('routine.continue', { title: session.title || t('workout.untitled') })} full onPress={() => openWorkout(router)} />
            : <Button label={t('routine.start')} icon="train" full onPress={() => start(fromRoutine(r))} />}
        </View>
      }
    >
      <View style={{ paddingHorizontal: size.gutter, gap: space[4] }}>
        <T color="textMuted">{use ? t('routine.last', { day: f.day(use.lastDate, today()) }) : t('routine.never')}</T>
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants"><Strip groups={stripOf(r.exercises.map((e) => ({ sets: e.sets.map((s) => ({ ...s, rpe: null, done: false, completedAt: null, target: false })) })))} height={36} live={false} /></View>
        <StatRow stats={[
          { label: t('library.title'), value: String(r.exercises.length) },
          { label: t('workout.sets'), value: String(r.exercises.reduce((n, e) => n + e.sets.length, 0)) },
          { label: t(usual === null ? 'routine.about' : 'routine.usual'), value: f.length(usual ?? estimateS(rests, 0)) },
        ]} />
      </View>
      <Volume id={r.id} />
      {rests.map((e) => {
        const known = byId.get(e.exerciseId);
        return known && (
          <ExerciseCard
            key={e.id} name={known.name} figure={figureOf(e.exerciseId)} note={e.note} superset={supersets.get(e.id)} rest={e.restSeconds ? f.clock(e.restSeconds) : null}
            warning={known.archivedAt !== null ? t('routine.archived') : undefined}
            onName={() => router.push({ pathname: '/exercises/[id]', params: { id: e.exerciseId } })}
          >
            <SetList exerciseId={e.exerciseId} type={known.type} loadEntry={known.loadEntry} sets={e.sets} />
          </ExerciseCard>
        );
      })}
      {menu.sheets}
      {editing.dialog}
      {dialog}
    </Screen>
  );
}

/** How much was lifted with this routine, each time. Nothing before the second time: one point is no line. */
function Volume({ id }: { id: string }) {
  const f = useFormat();
  const { version } = useResource(training);
  const { countWarmups } = useResource(settings);
  const points = useMemo(() => routineWorkouts(getStore(), id, 30).reverse().map((w) => ({ day: w.localDate, kg: workoutTotals(w.exercises, { countWarmups, bodyWeightKg: w.bodyWeightKg }).volumeKg })),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- read again when saved training changes
    [id, version, countWarmups]);
  if (points.length < 2 || !points.some((p) => p.kg > 0)) return null;
  return (
    <View style={{ paddingHorizontal: size.gutter }}>
      <LineChart title={t('routine.volume')} series={[{ id: 'volume', label: t('workout.volume'), points: points.map((p) => p.kg), tone: 'now' }]} labels={points.map((p) => f.shortDay(p.day))} format={(n) => f.totalKg(n)} />
    </View>
  );
}
