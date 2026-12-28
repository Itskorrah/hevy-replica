import { size, T, useTheme } from '@log/design';
import type { ReactNode } from 'react';
import { View } from 'react-native';

/** flush: no side padding, for components that run edge to edge. */
export function Section({ title, children, flush, plain }: { title: string; children: ReactNode; flush?: boolean; plain?: boolean }) {
  const { c } = useTheme();
  return (
    <View style={{ gap: 8 }}>
      <T kind="label" color="textMuted" style={{ paddingHorizontal: size.gutter }}>{title}</T>
      <View style={{ backgroundColor: plain ? undefined : c.surface, paddingHorizontal: flush ? 0 : size.gutter, paddingVertical: flush ? 0 : 16, gap: 12 }}>{children}</View>
    </View>
  );
}
