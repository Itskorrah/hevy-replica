import { EmptyState, IconButton } from '@log/design';
import { useRouter } from 'expo-router';
import { t } from '../../lib/i18n';
import { Screen } from '../shell/Screen';

export function YouScreen() {
  const router = useRouter();
  return (
    <Screen title={t('you.name')} big end={<IconButton icon="settings" label={t('you.settings')} onPress={() => router.push('/settings')} />}>
      <EmptyState icon="you" title={t('you.empty.title')} detail={t('you.empty.detail')} />
    </Screen>
  );
}
