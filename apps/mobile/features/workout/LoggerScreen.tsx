import { lengthS, sessionTotals, type RecordKind, type Session } from '@log/core';
import { Banner, BodyDiagram, Button, EmptyState, IconButton, size, space, T, useNow, useTheme, WorkoutFigures } from '@log/design';
import { randomUUID } from 'expo-crypto';
import * as Haptics from 'expo-haptics';
import { useKeepAwake } from 'expo-keep-awake';
import { useRouter } from 'expo-router';
import { memo, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { AppState, ScrollView, View, type ScrollViewInstance } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { bodyWeightOn } from '../../db/body';
import { getStore, settings } from '../../lib/boot';
import { live, muscleLoads, today } from '../../lib/data';
import { findSet } from '../../lib/editor';
import { recordName } from '../../lib/format';
import { t } from '../../lib/i18n';
import { useResource } from '../../lib/live';
import { useFormat, useWorkout } from '../../lib/use';
import { supersetsOf } from './add';
import { KeypadDock, RestDock } from './Docks';
import { editor, liveRecords } from './editor';
import { ExerciseSection, type Actions, type ViewHandle } from './ExerciseSection';
import { Sheets, type Ask } from './Sheets';

const MAX_SETS = 150;

/** S13. Nothing is shown once the workout is saved or discarded: the screen is on its way out then. */
export function LoggerScreen() {
  const { c } = useTheme();
  const { session, failed } = useWorkout();
  return session ? <Logger session={session} failed={failed} /> : <View style={{ flex: 1, backgroundColor: c.bg }} />;
}

function Logger({ session, failed }: { session: Session; failed: boolean }) {
  const { c, large } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const edit = useSyncExternalStore(editor.subscribe, editor.get);
  const { keepAwake } = useResource(settings);
  const [ask, setAsk] = useState<Ask | null>(null);
  const [record, setRecord] = useState<{ kind: RecordKind; name: string; at: number } | null>(null);
  const bodyWeightKg = useMemo(() => bodyWeightOn(getStore(), today()), []);
  const supersets = useMemo(() => supersetsOf(session.exercises), [session.exercises]);

  const list = useRef<ScrollViewInstance>(null);
  const content = useRef<ViewHandle>(null);
  const rows = useRef(new Map<string, ViewHandle>());
  const view = useRef({ y: 0, height: 0 });

  const actions = useMemo((): Actions => {
    const question = (next: Ask) => { editor.close(); setAsk(next); };
    return {
      place: (id, v) => void (v ? rows.current.set(id, v) : rows.current.delete(id)),
      cell: editor.open,
      tick(id) {
        if (editor.tick(id) !== 'logged') return;
        const now = live.get().session;
        const hit = findSet(now, id);
        const kind = now && hit && settings.get().livePrBanner ? liveRecords(hit.exercise, now, bodyWeightKg).get(id) : undefined;
        if (hit && kind) setRecord({ kind, name: hit.exercise.name, at: Date.now() });
        void (kind ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success) : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium));
      },
      mark: (setId) => question({ kind: 'mark', setId }),
      remove(setId) {
        if (editor.get()?.setId === setId) editor.close();
        live.send({ type: 'delete_set', setId });
      },
      addSet(exerciseId) {
        editor.close();
        const sets = live.get().session?.exercises.reduce((n, e) => n + e.sets.length, 0) ?? 0;
        if (sets >= MAX_SETS) setAsk({ kind: 'limit' });
        else live.send({ type: 'add_set', exerciseId, setId: randomUUID() });
      },
      menu: (exerciseId) => question({ kind: 'menu', exerciseId }),
      note: (exerciseId) => question({ kind: 'note', exerciseId }),
      rest: (exerciseId) => question({ kind: 'rest', exerciseId }),
      open: (id) => { editor.close(); router.push({ pathname: '/exercises/[id]', params: { id } }); },
    };
  }, [bodyWeightKg, router]);

  // Digits typed a moment ago are stored before the system may stop the app.
  useEffect(() => {
    const change = AppState.addEventListener('change', (state) => { if (state !== 'active') editor.flush(); });
    return () => { change.remove(); editor.close(); };
  }, []);

  useEffect(() => {
    if (!record) return;
    const hide = setTimeout(() => setRecord(null), 4000);
    return () => clearTimeout(hide);
  }, [record]);

  /** Brings the row being typed into above the keypad. */
  const reveal = (setId: string | undefined) => {
    const row = setId && rows.current.get(setId);
    if (!row || !content.current) return;
    row.measureLayout(content.current, (_x, y, _w, h) => {
      const { y: top, height } = view.current;
      if (y < top + space[4]) list.current?.scrollTo({ y: Math.max(0, y - space[7]) });
      else if (y + h > top + height - space[4]) list.current?.scrollTo({ y: y + h - height + space[7] });
    });
  };
  const editing = edit?.setId;
  useEffect(() => {
    // After the keypad has taken its room.
    const frame = requestAnimationFrame(() => reveal(editing));
    return () => cancelAnimationFrame(frame);
  }, [editing]);

  const minimise = () => {
    editor.close();
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };
  const pull = Gesture.Pan().activeOffsetY(12).onEnd((e) => {
    if (e.translationY > 60 || e.velocityY > 800) scheduleOnRN(minimise);
  });
  const goSave = () => {
    setAsk(null);
    if (live.send({ type: 'finish' })) router.push('/workout/save');
  };
  const finish = () => {
    editor.close();
    const sets = live.get().session?.exercises.flatMap((e) => e.sets) ?? [];
    if (!sets.some((s) => s.done)) setAsk({ kind: 'nothing' });
    else if (sets.some((s) => !s.done)) setAsk({ kind: 'finish' });
    else goSave();
  };
  const discard = () => {
    setAsk(null);
    if (live.discard()) minimise();
  };

  const figures = <Figures session={session} bodyWeightKg={bodyWeightKg} />;
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      {keepAwake && <Awake />}
      <View style={{ paddingTop: insets.top, backgroundColor: c.surface }}>
        <GestureDetector gesture={pull}>
          <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 52, paddingStart: space[1], paddingEnd: space[3] }}>
            <IconButton icon="down" label={t('workout.minimise')} onPress={minimise} />
            <View style={{ flex: 1 }}><T kind="title" accessibilityRole="header" numberOfLines={1} maxFontSizeMultiplier={1.6}>{session.title || t('workout.untitled')}</T></View>
            <Button label={t('workout.finish')} small onPress={finish} />
          </View>
        </GestureDetector>
        {!large && figures}
      </View>
      {failed && <View style={{ padding: space[2] }}><Banner kind="error" title={t('workout.full')} onDismiss={live.settle} /></View>}
      <View style={{ flex: 1 }}>
        <ScrollView
          ref={list}
          keyboardShouldPersistTaps="handled"
          scrollEventThrottle={64}
          onScroll={(e) => { view.current.y = e.nativeEvent.contentOffset.y; }}
          onLayout={(e) => { view.current.height = e.nativeEvent.layout.height; reveal(editor.get()?.setId); }}
        >
          <View ref={content} collapsable={false} style={{ gap: 10, paddingBottom: space[5] + insets.bottom, width: '100%', maxWidth: size.readable, alignSelf: 'center' }}>
            {large && figures}
            {session.exercises.map((e) => (
              <ExerciseSection
                key={e.id} exercise={e} sessionId={session.id} startedAt={session.startedAt} routineId={session.routineId} bodyWeightKg={bodyWeightKg}
                superset={supersets.get(e.id)} edit={edit?.exerciseId === e.id ? edit : null} actions={actions}
              />
            ))}
            {!session.exercises.length && <EmptyState icon="train" title={t('workout.empty.title')} detail={t('workout.empty.detail')} />}
            <View style={{ paddingHorizontal: size.gutter, gap: space[2] }}>
              <Button label={t('workout.add')} icon="plus" full onPress={() => { editor.close(); router.push('/exercises/pick'); }} />
              <Button label={t('workout.discard')} variant="danger" full onPress={() => { editor.close(); setAsk({ kind: 'discard' }); }} />
            </View>
          </View>
        </ScrollView>
        {record && (
          <View pointerEvents="box-none" style={{ position: 'absolute', top: space[2], start: space[2], end: space[2] }}>
            <Banner key={record.at} kind="record" title={recordName(record.kind)} detail={record.name} onDismiss={() => setRecord(null)} />
          </View>
        )}
      </View>
      {edit ? <KeypadDock session={session} edit={edit} onLog={actions.tick} /> : session.rest && <RestDock rest={session.rest} />}
      <Sheets session={session} ask={ask} onAsk={setAsk} onFinish={goSave} onDiscard={discard} />
    </View>
  );
}

function Awake() {
  useKeepAwake();
  return null;
}

/** Time, volume and sets. Apart from the rest, because the time changes every second. */
const Figures = memo(function Figures({ session, bodyWeightKg }: { session: Session; bodyWeightKg: number | null }) {
  const f = useFormat();
  const now = useNow(session.pausedAt === null && !session.finishing, 1000);
  const { countWarmups } = useResource(settings);
  const totals = useMemo(() => sessionTotals(session, { countWarmups, bodyWeightKg }), [session, countWarmups, bodyWeightKg]);
  const loads = useMemo(() => muscleLoads(session.exercises.map((e) => ({ ...e, sets: e.sets.filter((s) => s.done) }))), [session.exercises]);
  const seconds = lengthS(session, now);
  const paused = session.pausedAt !== null;
  return (
    <WorkoutFigures
      figures={[
        {
          key: 'time', label: t(paused ? 'workout.paused' : 'workout.time'), value: f.clock(seconds), spoken: f.spokenTime(seconds), muted: paused,
          onPress: () => void live.send({ type: paused ? 'resume' : 'pause' }),
        },
        { key: 'volume', label: t('workout.volume'), value: f.totalKg(totals.volumeKg) },
        { key: 'sets', label: t('workout.sets'), value: String(totals.sets) },
      ]}
      end={
        <View accessible={false} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={{ flexDirection: 'row', gap: space[1] }}>
          <BodyDiagram side="front" height={48} loads={loads} label="" />
          <BodyDiagram side="back" height={48} loads={loads} label="" />
        </View>
      }
    />
  );
});
