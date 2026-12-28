import {
  BodyDiagram, columnsFor, ExerciseCard, Keypad, MiniBar, pressKey, RestBar, sampleFigures, SetRow, SetTableHead, showTime, Strip, T, tableLayout, useTheme, WorkoutFigures,
  type Entry, type ExerciseType, type FieldKey, type KeypadField, type LoadEntry, type Rpe, type SetRowData,
} from '@log/design';
import { useState } from 'react';
import { View } from 'react-native';
import { benchSets, finished, halfway } from './sample';
import { Section } from './Section';

function Table({ type, sets, rpe, load, width, tick = true, focused, draft }: { type: ExerciseType; sets: SetRowData[]; rpe?: boolean; load?: LoadEntry; width?: number; tick?: boolean; focused?: { id: string; field: FieldKey }; draft?: string }) {
  const t = useTheme();
  const columns = columnsFor(type, { weightUnit: 'kg', distanceUnit: type === 'weight_distance' ? 'm' : 'km', rpe, loadEntry: load });
  const w = width ?? Math.min(t.width, 640);
  const watch = tick && columns.some((col) => col.key === 'time');
  const layout = tableLayout(w, columns, t.fontScale, { tick, watch });
  return (
    <View style={{ width: w }}>
      <SetTableHead columns={columns} layout={layout} tick={tick} watch={watch} />
      {sets.map((s) => <SetRow key={s.id} set={s} columns={columns} layout={layout} onCell={tick ? () => {} : undefined} onMark={() => {}} onTick={() => {}} onDelete={() => {}} onWatch={() => {}} running={s.id === '9'} focused={focused?.id === s.id ? focused.field : undefined} draft={focused?.id === s.id ? draft : undefined} />)}
    </View>
  );
}
const row = (id: string, state: SetRowData['state'], cells: [FieldKey, string | null][], more: Partial<SetRowData> = {}): SetRowData =>
  ({ id, number: Number(id.replace(/\D/g, '')) || 1, type: 'normal', state, cells: cells.map(([key, text]) => ({ key, text })), ...more });

export function SetRows() {
  const wr = (id: string, state: SetRowData['state'], w: string | null, r: string | null, more: Partial<SetRowData> = {}) => row(id, state, [['weight', w], ['reps', r]], more);
  return (
    <>
      <Section title="States: logged, record, still to do" flush><Table type="weight_reps" sets={benchSets} /></Section>
      <Section title="With RPE" flush>
        <Table type="weight_reps" rpe sets={[row('1', 'done', [['weight', '102.5'], ['reps', '5'], ['rpe', '8.5']], { last: '100 × 5' }), row('2', 'open', [['weight', '102.5'], ['reps', '5'], ['rpe', null]], { last: '100 × 5' })]} />
      </Section>
      <Section title="With RPE on a 320 point phone: last time moves below" flush>
        <Table type="weight_reps" rpe width={320} sets={[row('1', 'done', [['weight', '102.5'], ['reps', '5'], ['rpe', '8.5']], { last: '100 × 5' }), row('2', 'open', [['weight', '102.5'], ['reps', '5'], ['rpe', null]], { last: '100 × 5' })]} />
      </Section>
      <Section title="Editing, wrong value, nothing yet" flush>
        <Table type="weight_reps" focused={{ id: '1', field: 'weight' }} draft="87.5" sets={[wr('1', 'open', '82.5', '8', { last: '80 × 8' }), row('2', 'open', [['weight', '2000'], ['reps', '8']], { cells: [{ key: 'weight', text: '2000', invalid: true }, { key: 'reps', text: '8' }], last: '80 × 8' }), wr('3', 'open', null, null)]} />
      </Section>
      <Section title="Set types: warm-up, failure, drop" flush>
        <Table type="weight_reps" sets={[wr('1', 'done', '40', '10', { type: 'warmup', last: '40 × 10' }), wr('2', 'done', '80', '0', { type: 'failure', last: '80 × 3' }), wr('3', 'open', '60', '10', { type: 'drop', last: '60 × 9' })]} />
      </Section>
      <Section title="Two dumbbells: per hand" flush><Table type="weight_reps" load="per_side" sets={[wr('1', 'open', '22.5', '10', { last: '20 × 12' }), wr('2', 'open', '22.5', '10', { last: '20 × 11' })]} /></Section>
      <Section title="Reps only" flush><Table type="reps_only" sets={[row('1', 'open', [['reps', '15']], { last: '14' })]} /></Section>
      <Section title="Body weight plus and minus" flush>
        <Table type="bodyweight_plus" sets={[wr('1', 'open', '10', '8', { last: '7.5 × 8' })]} />
        <Table type="bodyweight_minus" sets={[wr('1', 'open', '20', '8', { last: '25 × 8' })]} />
      </Section>
      <Section title="Time, with stopwatch" flush><Table type="duration" sets={[row('1', 'open', [['time', '1:00']], { last: '0:55' }), row('2', 'open', [['time', '1:00']], { last: '0:50' })]} /></Section>
      <Section title="Weight and time" flush><Table type="weight_duration" sets={[row('9', 'open', [['weight', '24'], ['time', '0:45']], { last: '24 × 0:40', number: 1 })]} /></Section>
      <Section title="Distance and time" flush><Table type="distance_duration" sets={[row('1', 'open', [['distance', '5.25'], ['time', '26:40']], { last: '5 in 26:10' })]} /></Section>
      <Section title="Weight and short distance" flush><Table type="weight_distance" sets={[row('1', 'open', [['weight', '60'], ['distance', '40']], { last: '55 × 40' })]} /></Section>
      <Section title="Steps" flush><Table type="custom_metric" sets={[row('1', 'open', [['count', '1200'], ['time', '12:00']], { last: '1,100' })]} /></Section>
      <Section title="History, read only" flush><Table type="weight_reps" tick={false} sets={benchSets.map((s) => ({ ...s, state: 'read' as const, last: undefined }))} /></Section>
      <Section title="Exercise card, collapsed for reordering" flush>
        <ExerciseCard name="Barbell bench press" figure={sampleFigures.benchPress} collapsed summary="4 sets" />
        <ExerciseCard name="Dumbbell curl" figure={sampleFigures.curl} collapsed summary="3 sets" superset={{ letter: 'A', position: 1, color: 2 }} />
      </Section>
      <Section title="Exercise card, warning, trend, pinned note" flush>
        <ExerciseCard name="Bent-over barbell row" figure={sampleFigures.bentRow} trend="up" rest="2:00" onRest={() => {}} onNote={() => {}} onMenu={() => {}} warning="Lower back is on your injury list" pinnedNote="Straps from 80 kg" onAddSet={() => {}} />
      </Section>
    </>
  );
}

function Pad({ field, start, title, step, next = true }: { field: KeypadField; start: string; title: string; step: number; next?: boolean }) {
  const [entry, setEntry] = useState<Entry>({ text: start, fresh: true });
  return (
    <View style={{ gap: 8 }}>
      <T kind={entry.fresh ? 'figureNowPencil' : 'figureNow'} align="center">{field === 'time' ? showTime(entry.text) : entry.text || '–'}</T>
      <Keypad field={field} title={title} step={step} onKey={(k) => setEntry((e) => pressKey(field, e, k))} onLog={() => {}} onClose={() => {}} onNext={next ? () => {} : undefined}
        hints={[{ label: field === 'time' ? 'Last 0:55' : 'Last 80 × 8', onPress: () => {} }]} onPlates={field === 'weight' ? () => {} : undefined} />
    </View>
  );
}
export function Keypads() {
  const [rpe, setRpe] = useState<Rpe | null>(8.5);
  return (
    <>
      <Section title="Weight" flush plain><Pad field="weight" start="82.5" title="kg" step={2.5} /></Section>
      <Section title="RPE" flush plain><Keypad field="rpe" title="RPE" step={1} rpe={rpe} onRpe={setRpe} onKey={() => {}} onLog={() => {}} onClose={() => {}} rest="1:12" /></Section>
      <Section title="Time" flush plain><Pad field="time" start="100" title="Time" step={5} next={false} /></Section>
      <Section title="Reps" flush plain><Pad field="reps" start="8" title="Reps" step={1} next={false} /></Section>
    </>
  );
}

export function Bars() {
  const [t] = useState(() => Date.now());
  const [end, setEnd] = useState(t + 107_000);
  return (
    <>
      <Section title="Top of the workout" flush>
        <WorkoutFigures
          figures={[{ key: 'time', label: 'Time', value: '23:14' }, { key: 'volume', label: 'Volume', value: '2,140 kg' }, { key: 'sets', label: 'Sets', value: '6' }]}
          end={<><BodyDiagram side="front" height={48} loads={{ chest: 3, triceps: 2 }} label="Chest and triceps" /><BodyDiagram side="back" height={48} loads={{ triceps: 2 }} label="Triceps" /></>}
        />
        <WorkoutFigures figures={[{ key: 'time', label: 'Paused', value: '23:14', muted: true }, { key: 'volume', label: 'Volume', value: '0 kg' }, { key: 'sets', label: 'Sets', value: '0' }]} />
      </Section>
      <Section title="Resting" flush><RestBar startedAt={end - 150_000} endsAt={end} onTime={() => {}} onAdjust={(s) => setEnd(end + s * 1000)} onSkip={() => setEnd(Date.now())} /></Section>
      <Section title="Minimised, above the tab bar" flush>
        <MiniBar title="Push day" startedAt={t - 1_394_000} groups={halfway} onOpen={() => {}} />
        <MiniBar title="Push day" startedAt={t - 1_394_000} rest={{ startedAt: end - 150_000, endsAt: end }} groups={halfway} onOpen={() => {}} />
      </Section>
      <Section title="Strip: under way, finished, 150 sets">
        <Strip groups={halfway} />
        <Strip groups={finished} live={false} height={44} />
        <Strip groups={Array.from({ length: 15 }, (_, i) => Array.from({ length: 10 }, (_, j) => ({ done: i * 10 + j < 62, load: 0.5 + (j % 5) / 10 })))} height={24} />
      </Section>
    </>
  );
}
