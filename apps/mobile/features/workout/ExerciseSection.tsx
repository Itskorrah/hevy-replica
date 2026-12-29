import { matchPrevious, watchS, type LoggedSet, type RecordKind, type SessionExercise, type SessionSet } from '@log/core';
import { clock, columnsFor, ExerciseCard, SetRow, SetTableHead, showTime, size, tableLayout, useNow, useTheme, type Column, type FieldKey, type SetRowData, type Superset, type TableLayout } from '@log/design';
import { memo, useMemo, type ComponentRef } from 'react';
import { View } from 'react-native';
import { settings } from '../../lib/boot';
import { figureOf, library, pinned } from '../../lib/data';
import { invalidFields, type Edit } from '../../lib/editor';
import { recordTag } from '../../lib/format';
import { t } from '../../lib/i18n';
import { useResource } from '../../lib/live';
import { useFormat } from '../../lib/use';
import { lastSets } from './add';
import { liveRecords, useDesk } from './desk';

export type ViewHandle = ComponentRef<typeof View>;

/** What rows and cards can ask for. One object for the life of the screen, so nothing redraws because of it. */
export interface Actions {
  place(setId: string, view: ViewHandle | null): void;
  cell(setId: string, field: FieldKey): void;
  tick(setId: string): void;
  mark(setId: string): void;
  remove(setId: string): void;
  watch(setId: string): void;
  addSet(exerciseId: string): void;
  menu(exerciseId: string): void;
  note(exerciseId: string): void;
  pinnedNote(exerciseId: string): void;
  rest(exerciseId: string): void;
  open(exerciseId: string): void;
  sort(): void;
}

interface RowProps {
  set: SessionSet;
  type: SessionExercise['type'];
  number: number;
  last: LoggedSet | null;
  record?: RecordKind;
  columns: Column[];
  layout: TableLayout;
  focused?: FieldKey;
  draft?: string;
  /** When the stopwatch of this set was started. */
  watchedSince?: number;
  /** Shows the button for it. */
  timed: boolean;
  /** An earlier workout has no ticks: everything in it was done. */
  past: boolean;
  actions: Actions;
}

const Row = memo(function Row({ set, type, number, last, record, columns, layout, focused, draft, watchedSince, timed, past, actions }: RowProps) {
  const f = useFormat();
  const data = useMemo((): SetRowData => {
    const wrong: FieldKey[] = invalidFields(set);
    return {
      id: set.id, number, type: set.type, state: past ? 'read' : set.done ? 'done' : 'open',
      cells: columns.map(({ key }) => ({ key, text: f.cell(set, key, type), spoken: f.spoken(set, key, type), invalid: wrong.includes(key) })),
      last: last && !past ? f.set(last, type) : undefined,
      lastSpoken: last ? f.spokenSet(last, type) : undefined,
      record: record && recordTag(record),
    };
  }, [set, type, number, last, record, columns, past, f]);
  const row = { set: data, columns, layout, onCell: actions.cell, onTick: past ? undefined : actions.tick, onMark: actions.mark, onDelete: actions.remove, onWatch: timed ? actions.watch : undefined };
  return (
    <View ref={(view) => actions.place(set.id, view)} collapsable={false}>
      {watchedSince === undefined ? <SetRow {...row} focused={focused} draft={draft} /> : <Watched {...row} since={watchedSince} />}
    </View>
  );
});

/** Apart, so that only a running stopwatch redraws every second. */
function Watched({ since, ...row }: Omit<Parameters<typeof SetRow>[0], 'running' | 'focused' | 'draft'> & { since: number }) {
  const now = useNow(true);
  return <SetRow {...row} running focused="time" draft={clock(watchS({ startedAt: since }, now))} />;
}

interface Props {
  exercise: SessionExercise;
  sessionId: string;
  startedAt: number;
  routineId: string | null;
  bodyWeightKg: number | null;
  superset?: Superset;
  /** Only when this exercise is being typed into. */
  edit: Edit | null;
  /** Only when a stopwatch runs in this exercise. */
  watch: { setId: string; startedAt: number } | null;
  actions: Actions;
}

export const ExerciseSection = memo(function ExerciseSection({ exercise: e, sessionId, startedAt, routineId, bodyWeightKg, superset, edit, watch, actions }: Props) {
  const { width, fontScale } = useTheme();
  const f = useFormat();
  const past = useDesk().kind === 'past';
  const { showRpe, inlineStopwatch, previousValuesMode, countWarmups } = useResource(settings);
  const pinnedNote = useResource(pinned).get(e.exerciseId);
  const metric = library.get().byId.get(e.exerciseId)?.metric ?? undefined;
  const columns = useMemo(
    () => columnsFor(e.type, { weightUnit: f.weightUnit, distanceUnit: f.distanceUnitFor(e.type), loadEntry: e.loadEntry, rpe: showRpe, metric }),
    [e.type, e.loadEntry, f, showRpe, metric],
  );
  const timed = !past && inlineStopwatch && columns.some((c) => c.key === 'time');
  const layout = useMemo(() => tableLayout(Math.min(width, size.readable), columns, fontScale, { tick: !past, watch: timed }), [width, columns, fontScale, past, timed]);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- lastSets reads the mode from the settings
  const last = useMemo(() => matchPrevious(e.sets, lastSets(e.exerciseId, { id: sessionId, startedAt, routineId })), [e.sets, e.exerciseId, sessionId, startedAt, routineId, previousValuesMode]);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- liveRecords reads the warm-up rule from the settings
  const records = useMemo(() => liveRecords(e, { id: sessionId, startedAt }, bodyWeightKg), [e, sessionId, startedAt, bodyWeightKg, countWarmups]);
  // Warm-ups and drops carry a letter, so only the others count up.
  const numbers = e.sets.map((_, i) => e.sets.slice(0, i + 1).filter((s) => s.type === 'normal').length);

  return (
    <ExerciseCard
      name={e.name}
      figure={figureOf(e.exerciseId)}
      load={e.equipment === 'dumbbell' ? e.loadEntry : undefined}
      loadLabel={e.equipment === 'dumbbell' && e.loadEntry === 'per_side' ? t('workout.perSide') : undefined}
      superset={superset}
      note={e.note}
      pinnedNote={pinnedNote}
      rest={e.restSeconds ? f.clock(e.restSeconds) : null}
      onName={() => actions.open(e.exerciseId)}
      onHold={actions.sort}
      onMenu={() => actions.menu(e.id)}
      onNote={() => actions.note(e.id)}
      onPinnedNote={() => actions.pinnedNote(e.id)}
      onRest={past ? undefined : () => actions.rest(e.id)}
      onAddSet={() => actions.addSet(e.id)}
    >
      <SetTableHead columns={columns} layout={layout} tick={!past} watch={timed} />
      {e.sets.map((set, i) => {
        const mine = edit?.setId === set.id ? edit : null;
        return (
          <Row
            key={set.id} set={set} type={e.type} number={numbers[i] ?? 0} last={last[i] ?? null} record={records.get(set.id)} columns={columns} layout={layout} actions={actions}
            focused={mine?.field} timed={timed} past={past} watchedSince={watch?.setId === set.id ? watch.startedAt : undefined}
            draft={mine?.touched && mine.field !== 'rpe' ? (mine.field === 'time' ? showTime(mine.entry.text) : mine.entry.text.replace('.', f.decimal)) : undefined}
          />
        );
      })}
    </ExerciseCard>
  );
});
