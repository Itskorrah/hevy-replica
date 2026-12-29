import { isChanged, isLogged, localDateIn, toWorkout, type RecordEvent, type Session } from '@log/core';
import { Button, ConfirmDialog, Header, IconButton, useTheme } from '@log/design';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { BackHandler, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { bodyWeightOn } from '../../db/body';
import { getWorkout } from '../../db/workouts';
import { getStore, settings } from '../../lib/boot';
import { past, recordsOf, trainingChanged } from '../../lib/data';
import { t } from '../../lib/i18n';
import { notify } from '../../lib/notice';
import { Bench } from './Bench';
import { DeskProvider, desks, useSession } from './desk';
import { Details, SaveButton, SaveFailed } from './Details';
import { suggestedTitle } from './SaveScreen';
import type { Ask } from './Sheets';

const { editor } = desks.past;

/** S26. An earlier workout on the same bench as today's, without ticks and rests. Also a new one for a past day. */
export function EditScreen() {
  return <DeskProvider value={desks.past}><Open /></DeskProvider>;
}

function Open() {
  const { c } = useTheme();
  const router = useRouter();
  const { session, failed } = useSession();
  // An old address can lead here while nothing is open.
  useEffect(() => { if (!past.get().session) router.dismissTo('/'); }, [router]);
  return session ? <Edit session={session} failed={failed} /> : <View style={{ flex: 1, backgroundColor: c.bg }} />;
}

const recordsNow = (exercises: { exerciseId: string }[]) =>
  JSON.stringify([...new Set(exercises.map((e) => e.exerciseId))].sort().map((exerciseId) => {
    const e = [...exercises].find((x) => x.exerciseId === exerciseId) as Parameters<typeof recordsOf>[0];
    return recordsOf(e).map((r: RecordEvent) => [r.kind, r.value, r.workoutId, r.current]);
  }));

function Edit({ session, failed }: { session: Session; failed: boolean }) {
  const { c } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [ask, setAsk] = useState<Ask | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [old] = useState(() => getWorkout(getStore(), session.id));
  const [suggested] = useState(() => suggestedTitle(session));
  const localDate = localDateIn(session.startedAt, session.timeZone);
  // What someone weighed then belongs to the workout, and does not change with it.
  const bodyWeightKg = useMemo(() => (old ? old.bodyWeightKg : bodyWeightOn(getStore(), localDate)), [old, localDate]);

  const close = () => {
    setLeaving(false);
    editor.close();
    router.back();
    past.discard();
  };
  const back = () => {
    editor.close();
    const now = past.get().session;
    if (now && isChanged(now)) setLeaving(true);
    else close();
  };
  useEffect(() => {
    const press = BackHandler.addEventListener('hardwareBackPress', () => { back(); return true; });
    return () => press.remove();
  });

  const write = () => {
    setAsk(null);
    past.send({ type: 'complete_open' });
    const now = past.get().session;
    if (!now) return;
    const workout = toWorkout(now, { now: getStore().now(), title: now.title.trim() || suggested, localDate, bodyWeightKg, visibility: settings.get().defaultWorkoutVisibility });
    const touched = [...(old?.exercises ?? []), ...workout.exercises];
    const before = recordsNow(touched);
    if (!past.complete(workout, { source: 'manual' })) return setSaveFailed(true);
    trainingChanged();
    router.back();
    notify(t(recordsNow(touched) === before ? 'edit.saved' : 'edit.records'));
  };
  const save = () => {
    editor.close();
    // Nothing here is ticked by hand: a set with its values was done.
    past.send({ type: 'complete_open' });
    const sets = past.get().session?.exercises.flatMap((e) => e.sets.map((s) => isLogged(s, e.type))) ?? [];
    if (!sets.includes(true)) setAsk({ kind: 'nothing' });
    else if (sets.includes(false)) setAsk({ kind: 'finish' });
    else write();
  };
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Header title={t(old ? 'edit.title' : 'edit.new')} topInset={insets.top} start={<IconButton icon="close" label={t('common.close')} onPress={back} />} end={<SaveButton onPress={save} />} />
      {saveFailed && <SaveFailed onRetry={write} />}
      <Bench
        session={session} failed={failed} bodyWeightKg={bodyWeightKg}
        top={<Details session={session} suggested={suggested} bodyWeightKg={bodyWeightKg} />}
        end={<View style={{ flex: 1 }}><Button label={t('edit.leave')} variant="text" full onPress={back} /></View>}
        ask={ask} onAsk={setAsk} onFinish={write} onDiscard={close} onWeighed={() => undefined}
      />
      <ConfirmDialog
        open={leaving} title={t('edit.unsaved.title')} message={t('edit.unsaved.detail')} confirm={t('edit.unsaved.drop')} cancel={t('edit.unsaved.keep')} destructive
        onConfirm={close} onCancel={() => setLeaving(false)}
      />
    </View>
  );
}
