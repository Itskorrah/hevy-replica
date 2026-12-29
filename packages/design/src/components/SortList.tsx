import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { scrollTo, useAnimatedRef, useAnimatedStyle, useFrameCallback, useScrollOffset, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { motion, size, space, useTheme, type Colors } from '../theme';
import { Icon } from '../ui/Icon';
import { T } from '../ui/T';
import type { Superset } from './ExerciseCard';

export interface SortItem { id: string; title: string; detail?: string; superset?: Superset }
interface Props {
  items: SortItem[];
  /** The place it was dropped at, counted without itself. */
  onMove: (id: string, to: number) => void;
  /** Feels each place it passes, if the person wants vibration. */
  onPass?: () => void;
  header?: ReactNode;
  bottomInset?: number;
}

/** Near an edge the list scrolls along, this many points a frame. */
const EDGE = 72;
const SPEED = 7;

interface Drag { from: SharedValue<number>; to: SharedValue<number>; y: SharedValue<number>; startY: SharedValue<number>; startScroll: SharedValue<number> }

/** One line per item, dragged by its handle. Every line is equally high, so places are simple sums. */
export function SortList({ items, onMove, onPass, header, bottomInset = 0 }: Props) {
  const { fontScale, reduceMotion } = useTheme();
  const height = Math.round(Math.max(size.rowList, 40 * fontScale));
  const ref = useAnimatedRef<Animated.ScrollView>();
  const frame = useRef<ComponentRef<typeof View>>(null);
  const scroll = useScrollOffset(ref);
  const window = useSharedValue({ top: 0, height: 0 });
  const drag: Drag = { from: useSharedValue(-1), to: useSharedValue(-1), y: useSharedValue(0), startY: useSharedValue(0), startScroll: useSharedValue(0) };
  const finger = useSharedValue(0);
  const count = items.length;
  // The new order is drawn first, then the lines jump back to their places: both in one frame, so nothing flickers.
  const order = items.map((i) => i.id).join();
  useEffect(() => { drag.from.set(-1); drag.to.set(-1); drag.y.set(0); }, [order]); // eslint-disable-line react-hooks/exhaustive-deps -- shared values never change

  useFrameCallback(() => {
    if (drag.from.get() < 0) return;
    const at = finger.get() - window.get().top;
    const by = at < EDGE ? -SPEED : at > window.get().height - EDGE ? SPEED : 0;
    const max = Math.max(0, count * height - window.get().height + bottomInset);
    const next = Math.min(max, Math.max(0, scroll.get() + by));
    if (by && next !== scroll.get()) scrollTo(ref, 0, next, false);
    drag.y.set(finger.get() - drag.startY.get() + scroll.get() - drag.startScroll.get());
    const to = Math.min(count - 1, Math.max(0, drag.from.get() + Math.round(drag.y.get() / height)));
    if (to !== drag.to.get()) {
      drag.to.set(to);
      if (onPass) scheduleOnRN(onPass);
    }
  });

  return (
    <View
      style={styles.fill}
      ref={frame}
      onLayout={() => frame.current?.measureInWindow((_x, top, _w, h) => window.set({ top, height: h }))}
    >
      <Animated.ScrollView ref={ref} contentContainerStyle={{ paddingBottom: bottomInset }}>
        {header}
        {items.map((item, index) => (
          <Line key={item.id} item={item} index={index} count={count} height={height} drag={drag} finger={finger} scroll={scroll} still={reduceMotion} onMove={onMove} />
        ))}
      </Animated.ScrollView>
    </View>
  );
}

interface LineProps { item: SortItem; index: number; count: number; height: number; drag: Drag; finger: SharedValue<number>; scroll: SharedValue<number>; still: boolean; onMove: Props['onMove'] }

function Line({ item, index, count, height, drag, finger, scroll, still, onMove }: LineProps) {
  const { c, s } = useTheme();
  const [lifted, setLifted] = useState(false);
  const drop = (to: number) => {
    setLifted(false);
    if (to !== index) onMove(item.id, to);
  };
  // From the first touch, or the list itself would take the finger and scroll.
  const pan = Gesture.Pan().minDistance(0)
    .onStart((e) => {
      if (drag.from.get() >= 0) return;
      drag.startY.set(e.absoluteY);
      finger.set(e.absoluteY);
      drag.startScroll.set(scroll.get());
      drag.to.set(index);
      drag.from.set(index);
      scheduleOnRN(setLifted, true);
    })
    .onChange((e) => { finger.set(e.absoluteY); })
    .onFinalize(() => {
      if (drag.from.get() !== index) return;
      const to = drag.to.get();
      // Dropped where it was: there will be no new order to wait for.
      if (to === index) { drag.from.set(-1); drag.y.set(0); }
      scheduleOnRN(drop, to);
    });
  const place = useAnimatedStyle(() => {
    const from = drag.from.get();
    const to = drag.to.get();
    if (from === index) return { transform: [{ translateY: drag.y.get() }], zIndex: 2 };
    const shift = from < 0 ? 0 : from < index && index <= to ? -height : to <= index && index < from ? height : 0;
    return { transform: [{ translateY: from < 0 || still ? shift : withTiming(shift, { duration: motion.fast }) }], zIndex: 0 };
  });
  const rail = item.superset && c[`data${item.superset.color}` as keyof Colors];
  return (
    <Animated.View
      accessible
      accessibilityLabel={[item.title, item.detail, s('sort.position', { n: index + 1, total: count })].filter(Boolean).join('. ')}
      accessibilityActions={[...(index > 0 ? [{ name: 'up', label: s('sort.up') }] : []), ...(index < count - 1 ? [{ name: 'down', label: s('sort.down') }] : [])]}
      onAccessibilityAction={(e) => onMove(item.id, index + (e.nativeEvent.actionName === 'up' ? -1 : 1))}
      style={[styles.line, { height, backgroundColor: lifted ? c.surfaceRaised : c.surface, borderBottomColor: c.border }, lifted && { boxShadow: `0 4 12 ${c.border}` }, place]}
    >
      {rail && <View style={[styles.rail, { backgroundColor: rail }]} />}
      <View style={styles.text}>
        <T kind="strong" numberOfLines={1} maxFontSizeMultiplier={1.8}>{item.superset ? `${item.superset.letter}${item.superset.position}  ${item.title}` : item.title}</T>
      </View>
      {item.detail && <T kind="small" color="textMuted" numberOfLines={1} maxFontSizeMultiplier={1.4}>{item.detail}</T>}
      <GestureDetector gesture={pan}>
        <View style={styles.handle}><Icon name="drag" color="textMuted" /></View>
      </GestureDetector>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  line: { flexDirection: 'row', alignItems: 'center', gap: space[2], paddingStart: size.gutter, borderBottomWidth: StyleSheet.hairlineWidth },
  rail: { position: 'absolute', start: 0, top: 0, bottom: 0, width: 5 },
  text: { flex: 1, minWidth: 0 },
  handle: { width: 56, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
});
