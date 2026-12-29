import { canLog, elapsedMs, isLogged, lastSetAt, routineChanges, type Session, type SetType } from '@log/core';
import { Button, ListRow, Sheet, T } from '@log/design';
import type { ReactNode } from 'react';
import { alertsExplained, askAlerts } from '../../lib/alerts';
import { routines, today } from '../../lib/data';
import { Muscles } from '../history/Muscles';
import { WorkoutSettingsSheet } from '../settings/WorkoutSettings';
import { findSet } from '../../lib/editor';
import { t, type TextKey } from '../../lib/i18n';
import { useFormat } from '../../lib/use';
import { ClockSheet } from './ClockSheet';
import { useDesk } from './desk';
import { Body, BodyWeight, Menu, Note, PinnedNoteSheet, RestTime, SupersetSheet, useRemove, WarmupSheet } from './ExerciseSheets';
import { PlateSheet } from './PlateSheet';

export type Ask =
  | { kind: 'menu' | 'note' | 'pinned' | 'rest' | 'remove' | 'superset' | 'warmup' | 'bodyWeight'; exerciseId: string }
  | { kind: 'mark' | 'plates'; setId: string }
  | { kind: 'finish' | 'nothing' | 'discard' | 'limit' | 'clock' | 'alerts' | 'forgotten' | 'body' | 'settings' | 'routine' };

interface Props {
  session: Session;
  ask: Ask | null;
  onAsk: (ask: Ask | null) => void;
  /** `endedAt` for a workout that was forgotten. */
  onFinish: (endedAt?: number) => void;
  /** The answer to whether the routine takes over what was changed. */
  onRoutine?: (update: boolean) => void;
  onDiscard: () => void;
  onRemoveSet: (setId: string) => void;
  onSort: () => void;
  /** The body weight of today changed. */
  onWeighed: () => void;
}

const TYPES: SetType[] = ['normal', 'warmup', 'failure', 'drop'];

/** Every question of the logger on one sheet, so one can follow another without the sheet closing in between. */
export function Sheets({ session, ask, onAsk, onFinish, onRoutine, onDiscard, onRemoveSet, onSort, onWeighed }: Props) {
  const { live, kind } = useDesk();
  const remove = useRemove();
  const close = () => onAsk(null);
  const e = ask && 'exerciseId' in ask ? session.exercises.find((x) => x.id === ask.exerciseId) : undefined;
  if (!ask || ('exerciseId' in ask && !e)) return null;
  if (e) switch (ask.kind) {
    case 'menu': return <Menu session={session} e={e} onAsk={onAsk} onSort={onSort} />;
    case 'note': return <Note e={e} onClose={close} />;
    case 'pinned': return <PinnedNoteSheet exerciseId={e.exerciseId} name={e.name} onClose={close} />;
    case 'rest': return <RestTime e={e} onClose={close} />;
    case 'superset': return <SupersetSheet session={session} e={e} onClose={close} />;
    case 'warmup': return <WarmupSheet e={e} onClose={close} />;
    case 'bodyWeight': return <BodyWeight date={today()} onClose={() => { close(); onWeighed(); }} />;
    case 'remove': return (
      <Question title={t('workout.remove.title', { name: e.name })} text={t('workout.remove.detail', { count: e.sets.filter((s) => isLogged(s, e.type)).length })} onClose={close}>
        <Button label={t('common.remove')} variant="danger" full onPress={() => { close(); remove(e); }} />
        <Button label={t('common.goBack')} full onPress={close} />
      </Question>
    );
  }
  switch (ask.kind) {
    case 'mark': return <Mark session={session} setId={ask.setId} onClose={close} onRemove={onRemoveSet} />;
    case 'plates': {
      const hit = findSet(session, ask.setId);
      return hit && <PlateSheet exercise={hit.exercise} set={hit.set} onClose={close} />;
    }
    case 'clock': return <ClockSheet clock={session.clock} onClose={close} />;
    case 'limit': return <Question title={t('workout.limit.title')} text={t('workout.limit.detail')} onClose={close}><Button label={t('common.goBack')} full onPress={close} /></Question>;
    case 'body': return <Sheet open title={t('workout.muscles')} onClose={close}><Body><Muscles exercises={session.exercises.map((x) => ({ ...x, sets: x.sets.filter((s) => isLogged(s, x.type)) }))} /></Body></Sheet>;
    case 'settings': return <WorkoutSettingsSheet onClose={close} />;
    case 'routine': {
      const r = routines.get().byId.get(session.routineId ?? '');
      if (!r) return null;
      const { exercises, sets } = routineChanges(r, session.exercises);
      const list = [
        exercises.added && t('routine.more.exercises', { count: exercises.added }), exercises.removed && t('routine.less.exercises', { count: exercises.removed }),
        sets.added && t('routine.more.sets', { count: sets.added }), sets.removed && t('routine.less.sets', { count: sets.removed }),
      ].filter(Boolean).join(', ');
      return (
        <Question title={t('routine.update.title', { title: r.title })} text={list || t('routine.update.order')} onClose={close}>
          <Button label={t('routine.update.yes')} full onPress={() => onRoutine?.(true)} />
          <Button label={t('routine.update.no')} variant="neutral" full onPress={() => onRoutine?.(false)} />
        </Question>
      );
    }
    case 'nothing': return kind !== 'live' ? (
      <Question title={t(kind === 'routine' ? 'routine.nothing.title' : 'edit.nothing.title')} text={t(kind === 'routine' ? 'routine.nothing.detail' : 'edit.nothing.detail')} onClose={close}><Button label={t('common.goBack')} full onPress={close} /></Question>
    ) : (
      <Question title={t('workout.nothing.title')} text={t('workout.nothing.detail')} onClose={close}>
        <Button label={t('common.goBack')} full onPress={close} />
        <Button label={t('workout.discard')} variant="danger" full onPress={onDiscard} />
      </Question>
    );
    case 'discard': return (
      <Question title={t('workout.discard.title')} text={t('workout.discard.detail')} onClose={close}>
        <Button label={t('workout.discard')} variant="danger" full onPress={onDiscard} />
        <Button label={t('workout.keep')} full onPress={close} />
      </Question>
    );
    case 'alerts': {
      const answered = () => { alertsExplained(); close(); };
      return (
        <Question title={t('alerts.title')} text={t('alerts.detail')} onClose={answered}>
          <Button label={t('alerts.allow')} full onPress={() => { answered(); void askAlerts(); }} />
          <Button label={t('alerts.later')} variant="neutral" full onPress={answered} />
        </Question>
      );
    }
    case 'forgotten': return <Forgotten session={session} onClose={close} onFinish={onFinish} onDiscard={onDiscard} />;
    case 'finish': {
      const open = session.exercises.flatMap((x) => x.sets.filter((s) => !isLogged(s, x.type)).map((s) => canLog(s, x.type)));
      const ready = open.filter(Boolean).length;
      return (
        <Question title={t('workout.open.title', { count: open.length })} text={ready === 0 ? t('workout.open.none', { count: open.length }) : ready < open.length ? t('workout.open.empty', { count: open.length - ready }) : t('workout.open.detail')} onClose={close}>
          {ready > 0 && <Button label={t(ready === open.length ? 'workout.open.all' : 'workout.open.ready', { count: ready === open.length ? open.length : ready })} full onPress={() => { if (live.send({ type: 'complete_open' })) onFinish(); }} />}
          <Button label={t('workout.open.leave', { count: open.length })} variant={ready ? 'neutral' : 'primary'} full onPress={() => onFinish()} />
          <Button label={t('common.goBack')} variant="text" full onPress={close} />
        </Question>
      );
    }
    default: return null;
  }
}

function Forgotten({ session, onClose, onFinish, onDiscard }: { session: Session; onClose: () => void; onFinish: Props['onFinish']; onDiscard: () => void }) {
  const f = useFormat();
  const { live } = useDesk();
  const last = lastSetAt(session);
  const stay = () => { live.send({ type: 'stay' }); onClose(); };
  return (
    <Question title={t('forgotten.title')} text={last ? t('forgotten.detail', { time: f.time(last, session.timeZone), length: f.length(elapsedMs(session, last) / 1000) }) : t('forgotten.empty')} onClose={stay}>
      {last && <Button label={t('forgotten.finish')} full onPress={() => onFinish(last)} />}
      <Button label={t('forgotten.continue')} variant={last ? 'neutral' : 'primary'} full onPress={stay} />
      <Button label={t('workout.discard')} variant="danger" full onPress={onDiscard} />
    </Question>
  );
}

function Question({ title, text, children, onClose }: { title: string; text: string; children: ReactNode; onClose: () => void }) {
  return <Sheet open title={title} onClose={onClose}><Body><T color="textMuted">{text}</T>{children}</Body></Sheet>;
}

function Mark({ session, setId, onClose, onRemove }: { session: Session; setId: string; onClose: () => void; onRemove: (setId: string) => void }) {
  const { live } = useDesk();
  const hit = findSet(session, setId);
  if (!hit) return null;
  return (
    <Sheet open title={t('workout.mark')} onClose={onClose}>
      {TYPES.map((to) => (
        <ListRow key={to} kind="check" single checked={hit.set.type === to} title={t(`set.${to}` as TextKey)} detail={t(`set.${to}.detail` as TextKey)} onPress={() => { live.send({ type: 'set_type', setId, to }); onClose(); }} />
      ))}
      <ListRow title={t('set.delete')} icon="trash" danger onPress={() => { onClose(); onRemove(setId); }} />
    </Sheet>
  );
}
