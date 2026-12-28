import { Canvas, DashPathEffect, Line, Path, Skia, vec } from '@shopify/react-native-skia';
import { StyleSheet, View } from 'react-native';
import { radarPoints } from '../logic/scale';
import { space, useTheme } from '../theme';
import { T } from '../ui/T';
import { ChartFrame, Legend, type ChartState } from './ChartFrame';

interface Props {
  title: string;
  axes: { label: string; now: number; before?: number }[];
  nowLabel: string;
  beforeLabel?: string;
  format?: (n: number) => string;
  size?: number;
  state?: ChartState;
}

const shape = (pts: [number, number][]) => {
  const p = Skia.PathBuilder.Make();
  pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  p.close();
  return p.build();
};

/** Balance between muscle groups. This period is solid ink, the one before is a dashed pencil line. */
export function RadarChart({ title, axes, nowLabel, beforeLabel, format = String, size = 240, state = 'ready' }: Props) {
  const { c, large } = useTheme();
  const max = Math.max(...axes.flatMap((a) => [a.now, a.before ?? 0]), 0);
  const mid = size / 2;
  const r = size / 2 - 4;
  const now = shape(radarPoints(axes.map((a) => a.now / (max || 1)), mid, mid, r));
  const before = beforeLabel ? shape(radarPoints(axes.map((a) => (a.before ?? 0) / (max || 1)), mid, mid, r)) : null;
  const corners = radarPoints(axes.map(() => 1), mid, mid, r);
  const summary = axes.map((a) => `${a.label} ${format(a.now)}`).join(', ');
  const names = (from: number, to: number, align: 'left' | 'right') => (
    <View style={styles.side}>
      {axes.map((a, i) => ({ ...a, i })).filter(({ i }) => i >= from && i <= to).sort((a, b) => (align === 'right' ? b.i - a.i : a.i - b.i)).map((a) => (
        <View key={a.label}>
          <T kind="small" color="textMuted" align={align} numberOfLines={1} adjustsFontSizeToFit>{a.label}</T>
          <T kind="strong" align={align}>{format(a.now)}</T>
        </View>
      ))}
    </View>
  );
  return (
    <ChartFrame title={title} state={state === 'ready' && max === 0 ? 'empty' : state} height={size}>
      <View accessible accessibilityRole="image" accessibilityLabel={`${title}. ${summary}`} style={styles.box}>
        {!large && names(4, 5, 'right')}
        <View style={styles.center}>
          <Named a={axes[0]} format={format} />
          <Canvas style={{ width: size * 0.78, height: size * 0.78 }}>
            {[1, 0.66, 0.33].map((k) => <Path key={k} path={shape(radarPoints(axes.map(() => k), mid, mid, r))} color={c.border} style="stroke" strokeWidth={1.3} transform={[{ scale: 0.78 }]} />)}
            {corners.map(([x, y], i) => <Line key={i} p1={vec(mid * 0.78, mid * 0.78)} p2={vec(x * 0.78, y * 0.78)} color={c.border} strokeWidth={1} />)}
            <Path path={now} color={c.ink} opacity={0.14} transform={[{ scale: 0.78 }]} />
            <Path path={now} color={c.ink} style="stroke" strokeWidth={3.2} strokeJoin="round" transform={[{ scale: 0.78 }]} />
            {before && <Path path={before} color={c.pencil} style="stroke" strokeWidth={2.6} strokeJoin="round" transform={[{ scale: 0.78 }]}><DashPathEffect intervals={[6, 5]} /></Path>}
          </Canvas>
          <Named a={axes[3]} format={format} />
        </View>
        {!large && names(1, 2, 'left')}
      </View>
      {large && axes.map((a) => <View key={a.label} style={styles.row}><T style={styles.side}>{a.label}</T><T kind="strong">{format(a.now)}</T></View>)}
      {beforeLabel && <Legend items={[{ label: nowLabel, color: c.ink }, { label: beforeLabel, color: c.pencil, dash: [5, 5] }]} />}
    </ChartFrame>
  );
}

function Named({ a, format }: { a?: Props['axes'][number]; format: (n: number) => string }) {
  const { large } = useTheme();
  if (!a || large) return null;
  return <View style={styles.named}><T kind="small" color="textMuted">{a.label}</T><T kind="strong">{format(a.now)}</T></View>;
}

const styles = StyleSheet.create({
  // The canvas is never mirrored, so its labels must not be either.
  box: { direction: 'ltr', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space[2] },
  center: { alignItems: 'center', gap: space[1] },
  side: { flex: 1, gap: space[7] },
  named: { flexDirection: 'row', gap: 6 },
  row: { flexDirection: 'row' },
});
