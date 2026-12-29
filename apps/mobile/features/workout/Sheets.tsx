import type { Session, SessionExercise, SetType } from '@log/core';
import { canLog, isLogged } from '@log/core';
import { Button, ListRow, Sheet, size, space, T, TextField } from '@log/design';
import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { saveExercisePref } from '../../db/exercises';
import { getStore } from '../../lib/boot';
import { live } from '../../lib/data';
import { findSet } from '../../lib/editor';
import { t, type TextKey } from '../../lib/i18n';
import { useFormat } from '../../lib/use';

export type Ask =
  | { kind: 'menu' | 'note' | 'rest' | 'remove'; exerciseId: string }
  | { kind: 'mark'; setId: string }
  | { kind: 'finish' | 'nothing' | 'discard' | 'limit' };

interface Props { session: Session; ask: Ask | null; onAsk: (ask: Ask | null) => void; onFinish: () => void; onDiscard: () => void }

const Body = ({ children }: { children: ReactNode }) => <View style={{ paddingHorizontal: size.gutter, gap: space[3] }}>{children}</View>;
const RESTS = [0, 30, 45, 60, 75, 90, 120, 150, 180, 240, 300];
const TYPES: SetType[] = ['normal', 'warmup', 'failure', 'drop'];

/** Every question of the logger on one sheet, so one can follow another without the sheet closing in between. */
export function Sheets({ session, ask, onAsk, onFinish, onDiscard }: Props) {
  const close = () => onAsk(null);
  const exercise = ask && 'exerciseId' in ask ? session.exercises.find((e) => e.id === ask.exerciseId) : undefined;
  if (!ask) return null;
  switch (ask.kind) {
    case 'menu': return exercise ? <Menu session={session} e={exercise} onAsk={onAsk} /> : null;
    case 'note': return exercise ? <Note e={exercise} onClose={close} /> : null;
    case 'rest': return exercise ? <RestTime e={exercise} onClose={close} /> : null;
    case 'remove': return exercise ? (
      <Question title={t('workout.remove.title', { name: exercise.name })} text={t('workout.remove.detail', { count: exercise.sets.filter((s) => s.done).length })} onClose={close}>
        <Button label={t('common.remove')} variant="danger" full onPress={() => { live.send({ type: 'remove_exercise', id: exercise.id }); close(); }} />
        <Button label={t('common.goBack')} full onPress={close} />
      </Question>
    ) : null;
    case 'mark': return <Mark session={session} setId={ask.setId} onClose={close} />;
    case 'limit': return <Question title={t('workout.limit.title')} text={t('workout.limit.detail')} onClose={close}><Button label={t('common.goBack')} full onPress={close} /></Question>;
    case 'nothing': return (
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
    case 'finish': {
      const open = session.exercises.flatMap((e) => e.sets.filter((s) => !isLogged(s, e.type)).map((s) => canLog(s, e.type)));
      const ready = open.filter(Boolean).length;
      return (
        <Question title={t('workout.open.title', { count: open.length })} text={ready === 0 ? t('workout.open.none', { count: open.length }) : ready < open.length ? t('workout.open.empty', { count: open.length - ready }) : t('workout.open.detail')} onClose={close}>
          {ready > 0 && <Button label={t(ready === open.length ? 'workout.open.all' : 'workout.open.ready', { count: ready === open.length ? open.length : ready })} full onPress={() => { if (live.send({ type: 'complete_open' })) onFinish(); }} />}
          <Button label={t('workout.open.leave', { count: open.length })} variant={ready ? 'neutral' : 'primary'} full onPress={onFinish} />
          <Button label={t('common.goBack')} variant="text" full onPress={close} />
        </Question>
      );
    }
  }
}

function Question({ title, text, children, onClose }: { title: string; text: string; children: ReactNode; onClose: () => void }) {
  return <Sheet open title={title} onClose={onClose}><Body><T color="textMuted">{text}</T>{children}</Body></Sheet>;
}

function Menu({ session, e, onAsk }: { session: Session; e: SessionExercise; onAsk: (ask: Ask | null) => void }) {
  const at = session.exercises.indexOf(e);
  const move = (to: number) => { live.send({ type: 'move_exercise', id: e.id, to }); onAsk(null); };
  const remove = () => {
    if (e.sets.some((s) => s.done)) return onAsk({ kind: 'remove', exerciseId: e.id });
    live.send({ type: 'remove_exercise', id: e.id });
    onAsk(null);
  };
  return (
    <Sheet open title={e.name} onClose={() => onAsk(null)}>
      <ListRow title={t('workout.menu.note')} icon="note" onPress={() => onAsk({ kind: 'note', exerciseId: e.id })} />
      <ListRow title={t('workout.menu.rest')} icon="timer" onPress={() => onAsk({ kind: 'rest', exerciseId: e.id })} />
      {at > 0 && <ListRow title={t('workout.menu.up')} icon="up" acts onPress={() => move(at - 1)} />}
      {at < session.exercises.length - 1 && <ListRow title={t('workout.menu.down')} icon="down" acts onPress={() => move(at + 1)} />}
      <ListRow title={t('workout.menu.remove')} icon="trash" danger onPress={remove} />
    </Sheet>
  );
}

function Mark({ session, setId, onClose }: { session: Session; setId: string; onClose: () => void }) {
  const hit = findSet(session, setId);
  if (!hit) return null;
  return (
    <Sheet open title={t('workout.mark')} onClose={onClose}>
      {TYPES.map((to) => (
        <ListRow key={to} kind="check" single checked={hit.set.type === to} title={t(`set.${to}` as TextKey)} detail={t(`set.${to}.detail` as TextKey)} onPress={() => { live.send({ type: 'set_type', setId, to }); onClose(); }} />
      ))}
      <ListRow title={t('set.delete')} icon="trash" danger onPress={() => { live.send({ type: 'delete_set', setId }); onClose(); }} />
    </Sheet>
  );
}

function Note({ e, onClose }: { e: SessionExercise; onClose: () => void }) {
  const [note, setNote] = useState(e.note);
  const done = () => {
    if (note.trim() !== e.note) live.send({ type: 'edit_exercise', id: e.id, values: { note: note.trim() } });
    onClose();
  };
  return (
    <Sheet open title={e.name} onClose={done} footer={<Button label={t('common.done')} full onPress={done} />}>
      <Body><TextField label={t('workout.note')} value={note} onChange={setNote} multiline autoFocus maxLength={2000} /></Body>
    </Sheet>
  );
}

function RestTime({ e, onClose }: { e: SessionExercise; onClose: () => void }) {
  const f = useFormat();
  const choose = (seconds: number) => {
    live.send({ type: 'edit_exercise', id: e.id, values: { restSeconds: seconds } });
    // The next workout starts with the same rest.
    saveExercisePref(getStore(), e.exerciseId, { restSeconds: seconds });
    onClose();
  };
  return (
    <Sheet open title={t('workout.restFor', { name: e.name })} onClose={onClose}>
      {RESTS.map((s) => <ListRow key={s} kind="check" single checked={(e.restSeconds ?? 0) === s} title={s ? f.clock(s) : t('workout.restOff')} onPress={() => choose(s)} />)}
    </Sheet>
  );
}

