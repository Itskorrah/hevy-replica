import { ListRow } from '@log/design';
import { useRouter } from 'expo-router';
import { account, accountsExist, backUp } from '../../lib/account';
import { t } from '../../lib/i18n';
import { useResource } from '../../lib/live';

/** Whether this training exists anywhere else, and the way to change that. */
export function BackupRow() {
  const router = useRouter();
  const a = useResource(account);
  if (!accountsExist) return null;
  if (a.backup === 'expired') return <ListRow title={a.email ?? t('account.title')} detail={t('account.expired')} icon="warning" onPress={() => router.push({ pathname: '/account/sign-in', params: { email: a.email ?? '' } })} />;
  if (!a.email) return <ListRow title={t('account.only.title')} detail={t('account.only.detail')} icon="info" onPress={() => router.push('/account/create')} />;
  const detail = a.backup === 'busy' ? t('account.busy')
    : a.backup === 'offline' ? t('account.offline')
    : a.backup === 'failed' ? t('account.failed')
      : a.refused ? t('account.refused', { count: a.refused })
        : a.waiting ? t('account.waiting', { count: a.waiting }) : t('account.saved');
  return <ListRow title={a.email} detail={detail} icon={a.refused || a.backup === 'failed' ? 'warning' : a.backup === 'offline' ? 'info' : 'check'} acts onPress={() => void backUp()} />;
}
