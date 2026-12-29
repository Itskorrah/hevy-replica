import { Image, ScrollView, StyleSheet, View } from 'react-native';
import { radius, size, space, useTheme } from '../theme';
import { Icon } from '../ui/Icon';
import { Press } from '../ui/Press';
import { T } from '../ui/T';
import type { Media } from './Social';

interface Props {
  items: Media[];
  onOpen: (id: string) => void;
  onRemove: (id: string) => void;
  /** Leave out where there is only ever one, and it is there. */
  onAdd?: () => void;
  addLabel: string;
  /** Why nothing more can be added. The button stays and is read with it. */
  full?: string;
  busy?: boolean;
}

const TILE = 88;

/** Photos and video while a workout is being saved or changed: small tiles that can be taken out again, and one to add more. */
export function MediaTiles({ items, onOpen, onRemove, onAdd, addLabel, full, busy }: Props) {
  const { c, s } = useTheme();
  return (
    <View style={{ gap: space[2] }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {items.map((m) => (
          <View key={m.id} style={styles.tile}>
            <Press onPress={() => onOpen(m.id)} accessibilityRole="imagebutton" accessibilityLabel={m.alt} style={[styles.picture, { backgroundColor: c.accentSoft }]}>
              {m.uri ? <Image source={{ uri: m.uri }} style={StyleSheet.absoluteFill} resizeMode="cover" /> : <Icon name={m.state === 'failed' ? 'imageBroken' : 'image'} color="textMuted" />}
              {m.kind === 'video' && <View style={[styles.play, { backgroundColor: c.accent }]}><Icon name="play" size={16} color="onAccent" filled /></View>}
            </Press>
            <Press onPress={() => onRemove(m.id)} accessibilityLabel={s('media.remove', { name: m.alt })} hitSlop={4} style={styles.remove}>
              <View style={[styles.cross, { backgroundColor: c.accent }]}><Icon name="close" size={14} color="onAccent" /></View>
            </Press>
          </View>
        ))}
        {onAdd && <Press
          onPress={onAdd} disabled={!!full || busy} accessibilityLabel={[addLabel, full].filter(Boolean).join('. ')} accessibilityState={{ busy: !!busy, disabled: !!full }}
          style={[items.length ? styles.picture : styles.wide, { borderWidth: 1.5, borderColor: c.borderInput }, (!!full || busy) && { opacity: 0.5 }]}
        >
          <Icon name="camera" />
          {!items.length && <T kind="strong">{addLabel}</T>}
        </Press>}
      </ScrollView>
      {full && <T kind="small" color="textMuted" style={{ paddingHorizontal: size.gutter }}>{full}</T>}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { paddingHorizontal: size.gutter, gap: space[3], flexGrow: 1 },
  tile: { width: TILE, height: TILE },
  picture: { width: TILE, height: TILE, borderRadius: radius.md, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  wide: { flex: 1, flexDirection: 'row', gap: space[2], minHeight: size.button, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space[3] },
  play: { width: 32, height: 32, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  remove: { position: 'absolute', top: -4, end: -4, alignItems: 'flex-end' },
  cross: { width: 24, height: 24, borderRadius: radius.sm, margin: 6, alignItems: 'center', justifyContent: 'center' },
});
