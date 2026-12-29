import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useTheme } from '../theme';
import { T } from '../ui/T';

const LINE = 17;

/**
 * The alphabet beside a long list: slide along it to jump. Not for screen readers, which have the search field and
 * headings for this, and gone where the letters would not fit.
 */
export function LetterIndex({ letters, onLetter }: { letters: string[]; onLetter: (letter: string) => void }) {
  const { c } = useTheme();
  const [room, setRoom] = useState(0);
  const count = letters.length;
  const last = useSharedValue(-1);
  const pick = (at: number) => { const letter = letters[at]; if (letter) onLetter(letter); };
  const touch = (e: { y: number }) => {
    'worklet';
    const at = Math.max(0, Math.min(count - 1, Math.floor(e.y / LINE)));
    if (at === last.get()) return;
    last.set(at);
    scheduleOnRN(pick, at);
  };
  const slide = Gesture.Pan().minDistance(0).onBegin(touch).onUpdate(touch).onFinalize(() => { last.set(-1); });
  return (
    <View pointerEvents="box-none" style={styles.frame} onLayout={(e) => setRoom(e.nativeEvent.layout.height)} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {count > 1 && room >= count * LINE && (
        <GestureDetector gesture={slide}>
          <View style={[styles.letters, { backgroundColor: c.bg }]}>
            {letters.map((l) => <T key={l} kind="caption" color="textMuted" align="center" allowFontScaling={false} style={styles.letter}>{l}</T>)}
          </View>
        </GestureDetector>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { position: 'absolute', end: 0, top: 0, bottom: 0, justifyContent: 'center' },
  letters: { width: 26, borderRadius: 13 },
  letter: { height: LINE, lineHeight: LINE },
});
