import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Line } from 'react-native-svg';
import { niceScale, short } from '../logic/scale';
import { radius, space, useTheme } from '../theme';
import { T } from '../ui/T';
import { ChartFrame, type ChartState } from './ChartFrame';

const GOAL = [5, 4];

interface BarProps {
  title: string;
  bars: { label: string; value: number; long?: string }[];
  /** Index drawn in ink. Defaults to the last one, the current period. */
  highlight?: number;
  format?: (n: number) => string;
  target?: { value: number; label: string };
  height?: number;
  state?: ChartState;
}

/** Weeks or months. The current one is ink, the rest pencil. Tap a bar to read it. */
export function BarChart({ title, bars, highlight = bars.length - 1, format = short, target, height = 150, state = 'ready' }: BarProps) {
  const { c, s } = useTheme();
  const [picked, setPicked] = useState<number | null>(null);
  const at = picked ?? highlight;
  const none = bars.every((b) => b.value === 0);
  const scale = niceScale([...bars.map((b) => b.value), ...(target ? [target.value] : [])], true);
  const h = (v: number) => (v / (scale.max || 1)) * height;
  return (
    <ChartFrame title={title} state={state === 'ready' && none ? 'empty' : state} height={height}>
      <View style={styles.read} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <T kind="heading">{format(bars[at]?.value ?? 0)}</T>
        <T kind="small" color="textMuted">{bars[at]?.long ?? bars[at]?.label}</T>
        {target && (
          <View style={styles.goal}>
            <Svg width={26} height={2}><Line x1={0} y1={1} x2={26} y2={1} stroke={c.text} strokeWidth={2} strokeDasharray={GOAL} /></Svg>
            <T kind="small" color="textMuted">{`${target.label} ${format(target.value)}`}</T>
          </View>
        )}
      </View>
      <View style={[styles.plot, { height, borderBottomColor: c.borderInput }]}>
        {bars.map((b, i) => (
          <Pressable key={i} onPress={() => setPicked(i)} accessibilityRole="button" accessibilityState={{ selected: i === at }} accessibilityLabel={s('chart.point', { label: b.long ?? b.label, value: format(b.value) })} style={[styles.slot, { height }]}>
            <View style={{ width: '70%', maxWidth: 24, minHeight: b.value > 0 ? 3 : 0, height: h(b.value), borderTopStartRadius: 4, borderTopEndRadius: 4, backgroundColor: i === at ? c.ink : c.borderInput, opacity: i === at ? 1 : 0.7 }} />
          </Pressable>
        ))}
        {target && (
          <View pointerEvents="none" style={[styles.target, { bottom: h(target.value) - 1 }]}>
            <Svg width="100%" height={2}><Line x1="0" y1="1" x2="100%" y2="1" stroke={c.text} strokeWidth={2} strokeDasharray={GOAL} /></Svg>
          </View>
        )}
      </View>
      <View style={styles.labels} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {bars.map((b, i) => <T key={i} kind="caption" color={i === at ? 'text' : 'textMuted'} align="center" numberOfLines={1} maxFontSizeMultiplier={1.15} style={styles.barLabel}>{b.label}</T>)}
      </View>
    </ChartFrame>
  );
}

interface SplitProps { title: string; rows: { label: string; value: number; before?: number }[]; format?: (n: number) => string }

/** Horizontal bars, longest first: muscle split, most trained lifts. A thin line shows the period before. */
export function SplitBars({ title, rows, format = short }: SplitProps) {
  const { c } = useTheme();
  const max = Math.max(1, ...rows.flatMap((r) => [r.value, r.before ?? 0]));
  return (
    <ChartFrame title={title} state={rows.length ? 'ready' : 'empty'} height={120}>
      {rows.map((r) => (
        <View key={r.label} accessible accessibilityLabel={`${r.label}, ${format(r.value)}`} style={styles.split}>
          <View style={styles.splitText}><T kind="small" style={styles.grow}>{r.label}</T><T kind="label">{format(r.value)}</T></View>
          <View style={[styles.track, { backgroundColor: c.field }]}>
            <View style={[styles.fill, { width: `${(r.value / max) * 100}%`, backgroundColor: c.ink }]} />
            {r.before !== undefined && <View style={[styles.beforeMark, { start: `${(r.before / max) * 100}%`, backgroundColor: c.pencil, borderColor: c.surface }]} />}
          </View>
        </View>
      ))}
    </ChartFrame>
  );
}

interface PairedProps { title: string; you: string; other: string; rows: { label: string; you: number; other: number }[]; format?: (n: number) => string }

/** Two people, back to back. The higher side is ink, the other pencil, and both numbers are written out. */
export function PairedBars({ title, you, other, rows, format = short }: PairedProps) {
  const { c, large } = useTheme();
  return (
    <ChartFrame title={title} state={rows.length ? 'ready' : 'empty'} height={120}>
      <View style={styles.pairHead}><T kind="label">{you}</T><T kind="label">{other}</T></View>
      {rows.map((r) => {
        const max = Math.max(1, r.you, r.other);
        const side = (v: number, wins: boolean, end: boolean) => (
          <View style={[styles.half, end ? styles.halfEnd : styles.halfStart]}>
            <View style={{ width: `${(v / max) * 100}%`, height: 12, borderRadius: 3, backgroundColor: wins ? c.ink : c.borderInput }} />
          </View>
        );
        return (
          <View key={r.label} accessible accessibilityLabel={`${r.label}. ${you} ${format(r.you)}, ${other} ${format(r.other)}`} style={styles.pair}>
            {large && <T kind="small" color="textMuted">{r.label}</T>}
            <View style={styles.pairText}>
              <T kind={r.you >= r.other ? 'strong' : 'body'}>{format(r.you)}</T>
              {large ? <View style={styles.grow} /> : <T kind="small" color="textMuted" align="center" style={styles.grow}>{r.label}</T>}
              <T kind={r.other >= r.you ? 'strong' : 'body'}>{format(r.other)}</T>
            </View>
            <View style={styles.pairBars}>{side(r.you, r.you >= r.other, false)}{side(r.other, r.other >= r.you, true)}</View>
          </View>
        );
      })}
    </ChartFrame>
  );
}

const styles = StyleSheet.create({
  read: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', gap: space[2] },
  // Time runs left to right in every language, as on the line charts.
  plot: { direction: 'ltr', flexDirection: 'row', alignItems: 'flex-end', borderBottomWidth: 1 },
  slot: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  labels: { direction: 'ltr', flexDirection: 'row' },
  barLabel: { flex: 1 },
  target: { position: 'absolute', start: 0, end: 0 },
  goal: { flexDirection: 'row', alignItems: 'center', gap: space[1], marginStart: 'auto' },
  split: { gap: 4, paddingVertical: 4 },
  splitText: { flexDirection: 'row', gap: space[2] },
  grow: { flex: 1 },
  track: { height: 10, borderRadius: 3 },
  fill: { height: 10, borderRadius: 3 },
  beforeMark: { position: 'absolute', top: -3, width: 5, height: 16, borderRadius: radius.mark, borderWidth: 1 },
  pairHead: { flexDirection: 'row', justifyContent: 'space-between' },
  pair: { gap: 4, paddingVertical: 4 },
  pairText: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  pairBars: { flexDirection: 'row', gap: 3 },
  half: { flex: 1, flexDirection: 'row' },
  halfStart: { justifyContent: 'flex-end' },
  halfEnd: { justifyContent: 'flex-start' },
});
