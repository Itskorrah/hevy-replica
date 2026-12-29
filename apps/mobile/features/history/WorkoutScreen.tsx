import { fromWorkout, isChanged, localDateIn, workoutTotals, type RecordKind, type Workout } from '@log/core';
import { ConfirmDialog, EmptyState, ExerciseCard, IconButton, Linked, ListRow, MediaCarousel, Sheet, size, space, StatRow, T, useTheme } from '@log/design';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { deleteWorkout, getWorkout } from '../../db/workouts';
import { getStore, settings } from '../../lib/boot';
import { figureOf, past, recordsIn, today, training, trainingChanged } from '../../lib/data';
import { t } from '../../lib/i18n';
import { useResource } from '../../lib/live';
import { notify } from '../../lib/notice';
import { useFormat } from '../../lib/use';
import { MediaViewer, useMedia } from '../shared/MediaViewer';
import { Screen } from '../shell/Screen';
import { fromWorkout as routineOf, useEditRoutine } from '../routines/useEditRoutine';
import { repeat, useStart } from '../workout/useStart';
import { Muscles } from './Muscles';
import { SetList } from './SetList';

/** S25, your own workout. */
export function WorkoutScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { version } = useResource(training);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- read again when saved training changes
  const w = useMemo(() => getWorkout(getStore(), id), [id, version]);
  if (!w) return <Screen title="" onBack={() => router.back()}><EmptyState icon="info" title={t('history.missing')} /></Screen>;
  return <Own w={w} />;
}

function Own({ w }: { w: Workout }) {
  const { c } = useTheme();
  const router = useRouter();
  const f = useFormat();
  const { countWarmups } = useResource(settings);
  const media = useMedia(w.media);
  const { start, dialog } = useStart();
  const routine = useEditRoutine();
  const [menu, setMenu] = useState(false);
  const [ask, setAsk] = useState<'delete' | 'unsaved' | null>(null);
  const [open, setOpen] = useState<string | null>(null);

  const edit = (fresh: boolean) => {
    setAsk(null);
    if (fresh && !past.load(fromWorkout(w, getStore().now()))) return;
    router.push('/workouts/edit');
  };
  const wantEdit = () => {
    setMenu(false);
    const { session } = past.get();
    // The app was closed in the middle of changing a workout.
    if (session && isChanged(session)) setAsk('unsaved');
    else edit(true);
  };
  const remove = () => {
    setAsk(null);
    router.back();
    deleteWorkout(getStore(), w.id);
    trainingChanged();
    notify(t('history.deleted'));
  };

  const totals = workoutTotals(w.exercises, { countWarmups, bodyWeightKg: w.bodyWeightKg });
  const records = recordsIn(w);
  const tags = new Map<string, RecordKind>();
  for (const { event } of records) if (event.setId && !tags.has(event.setId)) tags.set(event.setId, event.kind);
  const unsaved = past.get().session;
  return (
    <Screen title={w.title} onBack={() => router.back()} end={<IconButton icon="more" label={t('history.menu')} onPress={() => setMenu(true)} />}>
      <View style={{ paddingHorizontal: size.gutter, gap: space[4] }}>
        <T color="textMuted">{t('day.at', { day: f.day(localDateIn(w.startedAt, w.timeZone), today()), time: f.time(w.startedAt, w.timeZone) })}</T>
        {!!w.description && <Linked>{w.description}</Linked>}
        <StatRow stats={[
          { label: t('workout.time'), value: f.length(w.durationS) },
          { label: t('workout.volume'), value: f.totalKg(totals.volumeKg) },
          { label: t('workout.sets'), value: String(totals.sets) },
          ...(records.length ? [{ label: t('workout.records'), value: String(records.length) }] : []),
        ]} />
      </View>
      {media.length > 0 && <MediaCarousel items={media} onOpen={setOpen} />}
      {w.exercises.map((e) => (
        <ExerciseCard key={e.id} name={e.name} figure={figureOf(e.exerciseId)} note={e.note} load={e.equipment === 'dumbbell' ? e.loadEntry : undefined} onName={() => router.push({ pathname: '/exercises/[id]', params: { id: e.exerciseId } })}>
          <SetList exerciseId={e.exerciseId} type={e.type} loadEntry={e.loadEntry} sets={e.sets} records={tags} />
        </ExerciseCard>
      ))}
      <View style={{ backgroundColor: c.surface, paddingVertical: space[4], paddingHorizontal: size.gutter }}><Muscles exercises={w.exercises} /></View>
      {menu && (
        <Sheet open title={w.title} onClose={() => setMenu(false)}>
          <ListRow title={t('history.edit')} icon="edit" onPress={wantEdit} />
          <ListRow title={t('history.repeat')} detail={t('history.repeat.detail')} icon="history" onPress={() => { setMenu(false); start(repeat(w)); }} />
          <ListRow title={t('history.toRoutine')} icon="train" onPress={() => { setMenu(false); routine.edit(routineOf(w)); }} />
          <ListRow title={t('history.delete')} icon="trash" danger onPress={() => { setMenu(false); setAsk('delete'); }} />
        </Sheet>
      )}
      <ConfirmDialog
        open={ask === 'delete'} title={t('history.delete.title')} message={t('history.delete.detail')} confirm={t('history.delete')} cancel={t('common.cancel')} destructive
        onConfirm={remove} onCancel={() => setAsk(null)}
      />
      <ConfirmDialog
        open={ask === 'unsaved'} title={t('edit.found.title')} message={t('edit.found.detail', { title: unsaved?.title || t('workout.untitled') })} confirm={t('edit.found.continue')} cancel={t('common.cancel')}
        onConfirm={() => edit(false)} onCancel={() => setAsk(null)} extra={{ label: t('edit.found.drop'), onPress: () => edit(true) }}
      />
      {routine.dialog}
      {dialog}
      <MediaViewer media={w.media} id={open} onClose={() => setOpen(null)} />
    </Screen>
  );
}
