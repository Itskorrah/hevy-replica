import {
  BodyDiagram, Button, columnsFor, digitsToSeconds, ExerciseCard, IconButton, Keypad, pressKey, sampleFigures, secondsToDigits, RestBar, SetRow, SetTableHead,
  showTime, size, stepFor, T, tableLayout, useNow, useTheme, clock, secondsSince, secondsLeft, WorkoutFigures,
  type Entry, type ExerciseType, type FieldKey, type FigureSpec, type Key, type LoadEntry, type Rpe, type SetRowData, type SetType, type Superset,
} from '@log/design';
import { useCallback, useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** Shows the logging components at work. State lives in memory: the real session, storage and rules arrive in Stage 4. */
interface DemoSet { id: string; type: SetType; done: boolean; v: Partial<Record<FieldKey, string>>; last?: string; record?: string }
interface DemoExercise { id: string; name: string; type: ExerciseType; figure: FigureSpec; rest: number; load?: LoadEntry; loadLabel?: string; superset?: Superset; note?: string; sets: DemoSet[] }

const set = (id: string, v: DemoSet['v'], last?: string, more: Partial<DemoSet> = {}): DemoSet => ({ id, type: 'normal', done: false, v, last, ...more });
const start: DemoExercise[] = [
  { id: 'bench', name: 'Barbell bench press', type: 'weight_reps', figure: sampleFigures.benchPress, rest: 150, note: 'Pause on the chest', sets: [
    set('b0', { weight: '40', reps: '10' }, '40 × 10', { type: 'warmup', done: true }),
    set('b1', { weight: '82.5', reps: '8' }, '80 × 8', { done: true, record: 'Heaviest' }),
    set('b2', { weight: '82.5', reps: '8' }, '80 × 8'),
    set('b3', { weight: '82.5', reps: '8' }, '80 × 7'),
  ] },
  { id: 'curl', name: 'Dumbbell curl', type: 'weight_reps', figure: sampleFigures.curl, rest: 60, load: 'per_side', loadLabel: 'One number, two dumbbells', superset: { letter: 'A', position: 1, color: 2 }, sets: [
    set('c0', { weight: '14', reps: '12' }, '14 × 12'), set('c1', { weight: '14', reps: '12' }, '14 × 11'),
  ] },
  { id: 'pull', name: 'Pull-up', type: 'bodyweight_plus', figure: sampleFigures.pullUp, rest: 120, superset: { letter: 'A', position: 2, color: 2 }, sets: [
    set('p0', { weight: '5', reps: '8' }, '5 × 7'), set('p1', { weight: '5', reps: '8' }, '5 × 6'),
  ] },
];

const restFor = (seconds: number) => { const now = Date.now(); return { startedAt: now, endsAt: now + seconds * 1000 }; };

export function LoggerStory({ onBack }: { onBack: () => void }) {
  const { c, width, fontScale, large } = useTheme();
  const insets = useSafeAreaInsets();
  const [exercises, setExercises] = useState(start);
  const [edit, setEdit] = useState<{ ex: string; set: string; field: FieldKey; entry: Entry } | null>(null);
  const [rest, setRest] = useState<{ startedAt: number; endsAt: number } | null>(null);
  const [startedAt] = useState(() => Date.now() - 1_394_000);
  const [rpe, setRpe] = useState<Record<string, string>>({});
  const now = useNow(true, 1000);

  const flat = useMemo(() => exercises.flatMap((e) => e.sets.map((s) => ({ e, s }))), [exercises]);
  const done = flat.filter((x) => x.s.done && x.s.type !== 'warmup');
  const volume = done.reduce((sum, x) => sum + Number(x.s.v.weight ?? 0) * Number(x.s.v.reps ?? 0) * (x.e.load === 'per_side' ? 2 : 1), 0);
  const column = Math.min(width, size.readable);
  const patch = useCallback((id: string, f: (s: DemoSet) => DemoSet) => setExercises((all) => all.map((e) => ({ ...e, sets: e.sets.map((s) => (s.id === id ? f(s) : s)) }))), []);
  const commit = useCallback(() => {
    if (edit && !edit.entry.fresh && edit.field !== 'rpe') patch(edit.set, (s) => ({ ...s, v: { ...s.v, [edit.field]: edit.entry.text } }));
  }, [edit, patch]);
  const tick = (id: string) => {
    const hit = flat.find((x) => x.s.id === id);
    if (!hit) return;
    commit();
    patch(id, (s) => ({ ...s, done: !s.done }));
    if (!hit.s.done) setRest(restFor(hit.e.rest));
    setEdit(null);
  };
  const open = (ex: DemoExercise, s: DemoSet, field: FieldKey) => {
    commit();
    const v = field === 'rpe' ? (rpe[s.id] ?? '') : (s.v[field] ?? '');
    setEdit({ ex: ex.id, set: s.id, field, entry: { text: field === 'time' ? secondsToDigits(digitsToSeconds(v)) : v, fresh: true } });
  };
  const key = (k: Key) => edit && edit.field !== 'rpe' && setEdit({ ...edit, entry: { ...pressKey(edit.field, edit.entry, k) } });
  const stepped = (k: Key) => {
    if (!edit || edit.field === 'rpe') return;
    const entry = pressKey(edit.field, edit.entry, k);
    patch(edit.set, (s) => ({ ...s, v: { ...s.v, [edit.field]: entry.text } }));
    setEdit({ ...edit, entry });
  };

  const editing = edit && flat.find((x) => x.s.id === edit.set);

  const figures = (
    <WorkoutFigures
      figures={[
        { key: 'time', label: 'Time', value: clock(secondsSince(startedAt, now)) },
        { key: 'volume', label: 'Volume', value: `${volume.toLocaleString('en')} kg` },
        { key: 'sets', label: 'Sets', value: String(done.length) },
      ]}
      end={<><BodyDiagram side="front" height={48} loads={{ chest: 3, triceps: 2 }} label="Chest and triceps" /><BodyDiagram side="back" height={48} loads={{ triceps: 2 }} label="Triceps" /></>}
    />
  );

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <View style={{ paddingTop: insets.top, backgroundColor: c.surface }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 52, paddingHorizontal: 4 }}>
          <IconButton icon="down" label="Minimise workout" onPress={onBack} />
          <View style={{ flex: 1 }}><T kind="title" numberOfLines={1} maxFontSizeMultiplier={1.6}>Push day</T></View>
          <IconButton icon="clock" label="Clock" />
          <View style={{ paddingHorizontal: 12 }}><Button label="Finish" small onPress={onBack} /></View>
        </View>
        {!large && figures}
      </View>
      <ScrollView contentContainerStyle={{ gap: 10, paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
        {large && figures}
        {exercises.map((e) => {
          const columns = columnsFor(e.type, { weightUnit: 'kg', distanceUnit: 'km', loadEntry: e.load, rpe: e.id === 'pull' });
          const layout = tableLayout(column, columns, fontScale);
          let n = 0;
          return (
            <ExerciseCard key={e.id} name={e.name} figure={e.figure} load={e.load} loadLabel={e.loadLabel} superset={e.superset} note={e.note} rest={clock(e.rest)} onMenu={() => {}} onRest={() => {}} onNote={() => {}} onName={() => {}}
              onAddSet={() => setExercises((all) => all.map((x) => (x.id === e.id ? { ...x, sets: [...x.sets, set(`${e.id}${x.sets.length}n`, { ...x.sets[x.sets.length - 1]?.v })] } : x)))}>
              <SetTableHead columns={columns} layout={layout} />
              {e.sets.map((s) => {
                if (s.type === 'normal') n += 1;
                const data: SetRowData = {
                  id: s.id, number: n, type: s.type, state: s.done ? 'done' : 'open', last: s.last, record: s.done ? s.record : undefined,
                  cells: columns.map((col) => ({ key: col.key, text: col.key === 'rpe' ? (rpe[s.id] ?? null) : (s.v[col.key] ?? null) })),
                };
                const mine = edit?.set === s.id;
                return (
                  <SetRow key={s.id} set={data} columns={columns} layout={layout} focused={mine ? edit.field : undefined}
                    draft={mine && !edit.entry.fresh ? (edit.field === 'time' ? showTime(edit.entry.text) : edit.entry.text) : undefined}
                    onCell={(_, f) => open(e, s, f)} onTick={tick} onMark={() => {}}
                    onDelete={(id) => setExercises((all) => all.map((x) => ({ ...x, sets: x.sets.filter((q) => q.id !== id) })))} />
                );
              })}
            </ExerciseCard>
          );
        })}
        <View style={{ paddingHorizontal: 16, gap: 8 }}>
          <Button label="Add exercise" icon="plus" full />
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            <View style={{ flexGrow: 1 }}><Button label="Settings" variant="neutral" full /></View>
            <View style={{ flexGrow: 1 }}><Button label="Discard workout" variant="danger" full /></View>
          </View>
        </View>
      </ScrollView>
      {edit && editing ? (
        <View style={{ paddingBottom: insets.bottom, backgroundColor: c.bg }}>
          <Keypad
            field={edit.field} title={edit.field === 'weight' ? (editing.e.load === 'per_side' ? 'kg per hand' : 'kg') : edit.field === 'reps' ? 'Reps' : 'RPE'}
            step={stepFor(edit.field === 'rpe' ? 'reps' : edit.field, 'kg')}
            hints={edit.field !== 'rpe' && editing.s.last ? [{ label: `Last ${editing.s.last}`, onPress: () => { const [weight, reps] = (editing.s.last ?? '').split(' × '); patch(editing.s.id, (s) => ({ ...s, v: { ...s.v, weight, reps } })); setEdit({ ...edit, entry: { text: (edit.field === 'weight' ? weight : reps) ?? '', fresh: true } }); } }] : []}
            onPlates={edit.field === 'weight' && editing.e.id === 'bench' ? () => {} : undefined}
            rest={rest && rest.endsAt > now ? clock(secondsLeft(rest.endsAt, now)) : undefined}
            rpe={rpe[edit.set] ? (Number(rpe[edit.set]) as Rpe) : null}
            onRpe={(v) => setRpe((r) => ({ ...r, [edit.set]: v === null ? '' : String(v) }))}
            onKey={(k) => (k.type === 'step' ? stepped(k) : key(k))}
            onNext={edit.field === 'weight' ? () => open(editing.e, { ...editing.s, v: { ...editing.s.v, weight: edit.entry.text } }, 'reps') : edit.field === 'reps' && editing.e.id === 'pull' ? () => open(editing.e, editing.s, 'rpe') : undefined}
            onLog={() => (editing.s.done ? (commit(), setEdit(null)) : tick(editing.s.id))} logLabel={editing.s.done ? 'Done' : undefined}
            onClose={() => { commit(); setEdit(null); }}
          />
        </View>
      ) : rest && rest.endsAt > now && (
        <RestBar {...rest} bottomInset={insets.bottom} onTime={() => {}} onSkip={() => setRest(null)} onAdjust={(sec) => setRest({ ...rest, endsAt: rest.endsAt + sec * 1000 })} />
      )}
    </View>
  );
}
