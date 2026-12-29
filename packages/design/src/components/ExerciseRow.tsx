import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { radius, size, space, useTheme } from '../theme';
import { Icon } from '../ui/Icon';
import { Press } from '../ui/Press';
import { T } from '../ui/T';
import { ExerciseFigure, type ExerciseArt } from './ExerciseFigure';

interface Props {
  id: string;
  name: string;
  /** The muscle it trains most. */
  detail: string;
  figure?: ExerciseArt;
  /** Leave out where rows are not chosen but opened. */
  checked?: boolean;
  /** "12 times", in the library. */
  value?: string;
  onPress: (id: string) => void;
  /** Opens the exercise while choosing. The drawing is a button of its own then. */
  onFigure?: (id: string) => void;
  figureLabel?: string;
  /** Leaves room for the alphabet at the edge. */
  beside?: boolean;
}

/** One exercise in the picker or the library. */
export const ExerciseRow = memo(function ExerciseRow({ id, name, detail, figure, checked, value, onPress, onFigure, figureLabel, beside }: Props) {
  const { c, large } = useTheme();
  const picture = figure ? <ExerciseFigure spec={figure} pose="end" size={48} /> : <View style={[styles.blank, { backgroundColor: c.field }]}><Icon name="train" color="textMuted" /></View>;
  return (
    <View style={[styles.row, { backgroundColor: checked ? c.accentSoft : c.surface }]}>
      {onFigure ? <Press onPress={() => onFigure(id)} accessibilityLabel={figureLabel} style={styles.picture}>{picture}</Press> : <View style={styles.picture}>{picture}</View>}
      <Press
        onPress={() => onPress(id)}
        accessibilityRole={checked === undefined ? 'button' : 'checkbox'}
        accessibilityState={checked === undefined ? undefined : { checked }}
        accessibilityLabel={[name, detail, value].filter(Boolean).join('. ')}
        style={[styles.press, beside && styles.beside]}
      >
        <View style={styles.text}>
          <T numberOfLines={large ? 4 : 2}>{name}</T>
          <T kind="small" color="textMuted">{large && value ? `${detail}, ${value}` : detail}</T>
        </View>
        {!large && value && <T kind="small" color="textMuted">{value}</T>}
        {checked !== undefined && (
          <View style={[styles.box, checked ? { backgroundColor: c.accent } : { borderWidth: 2, borderColor: c.borderInput }]}>
            {checked && <Icon name="check" size={14} color="onAccent" filled />}
          </View>
        )}
      </Press>
    </View>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 64 },
  picture: { paddingStart: size.gutter, paddingVertical: space[2], justifyContent: 'center' },
  blank: { width: 48, height: 48, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  press: { flex: 1, minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: space[3], paddingStart: space[3], paddingEnd: size.gutter, paddingVertical: space[2] },
  beside: { paddingEnd: size.gutter + 18 },
  text: { flex: 1, minWidth: 0 },
  box: { width: 26, height: 26, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
});
