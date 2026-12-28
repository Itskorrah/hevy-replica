import { StyleSheet, View } from 'react-native';
import { radius, space, useTheme } from '../theme';
import { Icon } from '../ui/Icon';
import { Press } from '../ui/Press';
import { T } from '../ui/T';

export interface CalendarDay { day: number; trained?: boolean; today?: boolean; planned?: boolean; future?: boolean; /** "Monday 14 December" */ spoken: string }
interface Props {
  title?: string;
  weekdays: string[];
  /** Weeks of seven, null for days outside the month. */
  weeks: (CalendarDay | null)[][];
  onDay?: (day: number) => void;
  /** Small squares without numbers, for the year view and widgets. */
  tiny?: boolean;
}

/** Trained days are solid, planned days outlined, today is underlined. A week with training earns a mark at its end. */
export function CalendarGrid({ title, weekdays, weeks, onDay, tiny }: Props) {
  const { c, s } = useTheme();
  if (tiny) {
    const n = weeks.flat().filter((d) => d?.trained).length;
    return (
      <View accessible accessibilityLabel={`${title ?? ''}, ${n} ${s('calendar.trained')}`} style={styles.tiny}>
        {title && <T kind="caption" color="textMuted">{title}</T>}
        {weeks.map((w, i) => (
          <View key={i} style={styles.tinyWeek}>
            {w.map((d, j) => <View key={j} style={[styles.tinyDay, d && { backgroundColor: d.trained ? c.ink : c.border }, d?.today && !d.trained && { backgroundColor: c.borderInput }]} />)}
          </View>
        ))}
      </View>
    );
  }
  return (
    <View style={styles.month}>
      {title && <T kind="strong" accessibilityRole="header">{title}</T>}
      <View style={styles.week} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {weekdays.map((d, i) => <T key={i} kind="caption" color="textMuted" align="center" maxFontSizeMultiplier={1.3} style={styles.slot}>{d}</T>)}
        <View style={styles.mark} />
      </View>
      {weeks.map((w, i) => (
        <View key={i} style={styles.week}>
          {w.map((d, j) => d ? (
            <Press
              key={j}
              onPress={onDay && !d.future ? () => onDay(d.day) : undefined}
              disabled={!onDay || d.future}
              accessibilityLabel={[d.spoken, d.today && s('calendar.today'), d.trained && s('calendar.trained'), d.planned && s('calendar.planned')].filter(Boolean).join(', ')}
              style={[styles.slot, styles.day]}
            >
              <View style={[styles.face, d.trained && { backgroundColor: c.ink }, d.planned && !d.trained && { borderWidth: 1.5, borderStyle: 'dashed', borderColor: c.pencil }]}>
                <T kind={d.trained || d.today ? 'label' : 'small'} color={d.trained ? 'onInk' : d.future ? 'pencil' : 'text'} maxFontSizeMultiplier={1.3}>{d.day}</T>
                {d.today && <View style={[styles.today, { backgroundColor: d.trained ? c.onInk : c.ink }]} />}
              </View>
            </Press>
          ) : <View key={j} style={styles.slot} />)}
          <View style={styles.mark}>{w.some((d) => d?.trained) && <Icon name="check" size={14} color="textMuted" filled />}</View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  month: { gap: 2 },
  week: { flexDirection: 'row', alignItems: 'center' },
  slot: { flex: 1, minWidth: 0 },
  day: { alignItems: 'center', justifyContent: 'center' },
  face: { width: 38, height: 38, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  today: { position: 'absolute', bottom: 4, width: 14, height: 2.5, borderRadius: 1 },
  mark: { width: 22, alignItems: 'flex-end' },
  tiny: { gap: 3 },
  tinyWeek: { flexDirection: 'row', gap: 3, paddingTop: 0 },
  tinyDay: { width: 10, height: 10, borderRadius: 2, marginBottom: space[0] },
});
