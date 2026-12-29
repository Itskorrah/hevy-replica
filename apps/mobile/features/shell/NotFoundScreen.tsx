import { EmptyState } from '@log/design';
import { useRouter } from 'expo-router';
import { t } from '../../lib/i18n';
import { Screen } from './Screen';

/** Where a link ends up that leads to no screen, for example one from a newer version of the app. */
export function NotFoundScreen() {
  const router = useRouter();
  const home = () => router.replace('/');
  return (
    <Screen title={t('notFound.title')} onBack={() => (router.canGoBack() ? router.back() : home())}>
      <EmptyState icon="search" title={t('notFound.heading')} detail={t('notFound.detail')} action={{ label: t('notFound.home'), onPress: home }} />
    </Screen>
  );
}
