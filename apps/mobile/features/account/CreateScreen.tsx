import { ageOn } from '@log/core';
import { Banner, Button, EmptyState, size, space, T, TextField } from '@log/design';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';
import { account, createAccount } from '../../lib/account';
import { today, training } from '../../lib/data';
import { t, type TextKey } from '../../lib/i18n';
import { useResource } from '../../lib/live';
import { Screen } from '../shell/Screen';
import { BirthDate } from './BirthDate';

export const looksLikeEmail = (text: string) => /^\S+@\S+\.\S+$/.test(text.trim());
const MIN_AGE = 16;
const MIN_PASSWORD = 8;

/** S03, by email. Apple and Google, the username and the legal texts come with accounts in M4. */
export function CreateScreen() {
  const router = useRouter();
  const { count } = useResource(training);
  const { backup, refused } = useResource(account);
  const safe = backup === 'done' && !refused;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [born, setBorn] = useState<string | null>(null);
  const [left, setLeft] = useState({ email: false, password: false });
  const [state, setState] = useState<'form' | 'busy' | 'young' | 'mail' | 'joined'>('form');
  const [error, setError] = useState<TextKey | null>(null);
  const back = () => router.back();

  const create = async () => {
    setLeft({ email: true, password: true });
    if (!born || !looksLikeEmail(email) || password.length < MIN_PASSWORD) return;
    if (ageOn(born, today()) < MIN_AGE) {
      setBorn(null); // not kept, not even here
      return setState('young');
    }
    setState('busy');
    setError(null);
    const result = await createAccount(email.trim(), password, born);
    if ('error' in result) { setError(result.error); setState('form'); } else setState('mail' in result ? 'mail' : 'joined');
  };

  if (state === 'young') return <Screen title={t('account.create')} onBack={back}><EmptyState icon="info" title={t('account.young.title')} detail={t('account.young.detail')} action={{ label: t('common.done'), onPress: back }} /></Screen>;
  if (state === 'mail') return <Screen title={t('account.create')} onBack={back}><EmptyState icon="info" title={t('account.mail.title')} detail={t('account.mail.detail', { email: email.trim() })} action={{ label: t('account.signIn'), onPress: () => router.replace('/account/sign-in') }} /></Screen>;
  if (state === 'joined') return <Screen title={t('account.create')} onBack={back}><EmptyState icon="check" title={count && safe ? t('account.joined', { count }) : t('account.joined.none')} detail={safe ? email.trim() : refused ? t('account.refused', { count: refused }) : t('account.joined.later')} action={{ label: t('common.done'), onPress: back }} /></Screen>;
  const known = error === 'account.error.known';
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen title={t('account.create')} onBack={back}>
        <View style={{ paddingHorizontal: size.gutter }}><T color="textMuted">{t('account.why')}</T></View>
        {error && <View style={{ paddingHorizontal: space[2] }}><Banner kind={error === 'account.error.offline' ? 'offline' : 'error'} title={t(error)} action={known ? { label: t('account.signIn'), onPress: () => router.replace({ pathname: '/account/sign-in', params: { email: email.trim() } }) } : undefined} /></View>}
        <View style={{ paddingHorizontal: size.gutter, gap: space[4] }}>
          <TextField label={t('account.email')} value={email} onChange={setEmail} keyboard="email-address" fill="email" onBlur={() => setLeft((l) => ({ ...l, email: !!email }))} error={left.email && !looksLikeEmail(email) ? t('account.error.email') : undefined} />
          <TextField label={t('account.password')} value={password} onChange={setPassword} secure fill="new-password" onBlur={() => setLeft((l) => ({ ...l, password: !!password }))} hint={t('account.password.hint')} error={left.password && password.length < MIN_PASSWORD ? t('account.error.short') : undefined} />
        </View>
        <BirthDate value={born} onChange={setBorn} />
        <View style={{ paddingHorizontal: size.gutter }}><T kind="small" color="textMuted">{t('account.born.why')}</T></View>
        <View style={{ paddingHorizontal: size.gutter, gap: space[3] }}>
          <Button label={t('account.create')} full busy={state === 'busy'} disabled={!email || !password || !born} onPress={() => void create()} />
          <Button label={t('account.have')} variant="text" full onPress={() => router.replace({ pathname: '/account/sign-in', params: { email: email.trim() } })} />
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}
