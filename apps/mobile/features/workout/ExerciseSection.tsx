import { matchPrevious, type LoggedSet, type RecordKind, type SessionExercise, type SessionSet } from '@log/core';
import { columnsFor, ExerciseCard, SetRow, SetTableHead, showTime, size, tableLayout, useTheme, type Column, type FieldKey, type SetRowData, type Superset, type TableLayout } from '@log/design';
import { memo, useMemo, type ComponentRef } from 'react';
import { View } from 'react-native';
import { settings } from '../../lib/boot';
import { figureOf, library } from '../../lib/data';
import { invalidFields, type Edit } from '../../lib/editor';
import { recordTag } from '../../lib/format';
import { t } from '../../lib/i18n';
import { useResource } from '../../lib/live';
import { useFormat } from '../../lib/use';
import { lastSets } from './add';
import { liveRecords } from './editor';

export type ViewHandle = ComponentRef<typeof View>;

/** What rows and cards can ask for. One object for the life of the screen, so nothing redraws because of it. */
export interface Actions {
  place(setId: string, view: ViewHandle | null): void;
  cell(setId: string, field: FieldKey): void;
  tick(setId: string): void;
  mark(setId: string): void;
  remove(setId: string): void;
  addSet(exerciseId: string): void;
  menu(exerciseId: string): void;
  note(exerciseId: string): void;
  rest(exerciseId: string): void;
  open(exerciseId: string): void;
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
  actions: Actions;
}

const Row = memo(function Row({ set, type, number, last, record, columns, layout, focused, draft, actions }: RowProps) {
  const f = useFormat();
  const data = useMemo((): SetRowData => {
    const wrong: FieldKey[] = invalidFields(set);
    return {
      id: set.id, number, type: set.type, state: set.done ? 'done' : 'open',
      cells: columns.map(({ key }) => ({ key, text: f.cell(set, key, type), spoken: f.spoken(set, key, type), invalid: wrong.includes(key) })),
      last: last ? f.set(last, type) : undefined,
      lastSpoken: last ? f.spokenSet(last, type) : undefined,
      record: record && recordTag(record),
    };
  }, [set, type, number, last, record, columns, f]);
  return (
    <View ref={(view) => actions.place(set.id, view)} collapsable={false}>
      <SetRow set={data} columns={columns} layout={layout} focused={focused} draft={draft} onCell={actions.cell} onTick={actions.tick} onMark={actions.mark} onDelete={actions.remove} />
    </View>
  );
});

interface Props {
  exercise: SessionExercise;
  sessionId: string;
  startedAt: number;
  routineId: string | null;
  bodyWeightKg: number | null;
  superset?: Superset;
  /** Only when this exercise is being typed into. */
  edit: Edit | null;
  actions: Actions;
}

export const ExerciseSection = memo(function ExerciseSection({ exercise: e, sessionId, startedAt, routineId, bodyWeightKg, superset, edit, actions }: Props) {
  const { width, fontScale } = useTheme();
  const f = useFormat();
  const { showRpe } = useResource(settings);
  const metric = library.get().byId.get(e.exerciseId)?.metric ?? undefined;
  const columns = useMemo(
    () => columnsFor(e.type, { weightUnit: f.weightUnit, distanceUnit: f.distanceUnitFor(e.type), loadEntry: e.loadEntry, rpe: showRpe, metric }),
    [e.type, e.loadEntry, f, showRpe, metric],
  );
  const layout = useMemo(() => tableLayout(Math.min(width, size.readable), columns, fontScale), [width, columns, fontScale]);
  const last = useMemo(() => matchPrevious(e.sets, lastSets(e.exerciseId, routineId)), [e.sets, e.exerciseId, routineId]);
  const records = useMemo(() => liveRecords(e, { id: sessionId, startedAt }, bodyWeightKg), [e, sessionId, startedAt, bodyWeightKg]);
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
      rest={e.restSeconds ? f.clock(e.restSeconds) : null}
      onName={() => actions.open(e.exerciseId)}
      onMenu={() => actions.menu(e.id)}
      onNote={() => actions.note(e.id)}
      onRest={() => actions.rest(e.id)}
      onAddSet={() => actions.addSet(e.id)}
    >
      <SetTableHead columns={columns} layout={layout} />
      {e.sets.map((set, i) => {
        const mine = edit?.setId === set.id ? edit : null;
        return (
          <Row
            key={set.id} set={set} type={e.type} number={numbers[i] ?? 0} last={last[i] ?? null} record={records.get(set.id)} columns={columns} layout={layout} actions={actions}
            focused={mine?.field}
            draft={mine?.touched && mine.field !== 'rpe' ? (mine.field === 'time' ? showTime(mine.entry.text) : mine.entry.text.replace('.', f.decimal)) : undefined}
          />
        );
      })}
    </ExerciseCard>
  );
});
