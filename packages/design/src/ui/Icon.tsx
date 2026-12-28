import { I18nManager } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { iconPaths, useTheme, type Colors, type IconName } from '../theme';

interface Props {
  name: IconName;
  size?: number;
  color?: keyof Colors;
  filled?: boolean;
  /** Keeps the size in large text, for icons inside a box of fixed size. */
  fixed?: boolean;
}

const directional: ReadonlySet<IconName> = new Set(['back', 'forward', 'skip', 'trendFlat', 'external']);

/** Decorative by design: the control around it carries the label. */
export function Icon({ name, size = 22, color = 'text', filled = false, fixed = false }: Props) {
  const { c, large } = useTheme();
  const px = large && !fixed ? Math.round(size * 1.4) : size;
  const mirror = I18nManager.isRTL && directional.has(name);
  return (
    <Svg
      width={px}
      height={px}
      viewBox="0 0 256 256"
      style={mirror ? { transform: [{ scaleX: -1 }] } : undefined}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Path d={filled ? iconPaths[name].fill : iconPaths[name].line} fill={c[color]} />
    </Svg>
  );
}
