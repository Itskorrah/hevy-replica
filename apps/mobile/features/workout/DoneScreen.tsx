import { workoutTotals } from '@log/core';
import { Button, ShareCard, size, space, T, useTheme } from '@log/design';
import Constants from 'expo-constants';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getWorkout } from '../../db/workouts';
import { account, accountsExist } from '../../lib/account';
import { getStore, settings } from '../../lib/boot';
import { recordsIn, training } from '../../lib/data';
import { recordName } from '../../lib/format';
import { t } from '../../lib/i18n';
import { useResource } from '../../lib/live';
import { useFormat } from '../../lib/use';
import { stripOf } from '../shell/WorkoutBar';

/** S24, simple: one card for each record, then the workout. Sharing comes later. */
export function DoneScreen() {
  const { c, width, scheme } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const f = useFormat();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { count } = useResource(training);
  const { email, backup } = useResource(account);
  const { countWarmups } = useResource(settings);
  const [workout] = useState(() => getWorkout(getStore(), id));
  const [records] = useState(() => (workout ? recordsIn(workout).filter((r) => r.event.current) : []));
  const done = () => router.dismissTo('/');
  if (!workout) return <View style={{ flex: 1, justifyContent: 'center', padding: size.gutter, backgroundColor: c.bg }}><Button label={t('common.done')} full onPress={done} /></View>;

  const totals = workoutTotals(workout.exercises, { countWarmups, bodyWeightKg: workout.bodyWeightKg });
  const strip = stripOf(workout.exercises.map((e) => ({ sets: e.sets.map((s) => ({ ...s, done: true, completedAt: null, target: false })) })));
  const card = Math.min(320, width - 2 * size.gutter);
  const mark = Constants.expoConfig?.name ?? '';
  const tone = scheme === 'dark' ? 'dark' : 'light';
  // What was lifted, never with body weight: the picture is made to be shown to others.
  const lifted = totals.externalVolumeKg > 0;
  const [hero = '', unit] = (lifted ? f.totalKg(totals.externalVolumeKg) : f.length(workout.durationS)).split(/ (?=\D+$)/);
  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top, paddingBottom: insets.bottom + space[3] }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', gap: space[5], paddingVertical: space[5] }}>
        <View style={{ paddingHorizontal: size.gutter, gap: space[1] }}>
          <T kind="heading" align="center" accessibilityRole="header">{t('done.title')}</T>
          <T color="textMuted" align="center">{t(count === 1 ? 'done.first' : 'done.count', { count })}</T>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={card + space[3]} decelerationRate="fast" contentContainerStyle={{ gap: space[3], paddingHorizontal: (width - card) / 2 }}>
          {records.map(({ exerciseId, event }) => {
            const name = workout.exercises.find((e) => e.exerciseId === exerciseId)?.name ?? '';
            const [value = '', of] = f.record(event.kind, event.value).split(' ');
            return <ShareCard key={`${exerciseId}-${event.kind}`} width={card} tone={tone} mark={mark} title={name} hero={value} unit={of} detail={recordName(event.kind)} />;
          })}
          <ShareCard width={card} tone={tone} mark={mark} title={workout.title} hero={hero} unit={unit} strip={strip} detail={[lifted && f.length(workout.durationS), t('done.sets', { count: totals.sets }), records.length > 0 && t('done.records', { count: records.length })].filter(Boolean).join(', ')} />
        </ScrollView>
      </ScrollView>
      <View style={{ paddingHorizontal: size.gutter, width: '100%', maxWidth: size.readable, alignSelf: 'center', gap: space[2] }}>
        {accountsExist && !email && backup !== 'expired' && <Button label={t('account.only.link')} variant="text" full onPress={() => { done(); router.push('/account/create'); }} />}
        <Button label={t('common.done')} full onPress={done} />
      </View>
    </View>
  );
}
