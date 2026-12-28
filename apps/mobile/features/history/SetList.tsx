import type { ExerciseType, LoadEntry, LoggedSet, RecordKind } from '@log/core';
import { columnsFor, SetRow, SetTableHead, size, tableLayout, useTheme } from '@log/design';
import { useMemo } from 'react';
import { View } from 'react-native';
import { library } from '../../lib/data';
import { recordTag } from '../../lib/format';
import { useFormat } from '../../lib/use';

interface Props { exerciseId: string; type: ExerciseType; loadEntry: LoadEntry; sets: LoggedSet[]; /** By set. */ records: Map<string, RecordKind> }

/** The sets of one exercise in a finished workout, with a medal beside each record. */
export function SetList({ exerciseId, type, loadEntry, sets, records }: Props) {
  const { width, fontScale } = useTheme();
  const f = useFormat();
  const columns = useMemo(() => columnsFor(type, {
    weightUnit: f.weightUnit, distanceUnit: f.distanceUnitFor(type), loadEntry, rpe: sets.some((s) => s.rpe !== null), metric: library.get().byId.get(exerciseId)?.metric ?? undefined,
  }), [type, loadEntry, sets, exerciseId, f]);
  const layout = tableLayout(Math.min(width, size.readable), columns, fontScale, { tick: false });
  return (
    <View>
      <SetTableHead columns={columns} layout={layout} tick={false} />
      {sets.map((s, i) => {
        const kind = records.get(s.id);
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
