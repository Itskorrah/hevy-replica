import { StyleSheet, View } from 'react-native';
import { radius, size, space, useTheme } from '../theme';
import { Icon } from '../ui/Icon';
import { Press } from '../ui/Press';
import { T } from '../ui/T';
import { Button, IconButton } from './Button';

interface CardProps {
  title: string;
  /** The exercises in one line of text, cut after two lines. */
  exercises: string;
  start: string;
  menuLabel: string;
  onOpen: () => void;
  onStart: () => void;
  onMenu: () => void;
  /** Holding the card starts sorting. */
  onHold?: () => void;
}

/** A routine on the Train tab. Start is on the card, so training begins with one tap. */
export function RoutineCard({ title, exercises, start, menuLabel, onOpen, onStart, onMenu, onHold }: CardProps) {
  const { c, large } = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: c.surface }]}>
      <View style={styles.head}>
        <Press onPress={onOpen} onLongPress={onHold} accessibilityLabel={`${title}. ${exercises}`} style={styles.text}>
          <T kind="title" numberOfLines={large ? 4 : 2}>{title}</T>
          {!!exercises && <T kind="small" color="textMuted" numberOfLines={large ? 6 : 2}>{exercises}</T>}
        </Press>
        <IconButton icon="more" label={menuLabel} onPress={onMenu} />
      </View>
      <View style={styles.foot}><Button label={start} onPress={onStart} full /></View>
    </View>
  );
}

interface FolderProps { title: string; count: number; open: boolean; onToggle: () => void; menuLabel?: string; onMenu?: () => void; onHold?: () => void }

/** The heading of a group of routines. Tapping it folds the group. */
export function FolderHeader({ title, count, open, onToggle, menuLabel = '', onMenu, onHold }: FolderProps) {
  return (
    <View style={styles.folder}>
      <Press onPress={onToggle} onLongPress={onHold} accessibilityLabel={`${title}, ${count}`} accessibilityState={{ expanded: open }} style={styles.folderName}>
        <Icon name={open ? 'down' : 'forward'} size={18} color="textMuted" />
        <T kind="label" color="textMuted" numberOfLines={2} style={styles.shrink}>{`${title} (${count})`}</T>
      </Press>
      {onMenu && <IconButton icon="more" label={menuLabel} onPress={onMenu} color="textMuted" />}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginHorizontal: size.gutter, borderRadius: radius.lg, paddingBottom: space[4] },
  head: { flexDirection: 'row', alignItems: 'flex-start', paddingTop: space[2], paddingEnd: space[1] },
  text: { flex: 1, minWidth: 0, gap: space[1], justifyContent: 'center', paddingStart: space[4], paddingVertical: space[2] },
  foot: { paddingHorizontal: space[4], paddingTop: space[2] },
  folder: { flexDirection: 'row', alignItems: 'center', paddingStart: size.gutter, paddingEnd: size.gutter + space[1] },
  folderName: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space[2] },
  shrink: { flexShrink: 1 },
});
