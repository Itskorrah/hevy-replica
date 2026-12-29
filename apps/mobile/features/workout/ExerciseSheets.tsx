import { isLogged, toKg, usualRounding, WARMUP_STEPS, warmupSets, weight, type Session, type SessionExercise } from '@log/core';
import { Button, ListRow, Sheet, size, space, T, TextField } from '@log/design';
import { randomUUID } from 'expo-crypto';
import { useRouter } from 'expo-router';
import { useMemo, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { BODY_WEIGHT_KG, saveBodyWeight } from '../../db/body';
import { rackOf } from '../../db/equipment';
import { saveExercisePref } from '../../db/exercises';
import { savePinnedNote } from '../../db/notes';
import { changeSettings, getStore, settings } from '../../lib/boot';
import { library, pinned } from '../../lib/data';
import { t } from '../../lib/i18n';
import { useResource } from '../../lib/live';
import { notify } from '../../lib/notice';
import { useFormat } from '../../lib/use';
import { TimePad } from '../shared/TimePad';
import { supersetsOf, usualRest } from './add';
import { useDesk } from './desk';
import { WeightPad } from './PlateSheet';
import type { Ask } from './Sheets';

export const Body = ({ children }: { children: ReactNode }) => <View style={{ paddingHorizontal: size.gutter, gap: space[3] }}>{children}</View>;
interface OfExercise { e: SessionExercise; onClose: () => void }

/** Takes an exercise out and offers to put it back where it was. */
export function useRemove() {
  const { live } = useDesk();
  return (e: SessionExercise) => {
    const to = live.get().session?.exercises.indexOf(e) ?? 0;
    if (live.send({ type: 'remove_exercise', id: e.id })) notify(t('workout.removed', { name: e.name }), () => void live.send({ type: 'restore_exercise', to, exercise: e }));
  };
}

/** S18. Only what fits this exercise is listed. */
export function Menu({ session, e, onAsk, onSort }: { session: Session; e: SessionExercise; onAsk: (ask: Ask | null) => void; onSort: () => void }) {
  const { kind, live } = useDesk();
  const router = useRouter();
  const remove = useRemove();
  const { showRpe } = useResource(settings);
  const note = useResource(pinned).get(e.exerciseId);
  const past = kind === 'past';
  const plan = kind === 'routine';
  const ranged = e.sets.some((s) => s.range);
  const ask = (next: Extract<Ask, { exerciseId: string }>['kind']) => () => onAsk({ kind: next, exerciseId: e.id });
  const group = supersetsOf(session.exercises).get(e.id);
  const loaded = e.type === 'weight_reps' && e.equipment !== 'resistance_band';
  const counted = ['weight_reps', 'reps_only', 'bodyweight_plus', 'bodyweight_minus'].includes(e.type);
  const perSide = e.loadEntry === 'per_side';
  const setLoad = () => {
    const loadEntry = perSide ? 'total' : 'per_side';
    live.send({ type: 'edit_exercise', id: e.id, values: { loadEntry } });
    saveExercisePref(getStore(), e.exerciseId, { loadEntry });
  };
  return (
    <Sheet open title={e.name} onClose={() => onAsk(null)}>
      {session.exercises.length > 1 && <ListRow title={t('workout.menu.sort')} icon="drag" acts onPress={() => { onAsk(null); onSort(); }} />}
      <ListRow title={t('workout.menu.replace')} icon="swap" onPress={() => { onAsk(null); router.push({ pathname: '/exercises/pick', params: { replace: e.id, desk: kind } }); }} />
      {session.exercises.length > 1 && <ListRow title={t('workout.menu.superset')} icon="superset" value={group && `${group.letter}${group.position}`} onPress={ask('superset')} />}
      {loaded && !past && <ListRow title={t('workout.menu.warmup')} icon="trendUp" onPress={ask('warmup')} />}
      {!past && <ListRow title={t('workout.menu.rest')} icon="timer" onPress={ask('rest')} />}
      <ListRow title={t('workout.menu.note')} icon="note" onPress={ask('note')} />
      <ListRow title={t('workout.menu.pinned')} detail={note} icon="pin" onPress={ask('pinned')} />
      {e.equipment === 'dumbbell' && <ListRow kind="toggle" title={t('workout.menu.perSide')} detail={t('workout.menu.perSide.detail')} icon="train" on={perSide} onChange={setLoad} />}
      {plan && counted && <ListRow kind="toggle" title={t('routine.range')} detail={t('routine.range.detail')} icon="trendUp" on={ranged} onChange={(range) => void live.send({ type: 'reps_as', exerciseId: e.id, range })} />}
      {!plan && counted && <ListRow kind="toggle" title={t('workout.menu.rpe')} detail={t('workout.menu.rpe.detail')} icon="pulse" on={showRpe} onChange={(on) => changeSettings({ showRpe: on })} />}
      {e.bodyweightFactor > 0 && kind === 'live' && <ListRow title={t('workout.menu.bodyWeight')} icon="body" onPress={ask('bodyWeight')} />}
      <ListRow title={t('workout.menu.remove')} icon="trash" danger onPress={() => (e.sets.some((s) => isLogged(s, e.type)) ? onAsk({ kind: 'remove', exerciseId: e.id }) : (onAsk(null), remove(e)))} />
    </Sheet>
  );
}

export function SupersetSheet({ session, e, onClose }: { session: Session } & OfExercise) {
  const { live } = useDesk();
  const mine = supersetsOf(session.exercises).has(e.id) ? session.exercises.filter((x) => x.supersetGroup === e.supersetGroup).map((x) => x.id) : [e.id];
  const [ids, setIds] = useState(mine);
  const others = session.exercises.filter((x) => x !== e);
  const done = (next: string[]) => { live.send({ type: 'superset', ids: next }); onClose(); };
  return (
    <Sheet
      open title={t('superset.title', { name: e.name })} onClose={onClose}
      footer={<View style={{ gap: space[2] }}>
        <Button label={t('common.done')} full disabled={ids.length < 2 && mine.length < 2} onPress={() => done(ids)} />
        {mine.length > 1 && <Button label={t('superset.leave')} variant="text" full onPress={() => {
          const rest = mine.filter((id) => id !== e.id);
          live.send({ type: 'superset', ids: [e.id] });
          // The others stay together. Two at least, or there is nothing left to alternate.
          if (rest.length > 1) live.send({ type: 'superset', ids: rest });
          onClose();
        }} />}
      </View>}
    >
      {others.map((x) => (
        <ListRow key={x.id} kind="check" checked={ids.includes(x.id)} title={x.name} detail={x.supersetGroup !== null && !mine.includes(x.id) && supersetsOf(session.exercises).has(x.id) ? t('superset.moves') : undefined} onPress={() => setIds((all) => (all.includes(x.id) ? all.filter((id) => id !== x.id) : [...all, x.id]))} />
      ))}
    </Sheet>
  );
}

export function WarmupSheet({ e, onClose }: OfExercise) {
  const f = useFormat();
  const router = useRouter();
  const { live } = useDesk();
  const { warmupSteps, rounding } = useResource(settings);
  const first = e.sets.find((s) => s.type !== 'warmup' && s.weight && s.weight.kg > 0)?.weight ?? null;
  const [working, setWorking] = useState(first);
  const sets = useMemo(() => {
    const barKind = library.get().byId.get(e.exerciseId)?.barKind ?? 'standard';
    const bar = rackOf(getStore(), f.weightUnit).bars.find((b) => b.kind === barKind);
    const usual = usualRounding(f.weightUnit);
    return working ? warmupSets(working, warmupSteps.length ? warmupSteps : WARMUP_STEPS, {
      // A step typed in pounds means nothing in kilograms.
      equipment: e.equipment, rounding: rounding.unit === f.weightUnit ? { ...usual, ...rounding } : usual, floorKg: e.equipment === 'barbell' ? bar?.weight.kg ?? 0 : 0,
    }) : [];
  }, [working, warmupSteps, rounding, e, f.weightUnit]);
  if (!working) return (
    <Sheet open title={t('warmup.weight')} onClose={onClose}>
      <WeightPad unit={f.weightUnit} max={1000} onClose={onClose} onDone={(n) => setWorking(weight(n, f.weightUnit))} />
    </Sheet>
  );
  return (
    <Sheet
      open title={t('warmup.title')} onClose={onClose}
      footer={<Button label={t('warmup.add', { count: sets.length })} full disabled={!sets.length} onPress={() => { live.send({ type: 'warm_up', exerciseId: e.id, sets: sets.map((s) => ({ ...s, id: randomUUID() })) }); onClose(); }} />}
    >
      <Body><T color="textMuted">{t(sets.length ? 'warmup.detail' : 'warmup.none', { weight: `${f.cell({ weight: working, reps: null, durationS: null, distance: null, customMetric: null, rpe: null }, 'weight', e.type) ?? ''} ${f.weightUnit}` })}</T></Body>
      {sets.map((s, i) => <ListRow key={i} title={f.set({ ...s, durationS: null, distance: null, customMetric: null, rpe: null }, e.type)} value={`${Math.round(((s.weight?.kg ?? 0) / working.kg) * 100)}%`} />)}
      <ListRow title={t('warmup.other')} icon="edit" acts onPress={() => setWorking(null)} />
      <ListRow title={t('warmup.change')} icon="settings" onPress={() => { onClose(); router.push('/settings/warmup'); }} />
    </Sheet>
  );
}

export function Note({ e, onClose }: OfExercise) {
  const { live } = useDesk();
  const [note, setNote] = useState(e.note);
  const done = () => {
    if (note.trim() !== e.note) live.send({ type: 'edit_exercise', id: e.id, values: { note: note.trim() } });
    onClose();
  };
  return (
    <Sheet open title={e.name} onClose={done} footer={<Button label={t('common.done')} full onPress={done} />}>
      <Body><TextField label={t('workout.note')} value={note} onChange={setNote} multiline autoFocus maxLength={2000} hint={t('workout.note.hint')} /></Body>
    </Sheet>
  );
}

/** Also opened from the exercise's own page, outside a workout. */
export function PinnedNoteSheet({ exerciseId, name, onClose }: { exerciseId: string; name: string; onClose: () => void }) {
  const [note, setNote] = useState(pinned.get().get(exerciseId) ?? '');
  const done = () => {
    savePinnedNote(getStore(), exerciseId, note);
    pinned.refresh();
    onClose();
  };
  return (
    <Sheet open title={name} onClose={done} footer={<Button label={t('common.done')} full onPress={done} />}>
      <Body><TextField label={t('workout.pinned')} value={note} onChange={setNote} multiline autoFocus maxLength={2000} hint={t('workout.pinned.hint')} /></Body>
    </Sheet>
  );
}

const RESTS = [0, 30, 45, 60, 75, 90, 120, 150, 180, 240, 300];
/** No rest between two sets is longer than an hour. The server has the same limit. */
export const MAX_REST_S = 3600;

export function RestTime({ e, onClose }: OfExercise) {
  const f = useFormat();
  const { live, kind } = useDesk();
  const choose = (seconds: number) => {
    live.send({ type: 'edit_exercise', id: e.id, values: { restSeconds: seconds } });
    // The next workout starts with the same rest. In a routine it is only the rest of that routine.
    if (kind !== 'routine') saveExercisePref(getStore(), e.exerciseId, { restSeconds: seconds });
    onClose();
  };
  return <RestPicker title={t('workout.restFor', { name: e.name })} value={e.restSeconds ?? (kind === 'routine' ? usualRest(e.exerciseId) : 0)} onChoose={choose} onClose={onClose} hint={kind === 'routine' ? undefined : t('workout.restFor.detail', { time: f.clock(settings.get().defaultRestSeconds) })} />;
}

export function RestPicker({ title, value, hint, onChoose, onClose }: { title: string; value: number; hint?: string; onChoose: (seconds: number) => void; onClose: () => void }) {
  const f = useFormat();
  const [typing, setTyping] = useState(false);
  if (typing) return <Sheet open title={title} onClose={onClose}><TimePad title={t('workout.menu.rest')} seconds={value} max={MAX_REST_S} done={t('common.done')} onDone={onChoose} onClose={() => setTyping(false)} /></Sheet>;
  const own = !RESTS.includes(value);
  return (
    <Sheet open title={title} onClose={onClose}>
      {hint && <Body><T kind="small" color="textMuted">{hint}</T></Body>}
      {RESTS.map((s) => <ListRow key={s} kind="check" single checked={value === s} title={s ? f.clock(s) : t('workout.restOff')} onPress={() => onChoose(s)} />)}
      <ListRow title={t('time.other')} value={own ? f.clock(value) : undefined} onPress={() => setTyping(true)} />
    </Sheet>
  );
}

export function BodyWeight({ date, onClose }: { date: string; onClose: () => void }) {
  const f = useFormat();
  const kg = BODY_WEIGHT_KG;
  return (
    <Sheet open title={t('workout.menu.bodyWeight')} onClose={onClose}>
      <Body><T color="textMuted">{t('bodyWeight.detail')}</T></Body>
      <WeightPad unit={f.weightUnit} max={kg.max} onClose={onClose} onDone={(n) => {
        if (toKg(n, f.weightUnit) < kg.min) return;
        saveBodyWeight(getStore(), date, weight(n, f.weightUnit));
        onClose();
      }} />
    </Sheet>
  );
}
