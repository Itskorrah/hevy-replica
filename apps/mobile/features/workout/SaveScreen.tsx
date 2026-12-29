import { localDateIn, routineAfter, toWorkout, usesRange, type Session } from '@log/core';
import { Button, ConfirmDialog, ListGroup, ListRow, size, useTheme } from '@log/design';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { BackHandler, View } from 'react-native';
import { randomUUID } from 'expo-crypto';
import { bodyWeightOn } from '../../db/body';
import { saveRoutine } from '../../db/routines';
import { getStore, settings } from '../../lib/boot';
import { live, routines, trainingChanged } from '../../lib/data';
import { t } from '../../lib/i18n';
import { suggestTitle } from '../../lib/title';
import { useWorkout } from '../../lib/use';
import { Screen } from '../shell/Screen';
import { DeskProvider, desks } from './desk';
import { Details, SaveButton, SaveFailed } from './Details';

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
  return session?.finishing ? <DeskProvider value={desks.live}><Save session={session} /></DeskProvider> : <View style={{ flex: 1, backgroundColor: c.bg }} />;
}

export const suggestedTitle = (s: Session) => suggestTitle(s.exercises.map((e) => ({ ...e, sets: e.sets.filter((x) => x.done) })), new Date(s.startedAt).getHours());

function Save({ session }: { session: Session }) {
  const router = useRouter();
  const [suggested] = useState(() => suggestedTitle(session));
  const [failed, setFailed] = useState(false);
  const [discarding, setDiscarding] = useState(false);
  const localDate = localDateIn(session.startedAt, session.timeZone);
  const bodyWeightKg = useMemo(() => bodyWeightOn(getStore(), localDate), [localDate]);

  const routine = routines.get().byId.get(session.routineId ?? '');
  const update = session.finishing?.routine ?? { structure: false, values: true };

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
    const workout = toWorkout(session, { now: getStore().now(), title: session.title.trim() || suggested, localDate, bodyWeightKg, visibility: settings.get().defaultWorkoutVisibility });
    const after = routine && routineAfter(routine, session.exercises, update, randomUUID);
    const changed = after !== routine;
    if (!live.complete(workout, { also: () => { if (after && changed) saveRoutine(getStore(), after); } })) return setFailed(true);
    if (changed) routines.refresh();
    trainingChanged();
    router.replace({ pathname: '/workout/done/[id]', params: { id: workout.id } });
  };
  const discard = () => {
    setDiscarding(false);
    if (live.discard()) router.dismissTo('/');
  };

  return (
    <Screen title={t('save.title')} onBack={back} end={<SaveButton onPress={save} />}>
      {failed && <SaveFailed onRetry={save} />}
      <Details session={session} suggested={suggested} bodyWeightKg={bodyWeightKg} />
      {routine && !routine.exercises.every(usesRange) && (
        <ListGroup><ListRow kind="toggle" title={t('routine.values')} detail={t('routine.values.detail', { title: routine.title })} on={update.values} onChange={(values) => void live.send({ type: 'update_routine', values })} /></ListGroup>
      )}
      <View style={{ paddingHorizontal: size.gutter }}><Button label={t('workout.discard')} variant="danger" full onPress={() => setDiscarding(true)} /></View>
      <ConfirmDialog
        open={discarding} title={t('workout.discard.title')} message={t('workout.discard.detail')} confirm={t('workout.discard')} cancel={t('workout.keep')} destructive
        onConfirm={discard} onCancel={() => setDiscarding(false)}
      />
    </Screen>
  );
}
