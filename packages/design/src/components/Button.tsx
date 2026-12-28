import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { radius, size, space, useTheme, type Colors, type IconName } from '../theme';
import { Icon } from '../ui/Icon';
import { Press } from '../ui/Press';
import { T } from '../ui/T';

export type ButtonVariant = 'primary' | 'neutral' | 'text' | 'danger' | 'rest';
interface Props {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  /** The small size is 44 points high, the smallest allowed. */
  small?: boolean;
  icon?: IconName;
  disabled?: boolean;
  busy?: boolean;
  full?: boolean;
  hint?: string;
}

const look: Record<ButtonVariant, { bg?: keyof Colors; fg: keyof Colors }> = {
  primary: { bg: 'accent', fg: 'onAccent' },
  neutral: { bg: 'accentSoft', fg: 'text' },
  text: { fg: 'text' },
  danger: { fg: 'danger' },
  rest: { bg: 'rest', fg: 'onRest' },
};

export function Button({ label, onPress, variant = 'primary', small, icon, disabled, busy, full, hint }: Props) {
  const { c, s } = useTheme();
  const { bg, fg } = look[variant];
  const color = disabled && bg ? 'textMuted' : fg;
  return (
    <Press
      onPress={onPress}
      disabled={disabled || busy}
      accessibilityLabel={busy ? s('button.busy', { label }) : label}
      accessibilityHint={hint}
      accessibilityState={{ disabled: !!disabled, busy: !!busy }}
      style={[
        styles.base,
        small ? styles.small : styles.big,
        bg ? { backgroundColor: disabled ? c.accentSoft : c[bg] } : styles.bare,
        full && styles.full,
        disabled && !bg && { opacity: 0.5 },
      ]}
    >
      {busy ? <ActivityIndicator color={c[color]} /> : icon && <Icon name={icon} size={small ? 18 : 20} color={color} />}
      <T kind={small ? 'label' : 'strong'} color={color} style={styles.label}>{label}</T>
    </Press>
  );
}

interface IconButtonProps {
  icon: IconName;
  label: string;
  onPress?: () => void;
  color?: keyof Colors;
  filled?: boolean;
  disabled?: boolean;
  selected?: boolean;
}

/** An icon alone. The label is required, because it is all a screen reader gets. */
export function IconButton({ icon, label, onPress, color = 'text', filled, disabled, selected }: IconButtonProps) {
  return (
    <Press onPress={onPress} disabled={disabled} accessibilityLabel={label} accessibilityState={{ disabled: !!disabled, selected }} style={styles.icon}>
      <View style={disabled && { opacity: 0.4 }}><Icon name={icon} color={color} filled={filled} /></View>
    </Press>
  );
}

const styles = StyleSheet.create({
  base: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space[2], borderRadius: radius.md },
  big: { minHeight: size.button, paddingHorizontal: space[5], paddingVertical: space[2] },
  small: { minHeight: size.buttonSm, paddingHorizontal: space[4], paddingVertical: space[1] },
  bare: { paddingHorizontal: space[3] },
  full: { alignSelf: 'stretch' },
  label: { flexShrink: 1, textAlign: 'center' },
  icon: { alignItems: 'center', justifyContent: 'center' },
});
