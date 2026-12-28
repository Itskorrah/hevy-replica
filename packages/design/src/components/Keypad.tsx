import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { RPE_VALUES, type Key, type KeypadField, type Rpe } from '../logic/keypad';
import type { StringKey } from '../strings';
import { radius, size, space, useTheme } from '../theme';
import { Icon } from '../ui/Icon';
import { Press } from '../ui/Press';
import { T } from '../ui/T';
import { Chip } from './Chip';

export interface KeypadHint { label: string; onPress: () => void }
interface Props {
  field: KeypadField | 'rpe';
  /** "Weight, kg per hand". */
  title: string;
  /** Size of the step keys, in the shown unit. */
  step: number;
  /** "." or "," as the person's region writes it. */
  decimal?: '.' | ',';
  /** Quick fills: last time, the set above, the routine's target. */
  hints?: KeypadHint[];
  rpe?: Rpe | null;
  onKey: (key: Key) => void;
  onRpe?: (value: Rpe | null) => void;
  onPlates?: () => void;
  /** Moves to the next field. Left out on the last field. */
  onNext?: () => void;
  /** Logs the set and closes. In the routine editor this is a plain Done. */
  onLog: () => void;
  logLabel?: string;
  onClose: () => void;
  /** Time left while resting, so the rest bar can hide behind the keypad. */
  rest?: string;
}

/**
 * Our own number pad. It never covers the row being edited, never waits for the system keyboard,
 * and has one key that finishes the set.
 */
export function Keypad({ field, title, step, decimal = '.', hints = [], rpe, onKey, onRpe, onPlates, onNext, onLog, logLabel, onClose, rest }: Props) {
  const { c, s } = useTheme();
  const key = (label: ReactNode, a11y: string, onPress: () => void, tone: 'digit' | 'side' | 'log' = 'digit') => (
    <Press
      key={a11y}
      onPress={onPress}
      accessibilityLabel={a11y}
      style={[styles.key, { backgroundColor: tone === 'log' ? c.accent : tone === 'side' ? c.accentSoft : c.surfaceRaised }]}
      pressedStyle={{ backgroundColor: tone === 'log' ? c.textMuted : c.border }}
    >
      {typeof label === 'string' ? (
        <T kind={tone === 'digit' ? 'figureKey' : 'strong'} color={tone === 'log' ? 'onAccent' : 'text'} maxFontSizeMultiplier={1.3} numberOfLines={1} adjustsFontSizeToFit>{label}</T>
      ) : label}
    </Press>
  );
  const digit = (n: number) => key(String(n), String(n), () => onKey({ type: 'digit', digit: n }));
  const amount = String(step).replace('.', decimal);
  const log = logLabel ?? s('key.log');

  return (
    <View style={[styles.pad, { backgroundColor: c.bg, borderTopColor: c.border }]}>
      <View style={styles.top}>
        <T kind="label" color="textMuted" style={styles.title} numberOfLines={1} maxFontSizeMultiplier={1.3}>{title}</T>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="always" contentContainerStyle={styles.hints} style={styles.hintScroll}>
          {rest && <View style={[styles.rest, { backgroundColor: c.rest }]}><T kind="figureSm" color="onRest" maxFontSizeMultiplier={1.3}>{rest}</T></View>}
          {hints.map((h) => <Chip key={h.label} maxScale={1.3} label={h.label} onPress={h.onPress} />)}
          {onPlates && <Chip maxScale={1.3} label={s('key.plates')} icon="plates" onPress={onPlates} />}
        </ScrollView>
        <Press onPress={onClose} accessibilityLabel={s('key.close')} style={styles.close}><Icon name="down" /></Press>
      </View>
      {field === 'rpe' ? (
        <View style={styles.rpe}>
          {RPE_VALUES.map((v) => {
            const on = rpe === v;
            const words = s(`rpe.${v}` as StringKey);
            return (
              <Press key={v} onPress={() => onRpe?.(v)} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${v}. ${words}`} style={[styles.rpeKey, { backgroundColor: on ? c.accent : c.surfaceRaised }]}>
                <T kind="figure" color={on ? 'onAccent' : 'text'} maxFontSizeMultiplier={1.3}>{String(v).replace('.', decimal)}</T>
                <T kind="caption" color={on ? 'onAccent' : 'textMuted'} align="center" numberOfLines={2} maxFontSizeMultiplier={1.2}>{words}</T>
              </Press>
            );
          })}
          <View style={styles.rpeEnd}>
            <View style={styles.cell}>{key(s('key.clear'), s('key.clear'), () => onRpe?.(null), 'side')}</View>
            <View style={styles.cell}>{key(log, log, onLog, 'log')}</View>
          </View>
        </View>
      ) : (
        <View style={styles.grid}>
          <View style={styles.digits}>
            <View style={styles.line}>{[1, 2, 3].map(digit)}</View>
            <View style={styles.line}>{[4, 5, 6].map(digit)}</View>
            <View style={styles.line}>{[7, 8, 9].map(digit)}</View>
            <View style={styles.line}>
              {field === 'weight' || field === 'distance'
                ? key(decimal, s('key.decimal'), () => onKey({ type: 'decimal' }))
                : <View style={[styles.key, styles.blank]} />}
              {digit(0)}
              {key(<Icon name="backspace" />, s('key.delete'), () => onKey({ type: 'backspace' }))}
            </View>
          </View>
          <View style={styles.side}>
            {key(`+${amount}`, s('key.plus', { step: amount }), () => onKey({ type: 'step', by: step }), 'side')}
            {key(`−${amount}`, s('key.minus', { step: amount }), () => onKey({ type: 'step', by: -step }), 'side')}
            {onNext && key(s('key.next'), s('key.next'), onNext, 'side')}
            {key(log, log, onLog, 'log')}
          </View>
        </View>
      )}
    </View>
  );
}

const GAP = 6;
const styles = StyleSheet.create({
  pad: { borderTopWidth: StyleSheet.hairlineWidth, paddingHorizontal: space[2], paddingBottom: space[2] },
  top: { flexDirection: 'row', alignItems: 'center', minHeight: 52, gap: space[2] },
  title: { paddingStart: space[2], flexShrink: 1 },
  hintScroll: { flex: 1 },
  hints: { alignItems: 'center', gap: space[2], flexGrow: 1, justifyContent: 'flex-end' },
  close: { alignItems: 'center', justifyContent: 'center' },
  rest: { borderRadius: radius.sm, paddingHorizontal: space[2], paddingVertical: space[1] },
  grid: { flexDirection: 'row', gap: GAP },
  // Digits keep their usual order in right-to-left languages. Only the side keys change sides.
  digits: { direction: 'ltr', flex: 3, gap: GAP },
  line: { flexDirection: 'row', gap: GAP },
  side: { flex: 1, gap: GAP },
  // Same share of the row as a key, without a face.
  blank: { opacity: 0 },
  cell: { flex: 1, flexDirection: 'row' },
  key: { flexGrow: 1, flexBasis: 0, minWidth: 0, minHeight: size.key, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  rpe: { direction: 'ltr', flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  rpeKey: { width: '23.6%', flexGrow: 1, minHeight: 78, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  rpeEnd: { flexDirection: 'row', gap: GAP, width: '100%' },
});
