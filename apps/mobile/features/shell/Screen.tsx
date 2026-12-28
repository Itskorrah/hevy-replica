import { Header, useTheme } from '@log/design';
import type { ReactNode } from 'react';
import { ScrollView, View, type ScrollViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface Props {
  title: string;
  /** Large title, for the top of a tab. */
  big?: boolean;
  onBack?: () => void;
  end?: ReactNode;
  children: ReactNode;
  /** Kept above the bottom edge, outside the scrolling content. */
  footer?: ReactNode;
  contentStyle?: ScrollViewProps['contentContainerStyle'];
}

/** A header over scrolling content: the frame of nearly every screen. */
export function Screen({ title, big, onBack, end, children, footer, contentStyle }: Props) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Header title={title} big={big} onBack={onBack} end={end} topInset={insets.top} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[{ gap: 16, paddingVertical: 12, paddingBottom: (onBack && !footer ? insets.bottom : 0) + 32 }, contentStyle]}
      >
        {children}
      </ScrollView>
      {footer}
    </View>
  );
}
