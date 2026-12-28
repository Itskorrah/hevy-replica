import { EmptyState } from '@log/design';
import { t } from '../../lib/i18n';
import { Screen } from '../shell/Screen';

export function TrainScreen() {
  return (
    <Screen title={t('tabs.train')} big>
      <EmptyState icon="train" title={t('train.empty.title')} detail={t('train.empty.detail')} />
    </Screen>
  );
}
