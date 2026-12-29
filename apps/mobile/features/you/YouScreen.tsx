import { addDays, weekStart } from '@log/core';
import { BarChart, EmptyState, IconButton, ListGroup, ListRow, size, space, StatRow, T } from '@log/design';
import { FlashList } from '@shopify/flash-list';
import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { View } from 'react-native';
import { trainedSince } from '../../db/workouts';
import { getStore, settings } from '../../lib/boot';
import { today, training } from '../../lib/data';
import { t } from '../../lib/i18n';
import { useResource } from '../../lib/live';
import { useFormat } from '../../lib/use';
import { BackupRow } from '../account/BackupRow';
import { useWorkouts } from '../history/useWorkouts';
import { WorkoutItem } from '../history/WorkoutItem';
import { Gap, NEWEST_ON_TOP } from '../home/HomeScreen';
import { Screen } from '../shell/Screen';

const WEEKS = 12;

/** S10. Statistics, measures and the calendar join the buttons with their milestones. */
export function YouScreen() {
  const router = useRouter();
  const { workouts, more } = useWorkouts();
  const gear = <IconButton icon="settings" label={t('you.settings')} onPress={() => router.push('/settings')} />;
  return (
    <Screen
      title={t('you.name')} big end={gear}
      body={
        <FlashList
          data={workouts}
          keyExtractor={(w) => w.id}
          onEndReached={more}
          maintainVisibleContentPosition={NEWEST_ON_TOP}
          ItemSeparatorComponent={Gap}
          contentContainerStyle={{ paddingBottom: space[6] }}
          ListHeaderComponent={<Top />}
          ListEmptyComponent={<EmptyState icon="you" title={t('you.empty.title')} detail={t('you.empty.detail')} />}
          renderItem={({ item }) => <WorkoutItem workout={item} plain />}
        />
      }
    />
  );
}

function Top() {
  const router = useRouter();
  const f = useFormat();
  const { count, version } = useResource(training);
  const { firstWeekday } = useResource(settings);
  const weeks = useMemo(() => {
    const first = addDays(weekStart(today(), firstWeekday), -7 * (WEEKS - 1));
    const seconds = Map.groupBy(trainedSince(getStore(), first), (w) => weekStart(w.localDate, firstWeekday));
    return Array.from({ length: WEEKS }, (_, i) => {
      const day = addDays(first, 7 * i);
      return { day, hours: (seconds.get(day) ?? []).reduce((sum, w) => sum + w.durationS, 0) / 3600 };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- read again when saved training changes
  }, [firstWeekday, version]);
  return (
    <View style={{ gap: space[5], paddingBottom: space[4] }}>
      <View style={{ paddingHorizontal: size.gutter }}><StatRow stats={[{ label: t('you.workouts'), value: f.whole(count) }]} big /></View>
      {weeks.some((w) => w.hours > 0) && (
        <View style={{ paddingHorizontal: size.gutter }}>
          <BarChart title={t('you.weeks')} bars={weeks.map((w) => ({ label: String(Number(w.day.slice(8))), long: t('you.week', { day: f.shortDay(w.day) }), value: w.hours }))} format={(n) => t('you.hours', { n: f.count(n) })} />
        </View>
      )}
      <ListGroup><ListRow title={t('you.exercises')} icon="train" onPress={() => router.push('/exercises')} /><BackupRow /></ListGroup>
      <T kind="title" accessibilityRole="header" style={{ paddingHorizontal: size.gutter }}>{t('you.workouts')}</T>
    </View>
  );
}
