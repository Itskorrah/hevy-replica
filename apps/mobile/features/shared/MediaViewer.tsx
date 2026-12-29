import type { Media } from '@log/core';
import { EmptyState, IconButton, space, useTheme, type Media as Shown } from '@log/design';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useState } from 'react';
import { Image, Modal, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { t } from '../../lib/i18n';
import { mediaFile } from '../../lib/media';
import { fetchMedia } from '../../lib/mediaBackup';

const alt = (m: Media, all: Media[]) => t(m.kind === 'video' ? 'media.video' : 'media.photo', { n: all.filter((x) => x.kind === m.kind).indexOf(m) + 1 });

/** The photos and video of a workout as the design draws them. What this phone does not have yet is fetched, small first. */
export function useMedia(media: Media[]): Shown[] {
  const [, redraw] = useState(0);
  const [failed, setFailed] = useState<string[]>([]);
  const missing = media.filter((m) => !mediaFile(m, true).exists && !mediaFile(m).exists && !failed.includes(m.id));
  const ids = missing.map((m) => m.id).join();
  useEffect(() => {
    let here = true;
    for (const m of missing) void fetchMedia(m, true).then((ok) => {
      if (!here) return;
      if (ok) redraw((n) => n + 1);
      else setFailed((all) => [...all, m.id]);
    });
    return () => { here = false; };
  }, [ids]); // eslint-disable-line react-hooks/exhaustive-deps -- the ids say which files are missing
  return media.map((m): Shown => {
    const file = [mediaFile(m, m.kind === 'video'), mediaFile(m, true)].find((x) => x.exists);
    return { id: m.id, kind: m.kind === 'video' ? 'video' : 'photo', uri: file?.uri, alt: alt(m, media), state: file ? 'ready' : failed.includes(m.id) ? 'failed' : 'loading' };
  });
}

/** One photo or video, large. */
export function MediaViewer({ media, id, onClose }: { media: Media[]; id: string | null; onClose: () => void }) {
  const m = media.find((x) => x.id === id);
  return m ? <Viewer key={m.id} m={m} label={alt(m, media)} onClose={onClose} /> : null;
}

function Viewer({ m, label, onClose }: { m: Media; label: string; onClose: () => void }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const [state, setState] = useState<'ready' | 'loading' | 'failed'>(mediaFile(m).exists ? 'ready' : 'loading');
  useEffect(() => {
    if (state !== 'loading') return;
    let here = true;
    void fetchMedia(m, false).then((ok) => { if (here) setState(ok ? 'ready' : 'failed'); });
    return () => { here = false; };
  }, [m, state]);
  const { uri } = mediaFile(m);
  return (
    <Modal visible animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <View accessibilityViewIsModal style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top, paddingBottom: insets.bottom }}>
        <View style={{ alignItems: 'flex-end', padding: space[1] }}><IconButton icon="close" label={t('common.close')} onPress={onClose} /></View>
        {state === 'failed' ? <EmptyState icon="offline" title={t('media.missing')} detail={t('media.missing.detail')} action={{ label: t('failure.retry'), onPress: () => setState('loading') }} />
          : state === 'loading' ? null
          : m.kind === 'video' ? <Player uri={uri} label={label} />
          : <Image source={{ uri }} accessible accessibilityLabel={label} style={{ flex: 1 }} resizeMode="contain" />}
      </View>
    </Modal>
  );
}

function Player({ uri, label }: { uri: string; label: string }) {
  const player = useVideoPlayer(uri, (p) => { p.audioMixingMode = 'mixWithOthers'; p.play(); });
  return <VideoView player={player} accessibilityLabel={label} style={StyleSheet.flatten([{ flex: 1 }])} contentFit="contain" />;
}
