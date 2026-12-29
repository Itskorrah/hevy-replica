import { isClockOver, isForgotten, isLogged, lengthS, routineChanges, sessionTotals, type Clock, type Session } from '@log/core';
import { BodyDiagram, Button, Chip, clock as showClock, IconButton, Press, space, T, useNow, useTheme, WorkoutFigures } from '@log/design';
import { useKeepAwake } from 'expo-keep-awake';
import { useRouter } from 'expo-router';
import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { bodyWeightOn } from '../../db/body';
import { getStore, settings } from '../../lib/boot';
import { live, muscleLoads, routines, today } from '../../lib/data';
import { t } from '../../lib/i18n';
import { useResource } from '../../lib/live';
import { useFormat, useWorkout } from '../../lib/use';
import { Bench } from './Bench';
import { clockSeconds } from './ClockSheet';
import { DeskProvider, desks } from './desk';
import { RestDock } from './Docks';
import type { Ask } from './Sheets';

const { editor } = desks.live;

/** S13. Nothing is shown once the workout is saved or discarded: the screen is on its way out then. */
export function LoggerScreen() {
  const { c } = useTheme();
  const { session, failed } = useWorkout();
  return session ? <DeskProvider value={desks.live}><Logger session={session} failed={failed} /></DeskProvider> : <View style={{ flex: 1, backgroundColor: c.bg }} />;
}

function Logger({ session, failed }: { session: Session; failed: boolean }) {
  const { c, large } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { keepAwake } = useResource(settings);
  const [ask, setAsk] = useState<Ask | null>(null);
  const weigh = () => bodyWeightOn(getStore(), today());
  const [bodyWeightKg, setBodyWeight] = useState(weigh);
  const ended = useRef<number | undefined>(undefined);

  useEffect(() => {
    const check = () => {
      const { session: now } = live.get();
      if (now && isForgotten(now, Date.now())) setAsk({ kind: 'forgotten' });
    };
    check();
    const change = AppState.addEventListener('change', (state) => { if (state === 'active') check(); });
    return () => change.remove();
  }, []);

  const minimise = () => {
    editor.close();
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };
  const pull = Gesture.Pan().activeOffsetY(12).onEnd((e) => {
    if (e.translationY > 60 || e.velocityY > 800) scheduleOnRN(minimise);
  });
  const goSave = (endedAt?: number) => {
    const now = live.get().session;
    // Deleted meanwhile, on this phone or another: then there is nothing to ask.
    const routine = now && routines.get().byId.get(now.routineId ?? '');
    ended.current = endedAt;
    if (routine && routineChanges(routine, now.exercises).structure) setAsk({ kind: 'routine' });
    else leave(false);
  };
  const leave = (structure: boolean) => {
    setAsk(null);
    if (!live.send({ type: 'finish', endedAt: ended.current })) return;
    if (structure) live.send({ type: 'update_routine', structure });
    router.push('/workout/save');
  };
  const finish = () => {
    editor.close();
    // A running stopwatch belongs to a set that may be complete with it.
    live.send({ type: 'stop_watch' });
    const sets = live.get().session?.exercises.flatMap((e) => e.sets.map((s) => isLogged(s, e.type))) ?? [];
    if (!sets.includes(true)) setAsk({ kind: 'nothing' });
    else if (sets.includes(false)) setAsk({ kind: 'finish' });
    else goSave();
  };
  const discard = () => {
    setAsk(null);
    if (live.discard()) minimise();
  };
  const open = (next: Ask) => () => { editor.close(); setAsk(next); };

  const { rest } = session;
  const rested = rest && session.exercises.find((e) => e.sets.some((s) => s.id === rest.setId));
  const figures = <Figures session={session} bodyWeightKg={bodyWeightKg} onBody={open({ kind: 'body' })} />;
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      {keepAwake && <Awake />}
      <View style={{ paddingTop: insets.top, backgroundColor: c.surface }}>
        <GestureDetector gesture={pull}>
          <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 52, paddingStart: space[1], paddingEnd: space[3], gap: space[1] }}>
            <IconButton icon="down" label={t('workout.minimise')} onPress={minimise} />
            <View style={{ flex: 1 }}><T kind="title" accessibilityRole="header" numberOfLines={1} maxFontSizeMultiplier={1.6}>{session.title || t('workout.untitled')}</T></View>
            <ClockButton clock={session.clock} onPress={open({ kind: 'clock' })} />
            <Button label={t('workout.finish')} small onPress={finish} />
          </View>
        </GestureDetector>
        {!large && figures}
      </View>
      <Bench
        session={session} failed={failed} bodyWeightKg={bodyWeightKg} top={large && figures}
        dock={rest && <RestDock rest={rest} onTime={() => { if (rested) setAsk({ kind: 'rest', exerciseId: rested.id }); }} />}
        end={<>
          <View style={!large && { flex: 1 }}><Button label={t('workout.settings')} icon="settings" variant="neutral" full onPress={open({ kind: 'settings' })} /></View>
          <View style={!large && { flex: 1 }}><Button label={t('workout.discard')} variant="danger" full onPress={open({ kind: 'discard' })} /></View>
        </>}
        ask={ask} onAsk={setAsk} onFinish={goSave} onRoutine={leave} onDiscard={discard} onWeighed={() => setBodyWeight(weigh())}
      />
    </View>
  );
}

function Awake() {
  useKeepAwake();
  return null;
}

/** The clock of S22: an icon, or its time while it is in use. */
function ClockButton({ clock, onPress }: { clock: Clock | null; onPress: () => void }) {
  const now = useNow(!!clock && clock.startedAt !== null, 500);
  if (!clock) return <IconButton icon="clock" label={t('clock.title')} onPress={onPress} />;
  return <Chip icon="clock" label={showClock(clockSeconds(clock, now))} selected={isClockOver(clock, now)} onPress={onPress} maxScale={1.3} />;
}

/** Time, volume and sets. Apart from the rest, because the time changes every second. */
const Figures = memo(function Figures({ session, bodyWeightKg, onBody }: { session: Session; bodyWeightKg: number | null; onBody: () => void }) {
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
        <Press onPress={onBody} accessibilityLabel={t('workout.muscles')} style={{ flexDirection: 'row', gap: space[1] }}>
          <BodyDiagram side="front" height={48} loads={loads} label="" />
          <BodyDiagram side="back" height={48} loads={loads} label="" />
        </Press>
      }
    />
  );
});
