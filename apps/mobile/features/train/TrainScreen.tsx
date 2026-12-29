import { Button, EmptyState, size, T } from '@log/design';
import { View } from 'react-native';
import { t } from '../../lib/i18n';
import { Screen } from '../shell/Screen';
import { useStart } from '../workout/useStart';

/** S11. Routines come with milestone M3. */
export function TrainScreen() {
  const { start, dialog } = useStart();
  return (
    <Screen title={t('tabs.train')} big>
      <View style={{ paddingHorizontal: size.gutter, gap: size.gutter }}>
        <Button label={t('train.start')} icon="plus" full onPress={() => start()} />
        <T kind="title" accessibilityRole="header">{t('train.routines')}</T>
      </View>
      <EmptyState icon="train" title={t('train.empty.title')} detail={t('train.empty.detail')} />
      {dialog}
    </Screen>
  );
}
