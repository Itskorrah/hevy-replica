import { digitsToSeconds, Keypad, pressKey, secondsToDigits, showTime, T, type Entry, type KeypadHint } from '@log/design';
import { useState } from 'react';
import { View } from 'react-native';
import { t } from '../../lib/i18n';
import { useFormat } from '../../lib/use';

interface Props {
  title: string;
  seconds: number;
  /** Hours and minutes for the length of a workout, minutes and seconds for a rest. */
  unit?: 'h:m' | 'm:s';
  hints?: { label: string; seconds: number }[];
  max: number;
  done: string;
  onDone: (seconds: number) => void;
  onClose: () => void;
}

/** A length of time typed on our own keypad, digits filling up from the right. */
export function TimePad({ title, seconds, unit = 'm:s', hints = [], max, done, onDone, onClose }: Props) {
  const f = useFormat();
  // On the h:m scale one "second" of the pad stands for a minute.
  const scale = unit === 'h:m' ? 60 : 1;
  const [entry, setEntry] = useState<Entry>({ text: secondsToDigits(Math.round(seconds / scale)), fresh: true });
  const value = digitsToSeconds(entry.text) * scale;
  const chips: KeypadHint[] = hints.map((h) => ({ label: h.label, onPress: () => onDone(h.seconds) }));
  return (
    <View>
      <View accessible accessibilityLabel={f.spokenTime(value)} accessibilityLiveRegion="polite">
        <T kind="figureHero" align="center" color={value > max ? 'danger' : entry.fresh ? 'pencil' : 'ink'} maxFontSizeMultiplier={1.3}>{showTime(entry.text)}</T>
        <T kind="small" align="center" color={value > max ? 'danger' : 'textMuted'}>{value > max ? t('time.most', { time: f.length(max) }) : t(unit === 'h:m' ? 'time.hoursMinutes' : 'time.minutesSeconds')}</T>
      </View>
      <Keypad field="time" title={title} step={unit === 'h:m' ? 5 : 15} hints={chips} onKey={(key) => setEntry((e) => pressKey('time', e, key))} onLog={() => { if (value <= max) onDone(value); }} logLabel={done} onClose={onClose} />
    </View>
  );
}
