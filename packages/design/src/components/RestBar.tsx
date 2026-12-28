import { useEffect } from 'react';
import { I18nManager, StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { clock, secondsLeft, secondsSince } from '../logic/time';
import { radius, size, space, useTheme } from '../theme';
import { Icon } from '../ui/Icon';
import { Press } from '../ui/Press';
import { T } from '../ui/T';
import { useNow } from '../ui/useNow';
import { Strip, type StripProps } from './Strip';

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

function RestKey({ label, a11y, onPress }: { label: string; a11y: string; onPress: () => void }) {
  const { c, large } = useTheme();
  return (
    <Press onPress={onPress} accessibilityLabel={a11y} style={[styles.restKey, large && styles.grow, { borderColor: c.onRest }]}>
      <T kind="strong" color="onRest" maxFontSizeMultiplier={1.3}>{label}</T>
    </Press>
  );
}

interface RestBarProps {
  startedAt: number;
  endsAt: number;
  onAdjust: (seconds: number) => void;
  onSkip: () => void;
  /** Opens the picker for this rest. */
  onTime?: () => void;
  bottomInset?: number;
}

/** The rest between two sets. It is there only while resting: the workout leaves it out when the time is up. */
export function RestBar({ startedAt, endsAt, onAdjust, onSkip, onTime, bottomInset = 0 }: RestBarProps) {
  const { c, s, large } = useTheme();
  const now = useNow(true);
  const left = clock(secondsLeft(endsAt, now));
  const time = (
    <Press onPress={onTime} disabled={!onTime} accessibilityRole="timer" accessibilityLabel={s('rest.left', { time: left })} style={large ? styles.timeWide : styles.time}>
      <T kind="figureRest" color="onRest" align="center" numberOfLines={1} maxFontSizeMultiplier={1.4}>{left}</T>
    </Press>
  );
  return (
    <View style={[styles.bar, styles.clip, { backgroundColor: c.restDeep }]}>
      <Drain startedAt={startedAt} endsAt={endsAt} now={now} />
      <View style={[styles.inner, large && styles.wrap, { paddingBottom: space[2] + bottomInset }]}>
        {large && time}
        <RestKey label="−15" a11y={s('rest.less')} onPress={() => onAdjust(-15)} />
        {!large && time}
        <RestKey label="+15" a11y={s('rest.more')} onPress={() => onAdjust(15)} />
        <RestKey label={s('rest.skip')} a11y={s('rest.skipRest')} onPress={onSkip} />
      </View>
    </View>
  );
}

interface MiniProps extends StripProps {
  title: string;
  /** Moved forward by the time spent paused. */
  startedAt: number;
  pausedAt?: number | null;
  rest?: { startedAt: number; endsAt: number };
  onOpen: () => void;
}

/** The minimised workout. Sits directly on the tab bar and turns into the rest colour while resting. */
export function MiniBar({ title, startedAt, pausedAt, rest, onOpen, groups }: MiniProps) {
  const { c, s } = useTheme();
  const now = useNow(true, 500);
  const resting = rest !== undefined && rest.endsAt > now;
  const time = resting ? clock(secondsLeft(rest.endsAt, now)) : clock(secondsSince(startedAt, pausedAt ?? now));
  const fg = resting ? 'onRest' : 'text';
  return (
    <Press
      onPress={onOpen}
      accessibilityLabel={`${title}. ${resting ? s('rest.left', { time }) : s('workout.running', { time })}. ${s('workout.open')}`}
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
  bar: { minHeight: size.restBar, justifyContent: 'center' },
  clip: { overflow: 'hidden' },
  drain: { transformOrigin: I18nManager.isRTL ? 'right' : 'left' },
  inner: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingHorizontal: size.gutter, paddingTop: space[2] },
  wrap: { flexWrap: 'wrap' },
  time: { flex: 1, justifyContent: 'center' },
  timeWide: { width: '100%' },
  grow: { flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0 },
  restKey: { minWidth: 56, minHeight: 48, paddingHorizontal: space[2], borderWidth: 1.5, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  mini: { minHeight: size.miniBar, flexDirection: 'row', alignItems: 'center', gap: space[3], paddingHorizontal: size.gutter, paddingVertical: space[2], borderTopWidth: StyleSheet.hairlineWidth },
});
