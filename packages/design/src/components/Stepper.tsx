import { StyleSheet, View } from 'react-native';
import { useTheme } from '../theme';
import { T } from '../ui/T';
import { IconButton } from './Button';

interface Props { value: number; min: number; max: number; step?: number; label: string; /** How the number reads, such as "2,5 kg". */ show?: (value: number) => string; onChange: (value: number) => void }

/** A small number changed one step at a time. To a screen reader it is one control that goes up and down. */
export function Stepper({ value, min, max, step = 1, label, show = String, onChange }: Props) {
  const { s } = useTheme();
  const to = (by: number) => onChange(Math.min(max, Math.max(min, Math.round((value + by) * 1000) / 1000)));
  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ text: show(value) }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => to(e.nativeEvent.actionName === 'increment' ? step : -step)}
      style={styles.row}
    >
      <IconButton icon="minus" label={s('stepper.less')} disabled={value <= min} onPress={() => to(-step)} />
      <T kind="figure" align="center" style={styles.value} maxFontSizeMultiplier={1.6}>{show(value)}</T>
      <IconButton icon="plus" label={s('stepper.more')} disabled={value >= max} onPress={() => to(step)} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  value: { minWidth: 44 },
});
