import { ListGroup, ListRow } from '@log/design';
import { useRouter } from 'expo-router';
import { t } from '../../lib/i18n';
import { Screen } from '../shell/Screen';

export function LicencesScreen() {
  const router = useRouter();
  return (
    <Screen title={t('licences.title')} onBack={() => router.back()}>
      <ListGroup>
        <ListRow title={t('licences.fonts.title')} detail={t('licences.fonts.detail')} />
        <ListRow title={t('licences.icons.title')} detail={t('licences.icons.detail')} />
      </ListGroup>
    </Screen>
  );
}
