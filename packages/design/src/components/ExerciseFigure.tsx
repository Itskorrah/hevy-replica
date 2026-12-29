import { Image, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { FIGURE_BOX, figureArt, type FigureSpec } from '../art/figure';
import { radius, useTheme } from '../theme';

/** A drawing of ours, or the person's own photo. */
export type ExerciseArt = FigureSpec | { uri: string };
interface Props {
  spec: ExerciseArt;
  pose: 'start' | 'end';
  size?: number;
  /** Leave out when the exercise name stands next to it. */
  label?: string;
}

/** One of an exercise's two drawings. The working muscles are the only colour. */
export function ExerciseFigure({ spec, pose, size = 160, label }: Props) {
  const { c } = useTheme();
  const a = 'uri' in spec ? null : figureArt(spec, spec[pose]);
  return (
    <View
      accessible={!!label}
      accessibilityRole="image"
      accessibilityLabel={label}
      importantForAccessibility={label ? 'yes' : 'no-hide-descendants'}
      style={{ width: size, height: size, borderRadius: size < 80 ? radius.md : radius.lg, backgroundColor: c.field, overflow: 'hidden' }}
    >
      {'uri' in spec && <Image source={{ uri: spec.uri }} style={{ width: size, height: size }} resizeMode="cover" />}
      {a && <Svg width={size} height={size} viewBox={FIGURE_BOX.join(' ')}>
        {a.props.map((d, i) => <Path key={`p${i}`} d={d} fill={c.pencil} />)}
        {a.far.map((d, i) => <Path key={`f${i}`} d={d} fill={c.pencil} />)}
        {a.near.map((d, i) => <Path key={`n${i}`} d={d} fill={c.ink} stroke={c.field} strokeWidth={1.4} />)}
        {a.work.map((d, i) => <Path key={`w${i}`} d={d} fill={c.muscle2} />)}
        {a.gear.map((d, i) => <Path key={`g${i}`} d={d} fill={c.textMuted} fillOpacity={0.94} />)}
        {a.hubs.map((d, i) => <Path key={`h${i}`} d={d} fill={c.field} />)}
      </Svg>}
    </View>
  );
}
