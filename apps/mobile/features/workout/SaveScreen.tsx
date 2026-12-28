import { lengthS, localDateOf, sessionTotals, toWorkout, type Session } from '@log/core';
import { Banner, Button, ConfirmDialog, ListGroup, ListRow, size, space, TextField, useTheme, WorkoutFigures } from '@log/design';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { BackHandler, View } from 'react-native';
import { bodyWeightOn } from '../../db/body';
import { getStore, settings } from '../../lib/boot';
import { live, today, trainingChanged } from '../../lib/data';
import { t } from '../../lib/i18n';
import { useResource } from '../../lib/live';
import { suggestTitle } from '../../lib/title';
import { useFormat, useWorkout } from '../../lib/use';
import { Screen } from '../shell/Screen';

/** S23. The workout in progress stays stored until Save has finished, so nothing is lost here either. */
export function SaveScreen() {
  const { c } = useTheme();
  const router = useRouter();
  const { session } = useWorkout();
  // A link or an old address can lead here while nothing is being finished.
  useEffect(() => {
    if (live.get().session?.finishing) return;
    if (live.get().session) router.replace('/workout');
    else router.dismissTo('/');
  }, [router]);
  return session?.finishing ? <Save session={session} /> : <View style={{ flex: 1, backgroundColor: c.bg }} />;
}

function Save({ session }: { session: Session }) {
  const router = useRouter();
  const f = useFormat();
  const { countWarmups } = useResource(settings);
  const [suggested] = useState(() => suggestTitle(session.exercises.map((e) => ({ ...e, sets: e.sets.filter((s) => s.done) })), new Date(session.startedAt).getHours()));
  const [title, setTitle] = useState(session.title || suggested);
  const [failed, setFailed] = useState(false);
  const [discarding, setDiscarding] = useState(false);
  const date = localDateOf(new Date(session.startedAt));
  const bodyWeightKg = useMemo(() => bodyWeightOn(getStore(), date), [date]);
  const totals = sessionTotals(session, { countWarmups, bodyWeightKg });
  const seconds = lengthS(session, session.finishing?.at ?? session.startedAt);

  const back = () => {
    if (live.send({ type: 'reopen' })) router.back();
  };
  // Android's back button has to take the finish back as well.
  useEffect(() => {
    const press = BackHandler.addEventListener('hardwareBackPress', () => {
      if (live.send({ type: 'reopen' })) router.back();
      return true;
    });
    return () => press.remove();
  }, [router]);
  const save = () => {
    const workout = toWorkout(session, { now: getStore().now(), title: title.trim() || suggested, localDate: date, bodyWeightKg });
    if (!live.complete(workout)) return setFailed(true);
    trainingChanged();
    router.replace({ pathname: '/workout/done/[id]', params: { id: workout.id } });
  };
  const discard = () => {
    setDiscarding(false);
    if (live.discard()) router.dismissTo('/');
  };

  return (
    <Screen title={t('save.title')} onBack={back} end={<View style={{ paddingHorizontal: space[2] }}><Button label={t('common.save')} small onPress={save} /></View>}>
      {failed && <View style={{ paddingHorizontal: space[2] }}><Banner kind="error" title={t('save.failed')} action={{ label: t('failure.retry'), onPress: save }} /></View>}
      <View style={{ paddingHorizontal: size.gutter }}>
        <TextField label={t('save.name')} value={title} placeholder={suggested} maxLength={120} onChange={(text) => { setTitle(text); live.send({ type: 'edit_workout', values: { title: text } }); }} />
      </View>
      <WorkoutFigures
        figures={[
          { key: 'time', label: t('workout.time'), value: f.length(seconds), spoken: f.spokenTime(seconds) },
          { key: 'volume', label: t('workout.volume'), value: f.totalKg(totals.volumeKg) },
          { key: 'sets', label: t('workout.sets'), value: String(totals.sets) },
        ]}
      />
      <ListGroup><ListRow title={t('save.when')} value={t('day.at', { day: f.day(date, today()), time: f.time(session.startedAt, session.timeZone) })} /></ListGroup>
      <View style={{ paddingHorizontal: size.gutter }}>
        <TextField label={t('save.note')} value={session.note} multiline maxLength={4000} onChange={(note) => void live.send({ type: 'edit_workout', values: { note } })} />
      </View>
      <View style={{ paddingHorizontal: size.gutter }}><Button label={t('workout.discard')} variant="danger" full onPress={() => setDiscarding(true)} /></View>
      <ConfirmDialog
        open={discarding} title={t('workout.discard.title')} message={t('workout.discard.detail')} confirm={t('workout.discard')} cancel={t('workout.keep')} destructive
        onConfirm={discard} onCancel={() => setDiscarding(false)}
      />
    </Screen>
  );
}
