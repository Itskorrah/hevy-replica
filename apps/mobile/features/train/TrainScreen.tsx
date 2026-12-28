import { Button, ConfirmDialog, EmptyState, size, T } from '@log/design';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { live, timeZone } from '../../lib/data';
import { t } from '../../lib/i18n';
import { Screen } from '../shell/Screen';
import { openWorkout } from '../shell/WorkoutBar';

/** S11. Routines come with milestone M3. */
export function TrainScreen() {
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const begin = () => {
    if (live.begin({ title: '', timeZone: timeZone() })) openWorkout(router);
  };
  const discard = () => {
    setAsking(false);
    if (live.discard()) begin();
  };
  return (
    <Screen title={t('tabs.train')} big>
      <View style={{ paddingHorizontal: size.gutter, gap: size.gutter }}>
        <Button label={t('train.start')} icon="plus" full onPress={() => (live.get().session ? setAsking(true) : begin())} />
        <T kind="title" accessibilityRole="header">{t('train.routines')}</T>
      </View>
      <EmptyState icon="train" title={t('train.empty.title')} detail={t('train.empty.detail')} />
      <ConfirmDialog
        open={asking} title={t('train.running.title')} message={t('train.running.detail')} confirm={t('train.running.open')} cancel={t('common.cancel')}
        onConfirm={() => { setAsking(false); openWorkout(router); }} onCancel={() => setAsking(false)} extra={{ label: t('train.running.discard'), onPress: discard }}
      />
    </Screen>
  );
}
