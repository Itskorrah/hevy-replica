import { EmptyState } from '@log/design';
import { t } from '../../lib/i18n';
import { Screen } from '../shell/Screen';

export function HomeScreen() {
  return (
    <Screen title={t('tabs.home')} big>
      <EmptyState icon="home" title={t('home.empty.title')} detail={t('home.empty.detail')} />
    </Screen>
  );
}
