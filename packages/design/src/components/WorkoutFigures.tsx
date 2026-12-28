import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { size, space, useTheme } from '../theme';
import { Press } from '../ui/Press';
import { T } from '../ui/T';

export interface WorkoutFigure { key: string; label: string; value: string; /** "23 minutes 14 seconds" for the running time. */ spoken?: string; muted?: boolean; onPress?: () => void }

/**
 * Time, volume and sets above a workout, label over value, with a small body picture at the end.
 * With large text it becomes one line per figure; let it scroll with the list then, so the sets keep the screen.
 */
export function WorkoutFigures({ figures, end }: { figures: WorkoutFigure[]; end?: ReactNode }) {
  const { c, large } = useTheme();
  return (
    <View style={[styles.row, large && styles.stack, { backgroundColor: c.surface, borderBottomColor: c.border }]}>
      {figures.map((f) => (
        <Press key={f.key} onPress={f.onPress} disabled={!f.onPress} accessibilityLabel={`${f.label}, ${f.spoken ?? f.value}`} style={large ? styles.wide : styles.figure}>
          <T kind="small" color="textMuted" numberOfLines={1}>{f.label}</T>
          <T kind="figure" color={f.muted ? 'textMuted' : 'text'} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{f.value}</T>
        </Press>
      ))}
      {end && !large && <View style={styles.end}>{end}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingHorizontal: size.gutter, paddingVertical: space[2], borderBottomWidth: StyleSheet.hairlineWidth },
  stack: { flexDirection: 'column', alignItems: 'stretch', gap: 0 },
  figure: { flex: 1, alignItems: 'flex-start', justifyContent: 'center' },
  wide: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space[3] },
  end: { flexDirection: 'row', gap: space[1] },
});
