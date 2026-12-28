import { useState } from 'react';
import { I18nManager, StyleSheet, View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import { stripBars, type StripSet } from '../logic/strip';
import { radius, useTheme, type Colors } from '../theme';

export interface StripProps { groups: StripSet[][] }
interface Props extends StripProps {
  height?: number;
  tone?: 'ink' | 'onRest' | 'onAccent';
  /** Marks the next set. Off for finished workouts. */
  live?: boolean;
}

/**
 * The whole workout as one row of bars: one per set, height by load, gaps between exercises.
 * Outlined while planned, solid once lifted. It is progress during a workout and its fingerprint afterwards.
 */
export function Strip({ groups, height = 28, tone = 'ink', live = true }: Props) {
  const { c, s } = useTheme();
  const [width, setWidth] = useState(0);
  const all = groups.flat();
  const done = all.filter((x) => x.done).length;
  const ink = c[tone satisfies keyof Colors];
  // On a coloured dock the outlines need more weight to stay readable.
  const planned = tone === 'ink' ? 0.55 : 0.8;
  return (
    <View
      style={[styles.box, { height }]}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={s('strip.label', { done, total: all.length })}
      accessibilityValue={{ min: 0, max: all.length, now: done }}
    >
      {width > 0 && (
        <Svg width={width} height={height}>
          {stripBars(groups, width, height).map((b, i) => {
            const thin = b.w < 5;
            const line = b.current && live ? 2 : 1.25;
            if (b.done || thin) {
              return <Rect key={i} x={b.x} y={b.y} width={b.w} height={b.h} rx={Math.min(radius.mark, b.w / 3)} fill={b.done && b.record ? c.record : ink} opacity={b.done ? 1 : 0.32} />;
            }
            return <Rect key={i} x={b.x + line / 2} y={b.y + line / 2} width={b.w - line} height={Math.max(1, b.h - line)} rx={radius.mark} fill="none" stroke={ink} strokeWidth={line} opacity={b.current && live ? 1 : planned} />;
          })}
        </Svg>
      )}
    </View>
  );
}

const styles = StyleSheet.create({ box: { alignSelf: 'stretch', transform: [{ scaleX: I18nManager.isRTL ? -1 : 1 }] } });
