import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Line } from 'react-native-svg';
import { radius, space, useTheme } from '../theme';
import { Skeleton } from '../components/Feedback';
import { Icon } from '../ui/Icon';
import { T } from '../ui/T';

export type ChartState = 'ready' | 'empty' | 'loading' | 'locked';

/** Title, and the states every chart shares. */
export function ChartFrame({ title, state, height, children }: { title: string; state: ChartState; height: number; children: ReactNode }) {
  const { c, s } = useTheme();
  return (
    <View style={styles.frame}>
      <T kind="strong" accessibilityRole="header">{title}</T>
      {state === 'ready' ? children
        : state === 'loading' ? <Skeleton height={height} />
        : (
          <View style={[styles.none, { minHeight: height, borderColor: c.border }]}>
            <Icon name={state === 'locked' ? 'lock' : 'chart'} color="textMuted" />
            <T kind="small" color="textMuted" align="center" style={styles.noneText}>{s(state === 'locked' ? 'chart.locked' : 'chart.empty')}</T>
          </View>
        )}
    </View>
  );
}

interface LegendItem { label: string; value?: string; color: string; dash?: number[]; block?: boolean }
/** Name, mark and value together, so nobody has to match colours from memory. */
export function Legend({ items }: { items: LegendItem[] }) {
  return (
    <View style={styles.legend}>
      {items.map((i) => (
        <View key={i.label} style={styles.item} accessible accessibilityLabel={`${i.label}${i.value ? `, ${i.value}` : ''}`}>
          {i.block
            ? <View style={[styles.block, { backgroundColor: i.color }]} />
            : <Svg width={26} height={4}><Line x1={0} y1={2} x2={26} y2={2} stroke={i.color} strokeWidth={3} strokeDasharray={i.dash} /></Svg>}
          <T kind="small" color="textMuted">{i.label}</T>
          {i.value && <T kind="label">{i.value}</T>}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { gap: space[2] },
  none: { borderWidth: 1.5, borderStyle: 'dashed', borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', gap: space[2], padding: space[4] },
  noneText: { alignSelf: 'stretch' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: space[4], rowGap: space[1] },
  item: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  block: { width: 18, height: 12, borderRadius: 2 },
});
