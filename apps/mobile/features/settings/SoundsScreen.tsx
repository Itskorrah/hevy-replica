import { Banner, ListGroup, ListRow, Segmented, size, space, T } from '@log/design';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { AppState, Linking, Platform, View } from 'react-native';
import { alertPermission, askAlerts } from '../../lib/alerts';
import { changeSettings, settings } from '../../lib/boot';
import { t } from '../../lib/i18n';
import { useResource } from '../../lib/live';
import { preview, previewRest, REST_SOUNDS, restSound, vibrate, VOLUMES, type Volume } from '../../lib/sounds';
import { Screen } from '../shell/Screen';

/** S46. Every choice can be heard as it is made. */
export function SoundsScreen() {
  const router = useRouter();
  const now = useResource(settings);
  const [allowed, setAllowed] = useState<Awaited<ReturnType<typeof alertPermission>>>('allowed');
  useEffect(() => {
    const look = () => void alertPermission().then(setAllowed);
    look();
    // Back from the system's settings, where it may have been changed.
    const change = AppState.addEventListener('change', (state) => { if (state === 'active') look(); });
    return () => change.remove();
  }, []);
  const timer = now.timerVolume as Volume;
  const volumes = [
    { key: 'timerVolume', play: (v: Volume) => { if (v !== 'off') previewRest(restSound(), v); } },
    { key: 'tickVolume', play: (v: Volume) => preview('tick', v) },
    { key: 'prVolume', play: (v: Volume) => preview('record', v) },
  ] as const;
  return (
    <Screen title={t('settings.sounds')} onBack={() => router.back()}>
      {allowed !== 'allowed' && (
        <View style={{ paddingHorizontal: space[2] }}>
          <Banner
            kind="warning" title={t('sounds.refused')} detail={t('sounds.refused.detail')}
            action={allowed === 'unasked' ? { label: t('alerts.allow'), onPress: () => void askAlerts().then(setAllowed) } : { label: t('settings.open'), onPress: () => void Linking.openSettings() }}
          />
        </View>
      )}
      <ListGroup title={t('sounds.rest')}>
        {REST_SOUNDS.map((sound) => (
          <ListRow key={sound} kind="check" single checked={restSound() === sound} title={t(`sounds.rest.${sound}`)} onPress={() => { changeSettings({ timerSound: sound }); previewRest(sound, timer); }} />
        ))}
      </ListGroup>
      <View style={{ paddingHorizontal: size.gutter, gap: space[4] }}>
        {volumes.map(({ key, play }) => (
          <View key={key} style={{ gap: space[2] }}>
            <T kind="label">{t(`sounds.${key}`)}</T>
            <Segmented options={VOLUMES.map((v) => ({ key: v, label: t(`sounds.${v}`) }))} value={now[key] as Volume} onChange={(v) => { changeSettings({ [key]: v }); play(v); }} />
          </View>
        ))}
      </View>
      <ListGroup footer={t(Platform.OS === 'ios' ? 'sounds.silent.ios' : 'sounds.silent.android')}>
        <ListRow kind="toggle" title={t('sounds.vibrate')} detail={t('sounds.vibrate.detail')} on={now.vibrate} onChange={(on) => { changeSettings({ vibrate: on }); if (on) vibrate('record'); }} />
      </ListGroup>
    </Screen>
  );
}
