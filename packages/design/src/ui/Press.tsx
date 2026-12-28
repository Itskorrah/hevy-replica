import { useState } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import { size, useTheme } from '../theme';

interface Props extends Omit<PressableProps, 'style'> {
  style?: StyleProp<ViewStyle>;
  /** Drawn on top of style while a finger is down. */
  pressedStyle?: StyleProp<ViewStyle>;
}

/** The only touchable. At least 44 points in both directions, with a visible keyboard focus ring. */
export function Press({ style, pressedStyle, disabled, onFocus, onBlur, ...rest }: Props) {
  const { c } = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled, ...rest.accessibilityState }}
      disabled={disabled}
      onFocus={(e) => { setFocused(true); onFocus?.(e); }}
      onBlur={(e) => { setFocused(false); onBlur?.(e); }}
      {...rest}
      style={({ pressed }) => [
        { minWidth: size.touch, minHeight: size.touch },
        style,
        pressed && (pressedStyle ?? { opacity: 0.6 }),
        focused && { outlineWidth: 2, outlineColor: c.focus, outlineOffset: 2, outlineStyle: 'solid' },
      ]}
    />
  );
}
