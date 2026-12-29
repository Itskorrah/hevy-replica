import { muscleSets, type LoggedExercise, type Muscle } from '@log/core';
import { BodyDiagram, space, SplitBars } from '@log/design';
import { View } from 'react-native';
import { settings } from '../../lib/boot';
import { muscleLoads } from '../../lib/data';
import { muscleName } from '../../lib/exercises';
import { t } from '../../lib/i18n';
import { useResource } from '../../lib/live';
import { useFormat } from '../../lib/use';

export const musclesText = (loads: ReturnType<typeof muscleLoads>): string =>
  Object.entries(loads).sort(([, a], [, b]) => b - a).map(([m]) => muscleName(m as Parameters<typeof muscleName>[0])).join(', ');

/** What a workout trained: the body from both sides, then the sets of each muscle. */
export function Muscles({ exercises }: { exercises: LoggedExercise[] }) {
  const f = useFormat();
  const { countWarmups } = useResource(settings);
  const loads = muscleLoads(exercises);
  const muscles = (Object.entries(muscleSets(exercises, { countWarmups })) as [Muscle, number][]).sort((a, b) => b[1] - a[1]);
  return (
    <View style={{ gap: space[4] }}>
      <View accessible accessibilityRole="image" accessibilityLabel={musclesText(loads)} style={{ flexDirection: 'row', justifyContent: 'center', gap: space[5] }}>
        <BodyDiagram side="front" height={180} loads={loads} label="" />
        <BodyDiagram side="back" height={180} loads={loads} label="" />
      </View>
      {muscles.length > 0 && <SplitBars title={t('history.muscles')} rows={muscles.map(([m, n]) => ({ label: muscleName(m), value: n }))} format={f.count} />}
    </View>
  );
}
