import { ListGroup, ListRow, T } from '@log/design';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { accountsExist } from '../../lib/account';
import { t } from '../../lib/i18n';
import { BackupRow } from '../account/BackupRow';
import { Screen } from '../shell/Screen';

export function SettingsScreen() {
  const router = useRouter();
  return (
    <Screen title={t('settings.title')} onBack={() => router.back()}>
      {accountsExist && <ListGroup title={t('account.title')}><BackupRow /></ListGroup>}
      <ListGroup title={t('settings.training')}>
        <ListRow title={t('settings.workout')} icon="train" onPress={() => router.push('/settings/workout')} />
        <ListRow title={t('settings.sounds')} icon="sound" onPress={() => router.push('/settings/sounds')} />
      </ListGroup>
      <ListGroup title={t('settings.help')}>
        <ListRow title={t('settings.licences')} onPress={() => router.push('/licences')} />
        {__DEV__ && <ListRow title={t('settings.gallery')} onPress={() => router.push('/gallery')} />}
        {__DEV__ && <ListRow title={t('settings.proofs')} onPress={() => router.push('/proofs')} />}
      </ListGroup>
      <T kind="small" color="textMuted" align="center">{t('settings.version', { version: Constants.expoConfig?.version ?? '0' })}</T>
    </Screen>
  );
}
