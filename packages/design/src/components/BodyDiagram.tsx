import { Canvas, Path, Skia, type SkPath } from '@shopify/react-native-skia';
import { useMemo } from 'react';
import { View } from 'react-native';
import { BODY_HEIGHT, BODY_WIDTH, bodyArt, type Figure, type Muscle, type View as Side } from '../art/body';
import { useTheme, type Colors } from '../theme';

/** 0 is not worked, 4 is the most. */
export type Load = 0 | 1 | 2 | 3 | 4;
interface Props {
  side: Side;
  figure?: Figure;
  loads: Partial<Record<Muscle, Load>>;
  height?: number;
  /** Full sentence, such as "Chest 12 sets, triceps 6 sets". Colour alone never carries the numbers. */
  label: string;
}

const toPath = (d: string): SkPath => Skia.Path.MakeFromSVGString(d) ?? Skia.Path.Make();
const cache = new Map<string, { base: SkPath[]; muscles: { muscle: Muscle; path: SkPath }[] }>();
function art(side: Side, figure: Figure) {
  const id = `${side}-${figure}`;
  let hit = cache.get(id);
  if (!hit) {
    const a = bodyArt(side, figure);
    hit = { base: a.base.map(toPath), muscles: a.muscles.map((m) => ({ muscle: m.muscle, path: toPath(m.d) })) };
    cache.set(id, hit);
  }
  return hit;
}
const LOAD: Record<Load, keyof Colors> = { 0: 'border', 1: 'muscle1', 2: 'muscle2', 3: 'muscle3', 4: 'muscle4' };

export function BodyDiagram({ side, figure = 'male', loads, height = 220, label }: Props) {
  const { c } = useTheme();
  const scale = height / BODY_HEIGHT;
  const { base, muscles } = art(side, figure);
  const transform = useMemo(() => [{ scale }], [scale]);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label}>
      <Canvas style={{ width: BODY_WIDTH * scale, height }}>
        {base.map((p, i) => <Path key={i} path={p} color={c.bodyBase} transform={transform} />)}
        {muscles.map(({ muscle, path }, i) => (
          <Path key={`f${i}`} path={path} color={c[LOAD[loads[muscle] ?? 0]]} transform={transform} />
        ))}
        {muscles.map(({ path }, i) => (
          <Path key={`s${i}`} path={path} color={c.surface} style="stroke" strokeWidth={1.8} transform={transform} />
        ))}
      </Canvas>
    </View>
  );
}
