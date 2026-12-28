import { Canvas, Circle, DashPathEffect, Line, Path, Rect, Skia, vec } from '@shopify/react-native-skia';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { scheduleOnRN } from 'react-native-worklets';
import { niceScale, short } from '../logic/scale';
import { space, useTheme, type Colors } from '../theme';
import { T } from '../ui/T';
import { ChartFrame, Legend, type ChartState } from './ChartFrame';

export interface LineSeries {
  id: string;
  label: string;
  /** Null leaves a gap: a week without training is not a zero. */
  points: (number | null)[];
  /** `now` is solid ink, `before` a dashed pencil line, numbers are the four data colours. */
  tone?: 'now' | 'before' | 1 | 2 | 3 | 4;
}
interface Props {
  title: string;
  series: LineSeries[];
  /** One per point. The first and last are drawn on the axis. */
  labels: string[];
  format?: (n: number) => string;
  /** Recommended range, shaded behind the line. */
  band?: { from: number; to: number; label: string };
  height?: number;
  state?: ChartState;
}

const DASH: Record<string, number[] | undefined> = { before: [5, 5], 2: [10, 4], 3: [2, 5], 4: [12, 4, 2, 4] };

export function LineChart({ title, series, labels, format = short, band, height = 190, state = 'ready' }: Props) {
  const { c, s, fontScale } = useTheme();
  // Room for the numbers on the axis, which grow with the text up to 1.3.
  const axis = 44 * Math.min(1.3, Math.max(1, fontScale));
  const [width, setWidth] = useState(0);
  const count = labels.length;
  const [picked, setPicked] = useState<number | null>(null);
  const at = Math.min(picked ?? count - 1, count - 1);
  const all = series.flatMap((x) => x.points).filter((v): v is number => v != null);
  const enough = all.length > 1;
  const scale = niceScale(band ? [...all, band.from, band.to] : all, false);
  const plot = { x: 6, y: 10, w: Math.max(1, width - axis - 12), h: height - 20 };
  const px = (i: number) => plot.x + (count > 1 ? (i / (count - 1)) * plot.w : plot.w / 2);
  const py = (v: number) => plot.y + plot.h - ((v - scale.min) / (scale.max - scale.min || 1)) * plot.h;
  const color = (t: LineSeries['tone'] = 'now') => c[(t === 'now' ? 'ink' : t === 'before' ? 'pencil' : `data${t}`) as keyof Colors];

  const pick = (x: number) => setPicked(Math.max(0, Math.min(count - 1, Math.round(((x - plot.x) / plot.w) * (count - 1)))));
  const gesture = Gesture.Pan().minDistance(0).activeOffsetX([-6, 6]).failOffsetY([-12, 12])
    .onBegin((e) => scheduleOnRN(pick, e.x)).onUpdate((e) => scheduleOnRN(pick, e.x));
  const read = series.map((x) => ({ ...x, value: x.points[at] ?? null }));
  const spoken = read.map((r) => `${series.length > 1 ? `${r.label} ` : ''}${r.value == null ? '–' : format(r.value)}`).join(', ');

  const line = (pts: (number | null)[]) => {
    const p = Skia.PathBuilder.Make();
    let pen = false;
    pts.forEach((v, i) => {
      if (v == null) { pen = false; return; }
      if (pen) p.lineTo(px(i), py(v)); else p.moveTo(px(i), py(v));
      pen = true;
    });
    return p.build();
  };

  return (
    <ChartFrame title={title} state={state === 'ready' && !enough ? 'empty' : state} height={height}>
      <View style={styles.read} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {series.length === 1 && <T kind="heading" style={styles.figure}>{read[0]?.value == null ? '–' : format(read[0].value)}</T>}
        <T kind="small" color="textMuted">{labels[at]}</T>
      </View>
      <GestureDetector gesture={gesture}>
        <View
          onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
          style={[styles.time, { height }]}
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel={title}
          accessibilityValue={{ text: s('chart.point', { label: labels[at] ?? '', value: spoken }) }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={(e) => setPicked(Math.max(0, Math.min(count - 1, at + (e.nativeEvent.actionName === 'increment' ? 1 : -1))))}
        >
          {width > 0 && (
            <>
              <Canvas style={StyleSheet.absoluteFill}>
                {band && <Rect x={plot.x} y={py(band.to)} width={plot.w} height={py(band.from) - py(band.to)} color={c.accentSoft} />}
                {scale.ticks.map((t) => <Line key={t} p1={vec(plot.x, py(t))} p2={vec(plot.x + plot.w, py(t))} color={c.border} strokeWidth={1} />)}
                <Line p1={vec(px(at), plot.y)} p2={vec(px(at), plot.y + plot.h)} color={c.borderInput} strokeWidth={1} />
                {series.map((x) => {
                  const dash = DASH[String(x.tone)];
                  return (
                    <Path key={x.id} path={line(x.points)} style="stroke" strokeWidth={x.tone === 'before' ? 2 : 2.5} strokeJoin="round" strokeCap={dash ? 'butt' : 'round'} color={color(x.tone)}>
                      {dash && <DashPathEffect intervals={dash} />}
                    </Path>
                  );
                })}
                {read.map((r) => r.value != null && [
                  <Circle key={`${r.id}r`} cx={px(at)} cy={py(r.value)} r={7} color={c.surface} />,
                  <Circle key={`${r.id}d`} cx={px(at)} cy={py(r.value)} r={5} color={color(r.tone)} />,
                ])}
              </Canvas>
              {scale.ticks.map((t) => (
                <T key={t} kind="caption" color="textMuted" maxFontSizeMultiplier={1.2} numberOfLines={1} style={[styles.tick, { width: axis - 4, top: py(t) - 9 }]}>{format(t)}</T>
              ))}
            </>
          )}
        </View>
      </GestureDetector>
      <View style={[styles.time, styles.ends, { paddingEnd: axis }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <T kind="caption" color="textMuted">{labels[0]}</T>
        <T kind="caption" color="textMuted">{labels[count - 1]}</T>
      </View>
      {(series.length > 1 || band) && (
        <Legend items={[
          ...read.map((r) => ({ label: r.label, value: r.value == null ? '–' : format(r.value), color: color(r.tone), dash: DASH[String(r.tone)] })),
          ...(band ? [{ label: band.label, value: `${format(band.from)}–${format(band.to)}`, color: c.accentSoft, block: true }] : []),
        ]} />
      )}
    </ChartFrame>
  );
}

const styles = StyleSheet.create({
  read: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', gap: space[2] },
  figure: { fontVariant: ['tabular-nums'] },
  tick: { position: 'absolute', end: 0, textAlign: 'right' },
  // Time runs left to right in every language, so the canvas and its labels agree.
  time: { direction: 'ltr' },
  ends: { flexDirection: 'row', justifyContent: 'space-between' },
});
