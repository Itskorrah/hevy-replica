import { EmptyState, space } from '@log/design';
import { FlashList } from '@shopify/flash-list';
import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { t } from '../../lib/i18n';
import { useWorkouts } from '../history/useWorkouts';
import { WorkoutItem } from '../history/WorkoutItem';
import { Screen } from '../shell/Screen';

/** Otherwise a list holds its place when a workout is added, and the one just saved stays out of sight above. */
export const NEWEST_ON_TOP = { disabled: true };
export const Gap = () => <View style={{ height: 10 }} />;

/** S05 before there are other people: your own workouts, newest first. */
export function HomeScreen() {
  const router = useRouter();
  const { workouts, more } = useWorkouts();
  if (!workouts.length) {
    return (
      <Screen title={t('tabs.home')} big>
        <EmptyState icon="home" title={t('home.empty.title')} detail={t('home.empty.detail')} action={{ label: t('home.start'), onPress: () => router.navigate('/train') }} />
      </Screen>
    );
  }
  return (
    <Screen
      title={t('tabs.home')} big
      body={
        <FlashList
          data={workouts}
          keyExtractor={(w) => w.id}
          onEndReached={more}
          maintainVisibleContentPosition={NEWEST_ON_TOP}
          ItemSeparatorComponent={Gap}
          contentContainerStyle={{ paddingBottom: space[6] }}
          renderItem={({ item }) => <WorkoutItem workout={item} />}
        />
      }
    />
  );
}
