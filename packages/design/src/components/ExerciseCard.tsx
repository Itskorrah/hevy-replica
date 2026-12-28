import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import type { FigureSpec } from '../art/figure';
import type { LoadEntry } from '../logic/setTable';
import { radius, size, space, useTheme, type Colors } from '../theme';
import { Icon } from '../ui/Icon';
import { Press } from '../ui/Press';
import { T } from '../ui/T';
import { Button, IconButton } from './Button';
import { ExerciseFigure } from './ExerciseFigure';

export type Trend = 'up' | 'flat' | 'down';
export interface Superset {
  /** A, B, C by group. */
  letter: string;
  /** Position inside the group, from 1. */
  position: number;
  color: 1 | 2 | 3 | 4;
}
interface Props {
  name: string;
  figure?: FigureSpec;
  /** One dumbbell or both. Shown as a sign beside the name, because the number alone cannot say it. */
  load?: LoadEntry;
  loadLabel?: string;
  rest?: string | null;
  note?: string;
  pinnedNote?: string;
  superset?: Superset;
  trend?: Trend;
  warning?: string;
  /** Name and set count only, while exercises are being dragged. */
  collapsed?: boolean;
  summary?: string;
  children?: ReactNode;
  onName?: () => void;
  onMenu?: () => void;
  onRest?: () => void;
  onNote?: () => void;
  onAddSet?: () => void;
}

const trendIcon = { up: 'trendUp', flat: 'trendFlat', down: 'trendDown' } as const;

/** One exercise with its sets. Full width and flat: the figures get the room, not the frame. */
export function ExerciseCard({ name, figure, load, loadLabel, rest, note, pinnedNote, superset, trend, warning, collapsed, summary, children, onName, onMenu, onRest, onNote, onAddSet }: Props) {
  const { c, s, large } = useTheme();
  const rail = superset && c[`data${superset.color}` as keyof Colors];
  return (
    <View style={[styles.card, { backgroundColor: c.surface }]}>
      <View style={styles.head}>
        {collapsed && <Icon name="drag" color="textMuted" />}
        {figure && !large && <ExerciseFigure spec={figure} pose="end" size={48} />}
        <Press onPress={onName} disabled={!onName} accessibilityLabel={[name, superset && s('exercise.superset', { letter: superset.letter, n: superset.position }), loadLabel].filter(Boolean).join('. ')} style={styles.name}>
          <T kind="title" numberOfLines={large ? 4 : 2}>{name}</T>
          {(superset || trend || summary || loadLabel) && (
            <View style={styles.line}>
              {superset && <T kind="label" color="textMuted">{`${superset.letter}${superset.position}`}</T>}
              {trend && <Icon name={trendIcon[trend]} size={15} color={trend === 'up' ? 'success' : 'textMuted'} />}
              {trend && <T kind="small" color="textMuted">{s(`exercise.trend.${trend}`)}</T>}
              {loadLabel && load && <Dumbbells both={load === 'per_side'} />}
              {loadLabel && <T kind="small" color="textMuted" style={styles.shrink}>{loadLabel}</T>}
              {summary && <T kind="small" color="textMuted">{summary}</T>}
            </View>
          )}
        </Press>
        {onMenu && !collapsed && <IconButton icon="more" label={s('exercise.menu', { name })} onPress={onMenu} />}
      </View>
      {!collapsed && (
        <>
          {warning && (
            <View style={[styles.warning, { backgroundColor: c.warningSoft }]}>
              <Icon name="warning" size={18} color="warning" />
              <T kind="small" style={styles.shrink}>{warning}</T>
            </View>
          )}
          {pinnedNote && <Note icon="pin" text={pinnedNote} onPress={onNote} />}
          {note && <Note icon="note" text={note} onPress={onNote} />}
          <View style={styles.sets}>{children}</View>
          {(onAddSet || onRest || onNote) && (
            <View style={styles.foot}>
              {onAddSet && <Button label={s('set.add')} icon="plus" variant="text" small onPress={onAddSet} />}
              <View style={styles.push} />
              {onNote && !note && <IconButton icon="note" label={s('exercise.addNote')} onPress={onNote} color="textMuted" />}
              {onRest && (
                <Press onPress={onRest} accessibilityLabel={rest ? s('exercise.rest', { time: rest }) : s('exercise.restOff')} style={styles.rest}>
                  <Icon name="timer" size={18} color="textMuted" />
                  <T kind="label" color="textMuted">{rest ?? s('exercise.restOff')}</T>
                </Press>
              )}
            </View>
          )}
        </>
      )}
      {rail && <View pointerEvents="none" style={[styles.rail, { backgroundColor: rail }]} />}
    </View>
  );
}

function Note({ icon, text, onPress }: { icon: 'pin' | 'note'; text: string; onPress?: () => void }) {
  return (
    <Press onPress={onPress} disabled={!onPress} accessibilityLabel={text} style={styles.note}>
      <Icon name={icon} size={17} color="textMuted" filled={icon === 'pin'} />
      <T kind="small" style={styles.shrink}>{text}</T>
    </Press>
  );
}

/** One bell or two. Two filled bells mean the number counts for each hand. */
function Dumbbells({ both }: { both: boolean }) {
  const { c } = useTheme();
  const bell = (key: number, on: boolean) => (
    <View key={key} style={styles.bell}>
      {[0, 1, 2].map((i) => <View key={i} style={{ width: i === 1 ? 5 : 3, height: i === 1 ? 2 : 8, borderRadius: 1, backgroundColor: on ? c.textMuted : c.border }} />)}
    </View>
  );
  return <View style={styles.bells}>{both ? [bell(0, true), bell(1, true)] : bell(0, true)}</View>;
}

const styles = StyleSheet.create({
  card: { paddingTop: space[3], paddingBottom: space[2] },
  rail: { position: 'absolute', start: 0, top: 0, bottom: 0, width: 5 },
  head: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingStart: size.gutter, paddingEnd: space[2] },
  name: { flex: 1, justifyContent: 'center' },
  line: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  bells: { gap: 2 },
  bell: { flexDirection: 'row', alignItems: 'center' },
  shrink: { flexShrink: 1 },
  warning: { flexDirection: 'row', gap: space[2], marginHorizontal: size.gutter, marginTop: space[2], padding: space[3], borderRadius: radius.sm },
  note: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: space[2], marginHorizontal: size.gutter },
  sets: { paddingStart: space[1], paddingEnd: space[1], paddingTop: space[1] },
  foot: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', paddingStart: space[1], paddingEnd: space[2] },
  push: { flexGrow: 1 },
  rest: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: space[2] },
});
