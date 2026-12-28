import { memo, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Swipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { MARK_WIDTH, TABLE_MAX_SCALE, TICK_WIDTH, type Column, type FieldKey, type TableLayout } from '../logic/setTable';
import type { SetType } from '../logic/strip';
import { motion, radius, size, space, useTheme, type Colors } from '../theme';
import { Icon } from '../ui/Icon';
import { Press } from '../ui/Press';
import { T } from '../ui/T';
import { Button } from './Button';

export interface SetCell {
  key: FieldKey;
  /** As shown, already in the person's units and number format. Null when there is nothing yet. */
  text: string | null;
  /** For screen readers: "82.5 kilograms". */
  spoken?: string;
  invalid?: boolean;
}
export interface SetRowData {
  id: string;
  /** Position among the working sets. Warm-ups and drops show a letter instead. */
  number: number;
  type: SetType;
  /** `done` was lifted, `now` is next, `later` is still planned. `read` is history, `plan` is a routine. */
  state: 'done' | 'now' | 'later' | 'read' | 'plan';
  cells: SetCell[];
  /** "80 × 8". Leave out for a first time. */
  last?: string;
  lastSpoken?: string;
  /** Short name of the record this set broke, such as "Heaviest". */
  record?: string;
}
interface Props {
  set: SetRowData;
  columns: Column[];
  layout: TableLayout;
  /** The field the keypad is editing in this row. */
  focused?: FieldKey;
  /** What is being typed, shown instead of the stored value. */
  draft?: string;
  running?: boolean;
  onCell?: (id: string, key: FieldKey) => void;
  onMark?: (id: string) => void;
  onTick?: (id: string) => void;
  onDelete?: (id: string) => void;
  /** Starts and stops the stopwatch of a timed set. */
  onWatch?: (id: string) => void;
}

const LETTER: Record<SetType, string> = { normal: '', warmup: 'W', failure: 'F', drop: 'D' };
const TYPE_COLOR: Record<SetType, keyof Colors> = { normal: 'text', warmup: 'warning', failure: 'danger', drop: 'text' };

function Tick({ done, now, label, onPress, onType, onDelete }: { done: boolean; now: boolean; label: string; onPress?: () => void; onType?: () => void; onDelete?: () => void }) {
  const { c, s, reduceMotion } = useTheme();
  const pop = useSharedValue(1);
  useEffect(() => {
    if (!done || reduceMotion) return;
    pop.value = 0.7;
    pop.value = withTiming(1, { duration: motion.fast, easing: Easing.bezier(...motion.ease) });
  }, [done, pop, reduceMotion]);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));
  return (
    <Press
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: done }}
      accessibilityLabel={label}
      accessibilityActions={[
        ...(onType ? [{ name: 'type', label: s('set.changeType') }] : []),
        ...(onDelete ? [{ name: 'delete', label: s('set.delete') }] : []),
      ]}
      onAccessibilityAction={(e) => (e.nativeEvent.actionName === 'type' ? onType?.() : onDelete?.())}
      style={styles.tickHit}
    >
      <Animated.View
        style={[
          styles.tick,
          done ? { backgroundColor: c.ink } : { borderWidth: now ? 2.5 : 1.5, borderColor: now ? c.ink : c.borderInput },
          animated,
        ]}
      >
        {(done || now) && <Icon name="check" size={18} color={done ? 'onInk' : 'ink'} filled={done} />}
      </Animated.View>
    </Press>
  );
}

/**
 * One set. Values not lifted yet are light ("pencil"), logged ones are bold ("ink"), and the set to do next is large.
 * Weight, size and the tick carry the state, so it reads without colour.
 */
export const SetRow = memo(function SetRow({ set, columns, layout, focused, draft, running, onCell, onMark, onTick, onDelete, onWatch }: Props) {
  const { c, s } = useTheme();
  const done = set.state === 'done' || set.state === 'read';
  const now = set.state === 'now';
  const live = set.state === 'done' || now || set.state === 'later';
  const name = set.type === 'normal' ? s('set.number', { n: set.number }) : s(`set.${set.type}`);
  const cell = (key: FieldKey) => set.cells.find((x) => x.key === key);
  const spokenLast = set.last ? s('set.lastTime', { value: set.lastSpoken ?? set.last }) : s('set.noLast');
  const values = set.cells.filter((x) => x.text != null).map((x) => x.spoken ?? x.text).join(', ');
  const rowLabel = [name, values || s('set.empty'), set.record && s('set.record'), spokenLast].filter(Boolean).join('. ');

  const mark = (
    <Press onPress={onMark && (() => onMark(set.id))} disabled={!onMark} accessibilityLabel={`${name}. ${s('set.changeType')}`} style={styles.mark}>
      {set.type === 'normal' ? (
        <T kind="figureSm" color={now ? 'text' : 'textMuted'} maxFontSizeMultiplier={TABLE_MAX_SCALE}>{set.number}</T>
      ) : (
        <View style={[styles.letter, { borderColor: c[TYPE_COLOR[set.type]] }]}>
          <T kind="caption" color={TYPE_COLOR[set.type]} maxFontSizeMultiplier={1.2} style={styles.bold}>{LETTER[set.type]}</T>
        </View>
      )}
    </Press>
  );

  const value = (col: Column, width: number | undefined, big: boolean) => {
    const v = cell(col.key);
    const isFocused = focused === col.key;
    const text = isFocused && draft !== undefined ? draft : v?.text;
    const ink = done || (isFocused && draft !== undefined);
    const large = big && col.key !== 'rpe';
    const spoken = v?.text == null ? s('set.empty') : (v.spoken ?? v.text);
    const heading = 'text' in col.heading ? col.heading.text : s(col.heading.key, col.heading.vars);
    return (
      <Press
        key={col.key}
        onPress={onCell && (() => onCell(set.id, col.key))}
        disabled={!onCell}
        accessibilityLabel={`${name}, ${heading}`}
        accessibilityValue={{ text: v?.invalid ? s('set.invalid', { value: spoken }) : live && !done && v?.text != null ? s('set.carried', { value: spoken }) : spoken }}
        style={[styles.cell, width === undefined ? styles.cellGrow : { width }]}
      >
        <View
          style={[
            styles.field,
            (now || isFocused) && { backgroundColor: c.field },
            v?.invalid && { borderWidth: 2, borderColor: c.danger },
            isFocused && { borderWidth: 2, borderColor: c.focus },
          ]}
        >
          <T
            kind={large ? (ink ? 'figureNow' : 'figureNowPencil') : ink ? 'figure' : 'figurePencil'}
            color={v?.invalid ? 'danger' : ink ? 'ink' : 'pencil'}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.6}
            maxFontSizeMultiplier={layout.mode === 'blocks' ? 1.8 : layout.scale}
          >
            {text || '–'}
          </T>
        </View>
      </Press>
    );
  };

  const lastText = set.record ? (
    <View style={[styles.record, { backgroundColor: c.record }]}>
      <Icon name="record" size={13} color="onRecord" filled />
      <T kind="caption" color="onRecord" numberOfLines={1} maxFontSizeMultiplier={layout.mode === 'blocks' ? undefined : 1.2} style={[styles.bold, styles.shrink]}>{set.record}</T>
    </View>
  ) : (
    set.last && <T kind="figureSm" color="textMuted" numberOfLines={1} maxFontSizeMultiplier={layout.mode === 'blocks' ? undefined : TABLE_MAX_SCALE}>{set.last}</T>
  );

  const tick = live && (
    <Tick
      done={done}
      now={now}
      label={rowLabel}
      onPress={onTick && (() => onTick(set.id))}
      onType={onMark && (() => onMark(set.id))}
      onDelete={onDelete && (() => onDelete(set.id))}
    />
  );
  const watch = now && onWatch && cell('time') && (
    <Press onPress={() => onWatch(set.id)} accessibilityLabel={s(running ? 'set.stopWatch' : 'set.startWatch')} style={[styles.watch, { backgroundColor: running ? c.ink : c.accentSoft }]}>
      <Icon name={running ? 'pause' : 'play'} size={18} color={running ? 'onInk' : 'text'} filled />
    </Press>
  );

  const body =
    layout.mode === 'blocks' ? (
      <View style={[styles.block, { backgroundColor: c.surface, borderColor: now ? c.ink : c.border, borderWidth: now ? 2 : 1 }]}>
        <View style={styles.blockHead}>
          {mark}
          <View style={styles.grow}>
            <T kind="strong">{name}</T>
            {set.record ? lastText : <T kind="small" color="textMuted">{set.last ? s('set.lastTime', { value: set.last }) : s('set.noLast')}</T>}
          </View>
          {done && live && tick}
        </View>
        {columns.map((col) => (
          <View key={col.key} style={styles.blockField}>
            <T kind="body" color="textMuted" style={styles.grow}>{'text' in col.heading ? col.heading.text : s(col.heading.key, col.heading.vars)}</T>
            <View style={styles.blockValue}>{value(col, undefined, true)}</View>
          </View>
        ))}
        {now && onWatch && cell('time') && <Button label={s(running ? 'set.stopWatch' : 'set.startWatch')} icon={running ? 'pause' : 'play'} variant="neutral" onPress={() => onWatch(set.id)} full />}
        {now && <Button label={s('set.log')} icon="check" onPress={onTick && (() => onTick(set.id))} full />}
      </View>
    ) : (
      <View style={[styles.row, { minHeight: now ? size.rowNow : size.rowSet, backgroundColor: c.surface }]}>
        {mark}
        <View style={layout.mode === 'under' ? [styles.grow, now && styles.nowUnder] : styles.contents}>
          <View style={styles.values}>{columns.map((col, i) => value(col, layout.widths[i], now))}</View>
          {layout.mode === 'under' && lastText && <View style={styles.under} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">{lastText}</View>}
        </View>
        {layout.mode === 'under' && watch}
        {layout.mode === 'table' && (
          <View style={styles.last}>
            {watch}
            <View style={styles.shrink} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">{lastText}</View>
          </View>
        )}
        {tick}
      </View>
    );

  if (!onDelete || layout.mode === 'blocks') return body;
  return (
    <Swipeable
      friction={1.6}
      rightThreshold={56}
      overshootRight={false}
      renderRightActions={() => (
        // Hidden from screen readers: they delete through the tick's own action, not a button they cannot see.
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Press onPress={() => onDelete(set.id)} style={[styles.remove, { backgroundColor: c.danger }]}>
            <Icon name="trash" color="onDanger" />
          </Press>
        </View>
      )}
    >
      {body}
    </Swipeable>
  );
});

/** The headings above the rows. Hidden in block layout, where every field carries its own label. */
export function SetTableHead({ columns, layout, tick = true }: { columns: Column[]; layout: TableLayout; tick?: boolean }) {
  const { s } = useTheme();
  if (layout.mode === 'blocks') return null;
  return (
    <View style={styles.head} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <T kind="caption" color="textMuted" align="center" style={{ width: MARK_WIDTH }} maxFontSizeMultiplier={TABLE_MAX_SCALE}>{s('set.column')}</T>
      {columns.map((col, i) => (
        <T key={col.key} kind="caption" color="textMuted" align="center" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} maxFontSizeMultiplier={TABLE_MAX_SCALE} style={{ width: layout.widths[i] }}>
          {'text' in col.heading ? col.heading.text : s(col.heading.key, col.heading.vars)}
        </T>
      ))}
      {layout.mode === 'table' && <T kind="caption" color="textMuted" style={[styles.grow, styles.lastHead]} maxFontSizeMultiplier={TABLE_MAX_SCALE}>{s('set.last')}</T>}
      {tick && <View style={{ width: TICK_WIDTH }} />}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  head: { flexDirection: 'row', alignItems: 'center', minHeight: 24 },
  nowUnder: { paddingTop: space[2] },
  contents: { flexShrink: 0 },
  grow: { flex: 1 },
  shrink: { flexShrink: 1 },
  bold: { fontFamily: 'SofiaSans-Bold' },
  mark: { width: MARK_WIDTH, alignItems: 'center', justifyContent: 'center' },
  letter: { width: 24, height: 24, borderRadius: radius.sm, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  values: { flexDirection: 'row' },
  cell: { alignSelf: 'stretch', justifyContent: 'center', paddingHorizontal: 2 },
  cellGrow: { flex: 1 },
  field: { borderRadius: radius.sm, minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2 },
  last: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: space[1], paddingStart: space[2] },
  lastHead: { paddingStart: space[2] },
  watch: { borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  under: { flexDirection: 'row', paddingStart: space[2], paddingBottom: space[2] },
  record: { flexDirection: 'row', alignItems: 'center', gap: 3, borderRadius: radius.sm, paddingHorizontal: 6, paddingVertical: 2, flexShrink: 1, alignSelf: 'flex-start' },
  tickHit: { width: TICK_WIDTH, alignItems: 'center', justifyContent: 'center', alignSelf: 'stretch' },
  tick: { width: size.tick, height: size.tick, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  remove: { width: 72, flexGrow: 1, alignItems: 'center', justifyContent: 'center' },
  block: { borderRadius: radius.md, padding: space[3], gap: space[2], marginBottom: space[2] },
  blockHead: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  blockField: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  blockValue: { minWidth: 130, flexGrow: 1 },
});
