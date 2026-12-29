import type { Media } from '@log/core';
import { Banner, ListRow, Sheet, space } from '@log/design';
import { useState, type ReactNode } from 'react';
import { Linking, View } from 'react-native';
import { t } from '../../lib/i18n';
import { pickMedia, type Source } from '../../lib/media';

interface Options {
  /** How many more fit. */
  room: number;
  hasVideo?: boolean;
  onPicked: (media: Media[]) => void;
}

/** Asks where a photo or video comes from, gets it, and says what was wrong with it. */
export function useMediaPicker({ room, hasVideo = false, onPicked }: Options): { open: () => void; busy: boolean; sheets: ReactNode } {
  const [choosing, setChoosing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [refused, setRefused] = useState<'camera' | 'tooLong' | 'tooBig' | 'unreadable' | null>(null);
  const pick = async (source: Source) => {
    setChoosing(false);
    setRefused(null);
    setBusy(true);
    const picked = await pickMedia(source, room).catch(() => ({ refused: 'unreadable' as const }));
    setBusy(false);
    if (picked && 'refused' in picked) setRefused(picked.refused);
    else if (picked) onPicked(picked.media);
  };
  return {
    open: () => setChoosing(true), busy,
    sheets: (
      <>
        {refused && (
          <View style={{ paddingHorizontal: space[2] }}>
            <Banner kind="warning" title={t(`media.refused.${refused}`)} onDismiss={() => setRefused(null)} action={refused === 'camera' ? { label: t('settings.open'), onPress: () => void Linking.openSettings() } : undefined} />
          </View>
        )}
        {choosing && (
          <Sheet open title={t('media.add')} onClose={() => setChoosing(false)}>
            <ListRow title={t('media.takePhoto')} icon="camera" acts onPress={() => void pick('photo')} />
            <ListRow title={t(room > 1 ? 'media.choosePhotos' : 'media.choosePhoto')} icon="image" acts onPress={() => void pick('photos')} />
            <ListRow title={t('media.recordVideo')} icon="video" acts disabled={hasVideo} detail={hasVideo ? t('media.oneVideo') : undefined} onPress={() => void pick('record')} />
            <ListRow title={t('media.chooseVideo')} icon="video" acts disabled={hasVideo} detail={hasVideo ? t('media.oneVideo') : t('media.videoLimit')} onPress={() => void pick('video')} />
          </Sheet>
        )}
      </>
    ),
  };
}
