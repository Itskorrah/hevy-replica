import { Header, size, useTheme } from '@log/design';
import type { ReactNode } from 'react';
import { ScrollView, View, type ScrollViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NoticeBar } from './NoticeBar';
import { useWorkoutElsewhere, WorkoutBar } from './WorkoutBar';

interface Props {
  title: string;
  /** Large title, for the top of a tab. */
  big?: boolean;
  onBack?: () => void;
  end?: ReactNode;
  /** Leave out for a screen that scrolls by itself: use `body`. */
  children?: ReactNode;
  /** Its own scrolling content, such as a long list. */
  body?: ReactNode;
  /** Kept above the bottom edge, outside the scrolling content. */
  footer?: ReactNode;
  /** False where the footer already leads back to the running workout. */
  bar?: boolean;
  contentStyle?: ScrollViewProps['contentContainerStyle'];
}

/** A header over scrolling content: the frame of nearly every screen. One column of readable width on a tablet. */
export function Screen({ title, big, onBack, end, children, body, footer, bar = true, contentStyle }: Props) {
  const { c } = useTheme();
  const running = useWorkoutElsewhere() && !!onBack && bar;
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <View style={{ flex: 1, width: '100%', maxWidth: size.readable, alignSelf: 'center' }}>
        <Header title={title} big={big} onBack={onBack} end={end} topInset={insets.top} />
        {body ?? <ScrollView
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
          contentContainerStyle={[{ gap: 16, paddingVertical: 12, paddingBottom: (onBack && !footer && !running ? insets.bottom : 0) + 32 }, contentStyle]}
        >
          {children}
        </ScrollView>}
        <View>
          <NoticeBar inset={onBack && !footer && !running ? insets.bottom : 0} />
          {footer}
        </View>
      </View>
      {running && <View style={{ backgroundColor: c.surfaceRaised, paddingBottom: insets.bottom }}><WorkoutBar /></View>}
    </View>
  );
}
