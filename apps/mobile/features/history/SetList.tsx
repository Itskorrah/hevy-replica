import type { ExerciseType, LoadEntry, LoggedSet, RecordKind, RepRange } from '@log/core';
import { columnsFor, SetRow, SetTableHead, size, tableLayout, useTheme } from '@log/design';
import { useMemo } from 'react';
import { View } from 'react-native';
import { library } from '../../lib/data';
import { recordTag } from '../../lib/format';
import { useFormat } from '../../lib/use';

/** The sets of a routine have no effort, but may ask for a range of reps. */
type Shown = Omit<LoggedSet, 'rpe'> & { rpe?: number | null; range?: RepRange | null };
interface Props { exerciseId: string; type: ExerciseType; loadEntry: LoadEntry; sets: Shown[]; /** By set. */ records?: Map<string, RecordKind> }

/** The sets of one exercise in a finished workout, with a medal beside each record, or in a routine. */
export function SetList({ exerciseId, type, loadEntry, sets, records }: Props) {
  const { width, fontScale } = useTheme();
  const f = useFormat();
  const columns = useMemo(() => columnsFor(type, {
    weightUnit: f.weightUnit, distanceUnit: f.distanceUnitFor(type), loadEntry, rpe: sets.some((s) => s.rpe != null), ranges: sets.some((s) => s.range), metric: library.get().byId.get(exerciseId)?.metric ?? undefined,
  }), [type, loadEntry, sets, exerciseId, f]);
  const layout = tableLayout(Math.min(width, size.readable), columns, fontScale, { tick: false });
  return (
    <View>
      <SetTableHead columns={columns} layout={layout} tick={false} />
      {sets.map((shown, i) => {
        const s = { ...shown, rpe: shown.rpe ?? null };
        const kind = records?.get(s.id);
        return (
          <SetRow
            key={s.id} columns={columns} layout={layout}
            set={{
              id: s.id, type: s.type, state: 'read', number: sets.slice(0, i + 1).filter((x) => x.type === 'normal').length, record: kind && recordTag(kind),
              cells: columns.map(({ key }) => ({ key, text: f.cell(s, key, type), spoken: f.spoken(s, key, type) })),
            }}
          />
        );
      })}
    </View>
  );
}
