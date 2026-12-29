import { estimateS, isChanged, toRoutine, type Session } from '@log/core';
import { Button, ConfirmDialog, Header, size, space, T, TextField, useTheme } from '@log/design';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { BackHandler, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getRoutine, lastPlace, saveRoutine } from '../../db/routines';
import { getStore } from '../../lib/boot';
import { planned, routines } from '../../lib/data';
import { t } from '../../lib/i18n';
import { notify } from '../../lib/notice';
import { suggestTitle } from '../../lib/title';
import { useFormat } from '../../lib/use';
import { usualRest } from '../workout/add';
import { Bench } from '../workout/Bench';
import { DeskProvider, desks, useSession } from '../workout/desk';
import { SaveButton, SaveFailed } from '../workout/Details';
import type { Ask } from '../workout/Sheets';

const { editor } = desks.routine;

/** S12. A routine on the same bench as a workout, without ticks and last values. */
export function RoutineEditScreen() {
  return <DeskProvider value={desks.routine}><Open /></DeskProvider>;
}

function Open() {
  const { c } = useTheme();
  const router = useRouter();
  const { session, failed } = useSession();
  // An old address can lead here while nothing is open.
  useEffect(() => { if (!planned.get().session) router.dismissTo('/train'); }, [router]);
  return session ? <Edit session={session} failed={failed} /> : <View style={{ flex: 1, backgroundColor: c.bg }} />;
}

function Edit({ session, failed }: { session: Session; failed: boolean }) {
  const { c } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [ask, setAsk] = useState<Ask | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [title, setTitle] = useState(session.title);
  const [known] = useState(() => !!getRoutine(getStore(), session.id));
  const suggested = suggestTitle(session.exercises, null);

  // Someone who makes a new routine wants to choose exercises first.
  const empty = useRef(!known && !session.exercises.length && !isChanged(session));
  useEffect(() => {
    if (empty.current) router.push({ pathname: '/exercises/pick', params: { desk: 'routine' } });
    empty.current = false;
  }, [router]);

  const close = () => {
    setLeaving(false);
    editor.close();
    router.back();
    planned.discard();
  };
  const back = () => {
    editor.close();
    const now = planned.get().session;
    if (now && isChanged(now)) setLeaving(true);
    else close();
  };
  useEffect(() => {
    const press = BackHandler.addEventListener('hardwareBackPress', () => { back(); return true; });
    return () => press.remove();
  });

  const save = () => {
    editor.close();
    const now = planned.get().session;
    if (!now) return;
    if (!now.exercises.length) return setAsk({ kind: 'nothing' });
    const { byId, folders } = routines.get();
    // The folder may be gone meanwhile, deleted on another phone.
    const folderId = folders.some((f) => f.id === now.folderId) ? now.folderId ?? null : null;
    const old = byId.get(now.id);
    const position = old && old.folderId === folderId ? old.position : lastPlace(getStore(), folderId);
    try {
      saveRoutine(getStore(), { ...toRoutine(now, { title: now.title.trim() || suggested, position }), folderId });
    } catch (error) {
      console.error(error);
      return setSaveFailed(true);
    }
    routines.refresh();
    close();
    notify(t('routine.saved'));
  };
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Header title={t(known ? 'routine.title.edit' : 'routine.title.new')} topInset={insets.top} start={<Button label={t('common.cancel')} variant="text" small onPress={back} />} end={<SaveButton onPress={save} />} />
      {saveFailed && <SaveFailed onRetry={save} />}
      <Bench
        session={session} failed={failed} bodyWeightKg={null}
        top={
          <View style={{ paddingHorizontal: size.gutter, paddingTop: space[2], paddingBottom: space[2] }}>
            <TextField label={t('routine.name')} value={title} placeholder={suggested} maxLength={120} onChange={(text) => { setTitle(text); planned.send({ type: 'edit_workout', values: { title: text } }); }} />
          </View>
        }
        end={session.exercises.length > 0 && <Summary session={session} />}
        ask={ask} onAsk={setAsk} onFinish={save} onDiscard={close} onWeighed={() => undefined}
      />
      <ConfirmDialog
        open={leaving} title={t('routine.unsaved.title')} message={t('routine.unsaved.detail')} confirm={t('routine.unsaved.drop')} cancel={t('routine.unsaved.keep')} destructive
        onConfirm={close} onCancel={() => setLeaving(false)}
      />
    </View>
  );
}

function Summary({ session }: { session: Session }) {
  const f = useFormat();
  const planned = session.exercises.map((e) => ({ restSeconds: e.restSeconds ?? usualRest(e.exerciseId), sets: e.sets }));
  return (
    <T color="textMuted" align="center" style={{ flex: 1, paddingVertical: space[3] }}>
      {t('routine.summary', {
        exercises: t('routine.exercises', { count: session.exercises.length }), sets: t('history.sets', { count: planned.reduce((n, e) => n + e.sets.length, 0) }), time: f.length(estimateS(planned, 0)),
      })}
    </T>
  );
}
