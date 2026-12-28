import { EmptyState } from '@log/design';
import { t } from '../../lib/i18n';
import { Screen } from '../shell/Screen';

export function TodayScreen() {
  return (
    <Screen title={t('tabs.today')} big>
      <EmptyState icon="today" title={t('today.firstDay.title')} detail={t('today.firstDay.detail')} />
    </Screen>
  );
}
