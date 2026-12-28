import { Banner, Button, ConfirmDialog, size, space, TextField } from '@log/design';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';
import { join, leave, signIn } from '../../lib/account';
import { t, type TextKey } from '../../lib/i18n';
import { Screen } from '../shell/Screen';
import { looksLikeEmail } from './CreateScreen';

/** S04, by email. Forgotten passwords, usernames, Apple and Google come with accounts in M4. */
export function SignInScreen() {
  const router = useRouter();
  const given = useLocalSearchParams<{ email?: string }>().email ?? '';
  const [email, setEmail] = useState(given);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<TextKey | null>(null);
  const [ask, setAsk] = useState(0);
  const back = () => router.back();

  const go = async () => {
    if (!looksLikeEmail(email)) return setError('account.error.email');
    setBusy(true);
    setError(null);
    const result = await signIn(email.trim(), password);
    setBusy(false);
    if ('error' in result) setError(result.error);
    else if ('ask' in result) setAsk(result.ask);
    else back();
  };
  const add = async () => {
    setAsk(0);
    setBusy(true);
    await join();
    back();
  };
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen title={t('account.signIn')} onBack={back}>
        {error && <View style={{ paddingHorizontal: space[2] }}><Banner kind={error === 'account.error.offline' ? 'offline' : 'error'} title={t(error)} /></View>}
        <View style={{ paddingHorizontal: size.gutter, gap: space[4] }}>
          <TextField label={t('account.email')} value={email} onChange={setEmail} keyboard="email-address" fill="email" autoFocus={!given} />
          <TextField label={t('account.password')} value={password} onChange={setPassword} secure fill="password" autoFocus={!!given} onSubmit={() => void go()} />
        </View>
        <View style={{ paddingHorizontal: size.gutter, gap: space[3] }}>
          <Button label={t('account.signIn')} full busy={busy} disabled={!email || !password} onPress={() => void go()} />
          <Button label={t('account.none')} variant="text" full onPress={() => router.replace('/account/create')} />
        </View>
      </Screen>
      <ConfirmDialog
        open={ask > 0} title={t('account.add.title')} message={t('account.add.detail', { count: ask })} confirm={t('account.add.yes')} cancel={t('account.add.no')}
        onConfirm={() => void add()} onCancel={() => { setAsk(0); void leave(); }}
      />
    </KeyboardAvoidingView>
  );
}
