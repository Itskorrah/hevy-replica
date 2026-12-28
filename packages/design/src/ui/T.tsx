import { Text, type TextProps } from 'react-native';
import { type as roles, useTheme, type Colors, type TypeRole } from '../theme';

interface Props extends Omit<TextProps, 'role'> {
  kind?: TypeRole;
  color?: keyof Colors;
  align?: 'auto' | 'center' | 'left' | 'right';
}

/** Every piece of text. Figures always get equal-width digits, so numbers never jitter. */
export function T({ kind = 'body', color = 'text', align, style, ...rest }: Props) {
  const { c } = useTheme();
  const figure = kind.startsWith('figure');
  return (
    <Text
      {...rest}
      style={[roles[kind], figure && { fontVariant: ['tabular-nums'] }, { color: c[color], textAlign: align }, style]}
    />
  );
}
