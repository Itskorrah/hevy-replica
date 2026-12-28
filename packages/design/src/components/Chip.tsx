import { StyleSheet } from 'react-native';
import { radius, size, space, useTheme, type IconName } from '../theme';
import { Icon } from '../ui/Icon';
import { Press } from '../ui/Press';
import { T } from '../ui/T';

interface Props {
  label: string;
  onPress?: () => void;
  icon?: IconName;
  selected?: boolean;
  /** Shows a cross and calls this when the chip is tapped while selected. */
  onClear?: () => void;
  /** Opens a sheet: shows a small arrow. */
  opens?: boolean;
  disabled?: boolean;
  /** Caps text growth where the space is fixed, as in the keypad's top row. */
  maxScale?: number;
}

/** A small choice or value. Selected chips are filled, so the state never depends on hue. */
export function Chip({ label, onPress, icon, selected, onClear, opens, disabled, maxScale }: Props) {
  const { c } = useTheme();
  const fg = selected ? 'onAccent' : 'text';
  const clears = selected && onClear;
  return (
    <Press
      onPress={clears ? onClear : onPress}
      disabled={disabled}
      accessibilityLabel={label}
      accessibilityState={{ selected: !!selected, disabled: !!disabled }}
      style={[styles.chip, { backgroundColor: selected ? c.accent : c.accentSoft }, disabled && { opacity: 0.5 }]}
    >
      {icon && <Icon name={icon} size={17} color={fg} fixed={maxScale !== undefined} />}
      <T kind="label" color={fg} numberOfLines={1} maxFontSizeMultiplier={maxScale}>{label}</T>
      {(clears || opens) && <Icon name={clears ? 'close' : 'down'} size={14} color={fg} />}
    </Press>
  );
}

const styles = StyleSheet.create({
  chip: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: size.touch, paddingHorizontal: space[3], borderRadius: radius.md },
});
