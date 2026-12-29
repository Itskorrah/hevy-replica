import type { ReactNode } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { radius, size, space, useTheme, type IconName } from '../theme';
import { Icon } from '../ui/Icon';
import { Press } from '../ui/Press';
import { T } from '../ui/T';
import { IconButton } from './Button';

export interface Tab { key: string; label: string; icon: IconName; badge?: number }
interface TabBarProps { tabs: Tab[]; active: string; onSelect: (key: string) => void; bottomInset?: number; /** Side rail for tablets and open foldables. */ rail?: boolean }

// VoiceOver has no tab trait here: the role would leave the control with no role at all.
const TAB_ROLE = Platform.OS === 'ios' ? 'button' : 'tab';

export function TabBar({ tabs, active, onSelect, bottomInset = 0, rail }: TabBarProps) {
  const { c } = useTheme();
  return (
    <View
      accessibilityRole="tablist"
      style={[rail ? styles.rail : styles.bar, { backgroundColor: c.surface, borderColor: c.border }, !rail && { paddingBottom: bottomInset }]}
    >
      {tabs.map((t) => {
        const on = t.key === active;
        return (
          <Press key={t.key} onPress={() => onSelect(t.key)} accessibilityRole={TAB_ROLE} accessibilityLabel={t.badge ? `${t.label}, ${t.badge}` : t.label} accessibilityState={{ selected: on }} style={rail ? styles.railTab : styles.tab}>
            <Icon name={t.icon} size={24} color={on ? 'text' : 'textMuted'} filled={on} />
            <T kind={on ? 'label' : 'small'} color={on ? 'text' : 'textMuted'} numberOfLines={1} maxFontSizeMultiplier={1.2} style={styles.tabText}>{t.label}</T>
            {!!t.badge && <View style={[styles.badge, { backgroundColor: c.danger, borderColor: c.surface }]} />}
          </Press>
        );
      })}
    </View>
  );
}

interface HeaderProps {
  title?: string;
  /** Large title for the top of a tab. */
  big?: boolean;
  onBack?: () => void;
  start?: ReactNode;
  end?: ReactNode;
  topInset?: number;
  /** A line appears once content has scrolled under the header. */
  scrolled?: boolean;
}

export function Header({ title, big, onBack, start, end, topInset = 0, scrolled }: HeaderProps) {
  const { c, s } = useTheme();
  return (
    <View style={[styles.header, { backgroundColor: c.bg, minHeight: 56 + topInset, paddingTop: topInset, borderBottomColor: scrolled ? c.border : 'transparent' }]}>
      {onBack && <IconButton icon="back" label={s('header.back')} onPress={onBack} />}
      {start}
      <T kind={big ? 'heading' : 'title'} accessibilityRole="header" numberOfLines={2} maxFontSizeMultiplier={1.8} style={[styles.headerTitle, (big || (!onBack && !start)) && styles.headerInset]}>{title}</T>
      {end && <View style={styles.headerEnd}>{end}</View>}
    </View>
  );
}

interface SegmentedProps<K extends string> { options: { key: K; label: string }[]; value: K; onChange: (key: K) => void }

/** Switches between two to four views of the same place. */
export function Segmented<K extends string>({ options, value, onChange }: SegmentedProps<K>) {
  const { c, large } = useTheme();
  return (
    <View accessibilityRole="tablist" style={[styles.segments, large && styles.segmentsTall, { backgroundColor: c.accentSoft }]}>
      {options.map((o) => {
        const on = o.key === value;
        return (
          <Press key={o.key} onPress={() => onChange(o.key)} accessibilityRole={TAB_ROLE} accessibilityLabel={o.label} accessibilityState={{ selected: on }} style={[styles.segment, on && { backgroundColor: c.accent }]}>
            <T kind="label" color={on ? 'onAccent' : 'text'} numberOfLines={1}>{o.label}</T>
          </Press>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth },
  rail: { width: 88, borderEndWidth: StyleSheet.hairlineWidth, alignItems: 'stretch', gap: space[2], paddingVertical: space[5] },
  tab: { flex: 1, minHeight: size.tabBar, alignItems: 'center', justifyContent: 'center', gap: 1 },
  railTab: { minHeight: 64, alignItems: 'center', justifyContent: 'center', gap: 2 },
  tabText: { fontSize: 13, lineHeight: 16 },
  badge: { position: 'absolute', top: 6, start: '55%', width: 12, height: 12, borderRadius: 6, borderWidth: 2 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space[1], borderBottomWidth: StyleSheet.hairlineWidth },
  headerTitle: { flex: 1 },
  headerInset: { paddingStart: space[3] },
  headerEnd: { flexDirection: 'row', alignItems: 'center' },
  segments: { flexDirection: 'row', borderRadius: radius.md, padding: 3 },
  segmentsTall: { flexDirection: 'column' },
  segment: { flexGrow: 1, minHeight: size.touch, borderRadius: radius.md - 3, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space[2] },
});
