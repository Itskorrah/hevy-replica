import { useEffect, type ReactNode } from 'react';
import { I18nManager, StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { clock, secondsLeft, secondsSince } from '../logic/time';
import { radius, size, space, useTheme } from '../theme';
import { Icon } from '../ui/Icon';
import { Press } from '../ui/Press';
import { T } from '../ui/T';
import { useNow } from '../ui/useNow';
import { Button } from './Button';
import { Strip, type StripProps } from './Strip';

export type DockState =
  /** Between sets with no rest running: one tap logs the next set. */
  | { kind: 'next'; exercise: string; detail: string; onLog: () => void }
  | { kind: 'rest'; startedAt: number; endsAt: number; next: string; onAdjust: (seconds: number) => void; onSkip: () => void }
  /** Rest is over. Same button as `next`, plus how long ago it ended. */
  | { kind: 'ready'; since: number; exercise: string; detail: string; onLog: () => void }
  | { kind: 'finish'; detail: string; onFinish: () => void };

/** Fills from full to empty while resting. One transform on the UI thread; steps once a second with reduced motion. */
function Drain({ startedAt, endsAt, now }: { startedAt: number; endsAt: number; now: number }) {
  const { c, reduceMotion } = useTheme();
  const total = Math.max(1, endsAt - startedAt);
  const part = useSharedValue(1);
  useEffect(() => {
    if (reduceMotion) return;
    const left = Math.max(0, endsAt - Date.now());
    part.value = left / total;
    part.value = withTiming(0, { duration: left, easing: Easing.linear });
  }, [endsAt, part, reduceMotion, total]);
  const still = Math.max(0, Math.min(1, (endsAt - now) / total));
  const animated = useAnimatedStyle(() => ({ transform: [{ scaleX: reduceMotion ? still : part.value }] }), [reduceMotion, still]);
  return <Animated.View style={[StyleSheet.absoluteFill, styles.drain, { backgroundColor: c.rest }, animated]} />;
}

function RestKey({ label, a11y, onPress }: { label: ReactNode; a11y: string; onPress: () => void }) {
  const { c, large } = useTheme();
  return (
    <Press onPress={onPress} accessibilityLabel={a11y} style={[styles.restKey, large && styles.grow, { borderColor: c.onRest }]}>
      {typeof label === 'string' ? <T kind="strong" color="onRest" maxFontSizeMultiplier={1.3}>{label}</T> : label}
    </Press>
  );
}

/**
 * The one bar at the bottom of a workout. It always answers "what now?": log this set, rest this long, or finish.
 * Rest is the only colour on the logger, so a glance from the floor tells you which it is.
 */
export function Dock({ state, bottomInset = 0 }: { state: DockState; bottomInset?: number }) {
  const { c, s, large } = useTheme();
  const now = useNow(state.kind === 'rest' || state.kind === 'ready');
  const pad = { paddingBottom: space[3] + bottomInset };

  if (state.kind === 'rest') {
    const left = clock(secondsLeft(state.endsAt, now));
    return (
      <View style={[styles.dock, styles.clip, { backgroundColor: c.restDeep }]}>
        <Drain startedAt={state.startedAt} endsAt={state.endsAt} now={now} />
        <View style={[styles.inner, large && styles.stack, pad]}>
          <View style={!large && styles.grow} accessible accessibilityRole="timer" accessibilityLabel={`${s('dock.restLeft', { time: left })}. ${s('dock.next')}: ${state.next}`}>
            <T kind="figureRest" color="onRest" maxFontSizeMultiplier={1.4}>{left}</T>
            <T kind="small" color="onRest" numberOfLines={large ? 3 : 1}>{state.next}</T>
          </View>
          <View style={styles.keys}>
            <RestKey label="−15" a11y={s('dock.less')} onPress={() => state.onAdjust(-15)} />
            <RestKey label="+15" a11y={s('dock.more')} onPress={() => state.onAdjust(15)} />
            <RestKey label={<Icon name="skip" color="onRest" filled />} a11y={s('dock.skipRest')} onPress={state.onSkip} />
          </View>
        </View>
      </View>
    );
  }

  const title = state.kind === 'finish' ? s('dock.allDone') : state.exercise;
  const over = state.kind === 'ready' ? s('dock.over', { time: clock(secondsSince(state.since, now)) }) : undefined;
  return (
    <View style={[styles.dock, { backgroundColor: c.surfaceRaised, borderTopColor: c.border, borderTopWidth: StyleSheet.hairlineWidth }]}>
      <View style={[styles.inner, large && styles.stack, pad]}>
        <View style={!large && styles.grow} accessible accessibilityLabel={[title, state.detail, over].filter(Boolean).join('. ')}>
          <T kind="small" color="textMuted" numberOfLines={large ? 2 : 1}>
            {over ? `${s('dock.ready')}, ${over}` : title}
          </T>
          <T kind="figure" numberOfLines={large ? 2 : 1} adjustsFontSizeToFit={!large} minimumFontScale={0.75}>{state.detail}</T>
        </View>
        {state.kind === 'finish'
          ? <Button label={s('dock.finish')} onPress={state.onFinish} full={large} />
          : <Button label={s('set.log')} icon="check" onPress={state.onLog} full={large} />}
      </View>
    </View>
  );
}

interface MiniProps extends StripProps {
  title: string;
  startedAt: number;
  rest?: { startedAt: number; endsAt: number };
  onOpen: () => void;
}

/** The minimised workout. Sits directly on the tab bar and turns into the rest colour while resting. */
export function MiniDock({ title, startedAt, rest, onOpen, groups }: MiniProps) {
  const { c, s } = useTheme();
  const now = useNow(true, 500);
  const resting = rest !== undefined && rest.endsAt > now;
  const time = resting ? clock(secondsLeft(rest.endsAt, now)) : clock(secondsSince(startedAt, now));
  const fg = resting ? 'onRest' : 'text';
  return (
    <Press
      onPress={onOpen}
      accessibilityLabel={`${title}. ${resting ? s('dock.restLeft', { time }) : s('dock.running', { time })}. ${s('dock.open')}`}
      style={[styles.mini, styles.clip, { backgroundColor: resting ? c.restDeep : c.surfaceRaised, borderTopColor: c.border }]}
    >
      {resting && <Drain startedAt={rest.startedAt} endsAt={rest.endsAt} now={now} />}
      <View style={styles.grow}>
        <T kind="label" color={fg} numberOfLines={1} maxFontSizeMultiplier={1.5}>{title}</T>
        <Strip groups={groups} height={14} tone={resting ? 'onRest' : 'ink'} />
      </View>
      <T kind="figure" color={fg} maxFontSizeMultiplier={1.4}>{time}</T>
      <Icon name="up" color={fg} />
    </Press>
  );
}

const styles = StyleSheet.create({
  dock: { minHeight: size.dock, justifyContent: 'center' },
  clip: { overflow: 'hidden' },
  drain: { transformOrigin: I18nManager.isRTL ? 'right' : 'left' },
  inner: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingHorizontal: size.gutter, paddingTop: space[3] },
  stack: { flexDirection: 'column', alignItems: 'stretch' },
  grow: { flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0 },
  keys: { flexDirection: 'row', gap: space[2], flexShrink: 0 },
  restKey: { minWidth: 52, minHeight: 52, borderWidth: 1.5, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  mini: { minHeight: size.dockMini, flexDirection: 'row', alignItems: 'center', gap: space[3], paddingHorizontal: size.gutter, paddingVertical: space[2], borderTopWidth: StyleSheet.hairlineWidth },
});
