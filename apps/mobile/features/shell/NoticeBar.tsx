import { Banner, space } from '@log/design';
import { View } from 'react-native';
import { t } from '../../lib/i18n';
import { useResource } from '../../lib/live';
import { notice } from '../../lib/notice';

/** Floats above its parent: a rest bar, a footer, or an empty view at the bottom of the screen. */
export function NoticeBar({ inset = 0 }: { inset?: number }) {
  const now = useResource(notice);
  if (!now) return null;
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', bottom: '100%', marginBottom: space[2] + inset, start: space[2], end: space[2] }}>
      <Banner key={now.key} kind="info" from="bottom" title={now.text} action={now.undo && { label: t('common.undo'), onPress: now.undo }} />
    </View>
  );
}
