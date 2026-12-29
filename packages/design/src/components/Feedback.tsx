import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeOut, SlideInDown, SlideInUp, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { motion, radius, size, space, useTheme, type Colors, type IconName } from '../theme';
import { Icon } from '../ui/Icon';
import { T } from '../ui/T';
import { Button, IconButton } from './Button';

export type BannerKind = 'record' | 'warning' | 'offline' | 'info' | 'error';
interface BannerProps { kind: BannerKind; title: string; detail?: string; action?: { label: string; onPress: () => void }; onDismiss?: () => void; /** The edge it slides in from. */ from?: 'top' | 'bottom' }

const tone: Record<BannerKind, { bg: keyof Colors; fg: keyof Colors; icon: IconName }> = {
  record: { bg: 'record', fg: 'onRecord', icon: 'record' },
  warning: { bg: 'warningSoft', fg: 'text', icon: 'warning' },
  offline: { bg: 'accentSoft', fg: 'text', icon: 'offline' },
  info: { bg: 'accentSoft', fg: 'text', icon: 'info' },
  error: { bg: 'dangerSoft', fg: 'text', icon: 'warning' },
};

/** Slides in at the top and is read out once. Never covers the rest bar or the row being logged. */
export function Banner({ kind, title, detail, action, onDismiss, from = 'top' }: BannerProps) {
  const { c, s, reduceMotion } = useTheme();
  const { bg, fg, icon } = tone[kind];
  return (
    <Animated.View
      entering={reduceMotion ? undefined : (from === 'top' ? SlideInUp : SlideInDown).duration(motion.base)}
      exiting={reduceMotion ? undefined : FadeOut.duration(motion.fast)}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={[styles.banner, { backgroundColor: c[bg] }]}
    >
      <Icon name={icon} color={fg} filled />
      <View style={styles.text}>
        <T kind="strong" color={fg}>{title}</T>
        {detail && <T kind="small" color={fg}>{detail}</T>}
      </View>
      {action && <Button label={action.label} variant="text" small onPress={action.onPress} />}
      {onDismiss && <IconButton icon="close" label={s('banner.dismiss')} onPress={onDismiss} color={fg} />}
    </Animated.View>
  );
}

interface EmptyProps { icon: IconName; title: string; detail?: string; action?: { label: string; onPress: () => void }; second?: { label: string; onPress: () => void } }

/** Nothing here yet, or something failed. Says what to do next. */
export function EmptyState({ icon, title, detail, action, second }: EmptyProps) {
  const { c } = useTheme();
  return (
    <View style={styles.empty}>
      <View style={[styles.emptyIcon, { borderColor: c.borderInput }]}><Icon name={icon} size={30} color="textMuted" /></View>
      <T kind="title" align="center">{title}</T>
      {detail && <T color="textMuted" align="center">{detail}</T>}
      {(action || second) && (
        <View style={styles.emptyActions}>
          {action && <Button label={action.label} onPress={action.onPress} />}
          {second && <Button label={second.label} variant="text" onPress={second.onPress} />}
        </View>
      )}
    </View>
  );
}

/** The shape of what is loading. Only for data from the network: local screens never need it. */
export function Skeleton({ width = '100%', height = 20 }: { width?: number | `${number}%`; height?: number }) {
  const { c, reduceMotion } = useTheme();
  const o = useSharedValue(1);
  useEffect(() => {
    if (!reduceMotion) o.value = withRepeat(withTiming(0.45, { duration: 800 }), -1, true);
  }, [o, reduceMotion]);
  const animated = useAnimatedStyle(() => ({ opacity: o.value }));
  return <Animated.View accessibilityElementsHidden importantForAccessibility="no" style={[{ width, height, borderRadius: radius.sm, backgroundColor: c.accentSoft }, animated]} />;
}

const styles = StyleSheet.create({
  banner: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingHorizontal: space[3], paddingVertical: space[2], minHeight: 56, borderRadius: radius.md },
  text: { flex: 1, minWidth: 0 },
  empty: { alignItems: 'center', gap: space[2], paddingHorizontal: space[6], paddingVertical: space[7], maxWidth: size.readable, alignSelf: 'center' },
  emptyIcon: { width: 64, height: 64, borderRadius: radius.lg, borderWidth: 1.5, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', marginBottom: space[2] },
  emptyActions: { paddingTop: space[3], gap: space[1], alignItems: 'center' },
});
