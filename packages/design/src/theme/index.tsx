import { createContext, use, useMemo, type ReactNode } from 'react';
import { useColorScheme, useWindowDimensions } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { translateEn, type Translate } from '../strings';
import { breakpoint, dark, light, type Colors } from './tokens.generated';

export * from './tokens.generated';
export { iconPaths, type IconName } from './icons.generated';

export type WidthClass = 'compact' | 'medium' | 'expanded';

export interface Theme {
  c: Colors;
  scheme: 'light' | 'dark';
  /** System text size, 1 is the default. */
  fontScale: number;
  /** True at the accessibility text sizes, where rows become blocks. */
  large: boolean;
  reduceMotion: boolean;
  width: number;
  widthClass: WidthClass;
  s: Translate;
}

/** iPhone's ordinary sizes end at 1.35 and its accessibility sizes start at 1.79. */
export const LARGE_TEXT = 1.5;

const Ctx = createContext<Theme | null>(null);

interface Props {
  children: ReactNode;
  /** Overrides the system setting (Settings, theme). */
  scheme?: 'light' | 'dark' | 'system';
  translate?: Translate;
}

export function ThemeProvider({ children, scheme = 'system', translate = translateEn }: Props) {
  const system = useColorScheme() === 'dark' ? 'dark' : 'light';
  const { width, fontScale } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const active = scheme === 'system' ? system : scheme;
  const value = useMemo<Theme>(
    () => ({
      c: active === 'dark' ? dark : light,
      scheme: active,
      fontScale,
      large: fontScale >= LARGE_TEXT,
      reduceMotion,
      width,
      widthClass: width >= breakpoint.expanded ? 'expanded' : width >= breakpoint.medium ? 'medium' : 'compact',
      s: translate,
    }),
    [active, fontScale, reduceMotion, width, translate],
  );
  return <Ctx value={value}>{children}</Ctx>;
}

export function useTheme(): Theme {
  const theme = use(Ctx);
  if (!theme) throw new Error('useTheme needs a ThemeProvider above it');
  return theme;
}
