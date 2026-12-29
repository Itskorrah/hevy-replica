import { copyRoutine, type Routine } from '@log/core';
import { Button, ConfirmDialog, ListRow, Sheet, size, space, TextField } from '@log/design';
import { randomUUID } from 'expo-crypto';
import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { deleteRoutine, moveRoutine, saveFolder, saveRoutine } from '../../db/routines';
import { getStore } from '../../lib/boot';
import { routines } from '../../lib/data';
import { t } from '../../lib/i18n';
import { notify } from '../../lib/notice';

const LAST = Number.MAX_SAFE_INTEGER;
export const inFolder = (folderId: string | null): Routine[] => routines.get().list.filter((r) => r.folderId === folderId);

export function NameSheet({ title, label, value = '', done, onDone, onClose }: { title: string; label: string; value?: string; done: string; onDone: (text: string) => void; onClose: () => void }) {
  const [text, setText] = useState(value);
  const ready = text.trim().length > 0;
  const finish = () => { if (ready) onDone(text.trim()); };
  return (
    <Sheet open title={title} onClose={onClose} footer={<Button label={done} full disabled={!ready} onPress={finish} />}>
      <View style={{ paddingHorizontal: size.gutter, paddingBottom: space[3] }}><TextField label={label} value={text} onChange={setText} maxLength={80} autoFocus onSubmit={finish} /></View>
    </Sheet>
  );
}

interface Options { edit: (r: Routine) => void; /** Shown where the routine is in a list with others. */ onSort?: (r: Routine) => void; onDeleted?: () => void }
type Step = { r: Routine; at: 'menu' | 'folder' | 'newFolder' | 'delete' };

/** What can be done with a routine, from its card and from its page. */
export function useRoutineMenu({ edit, onSort, onDeleted }: Options): { open: (r: Routine) => void; sheets: ReactNode } {
  const [step, setStep] = useState<Step | null>(null);
  const close = () => setStep(null);
  const change = (run: () => void) => { close(); run(); routines.refresh(); };
  const move = (r: Routine, folderId: string | null, name: string) => change(() => {
    moveRoutine(getStore(), r.id, folderId, LAST);
    notify(t('routine.moved', { folder: name }), () => { moveRoutine(getStore(), r.id, r.folderId, r.position); routines.refresh(); });
  });
  const sheet = () => {
    if (!step) return null;
    const { r } = step;
    const go = (at: Step['at']) => () => setStep({ r, at });
    switch (step.at) {
      case 'menu': {
        const at = inFolder(r.folderId).findIndex((x) => x.id === r.id);
        const count = inFolder(r.folderId).length;
        const by = (n: number) => () => change(() => moveRoutine(getStore(), r.id, r.folderId, at + n));
        return (
          <Sheet open title={r.title} onClose={close}>
            <ListRow title={t('routine.edit')} icon="edit" acts onPress={() => { close(); edit(r); }} />
            <ListRow title={t('routine.duplicate')} icon="copy" acts onPress={() => change(() => {
              const copy = copyRoutine(r, t('routine.copy', { title: r.title }), randomUUID);
              saveRoutine(getStore(), { ...copy, position: LAST });
              moveRoutine(getStore(), copy.id, r.folderId, at + 1);
              notify(t('routine.duplicated', { title: copy.title }));
            })} />
            <ListRow title={t('routine.move')} icon="folder" onPress={go('folder')} />
            {onSort && at > 0 && <ListRow title={t('train.up')} icon="up" acts onPress={by(-1)} />}
            {onSort && at < count - 1 && <ListRow title={t('train.down')} icon="down" acts onPress={by(1)} />}
            {onSort && count > 1 && <ListRow title={t('train.sort')} icon="drag" acts onPress={() => { close(); onSort(r); }} />}
            <ListRow title={t('routine.delete')} icon="trash" danger onPress={go('delete')} />
          </Sheet>
        );
      }
      case 'folder': return (
        <Sheet open title={t('routine.move')} onClose={close}>
          <ListRow kind="check" single checked={r.folderId === null} title={t('routine.move.none')} onPress={() => (r.folderId === null ? close() : move(r, null, t('train.mine')))} />
          {routines.get().folders.map((f) => <ListRow key={f.id} kind="check" single checked={r.folderId === f.id} title={f.title} onPress={() => (r.folderId === f.id ? close() : move(r, f.id, f.title))} />)}
          <ListRow title={t('train.folder.new')} icon="folderPlus" onPress={go('newFolder')} />
        </Sheet>
      );
      case 'newFolder': return (
        <NameSheet title={t('train.folder.new')} label={t('train.folder.name')} done={t('common.save')} onClose={close} onDone={(title) => { const id = randomUUID(); saveFolder(getStore(), { id, title }); move(r, id, title); }} />
      );
      case 'delete': return (
        <ConfirmDialog
          open title={t('routine.delete.title', { title: r.title })} message={t('routine.delete.detail')} confirm={t('routine.delete')} cancel={t('common.cancel')} destructive onCancel={close}
          onConfirm={() => { onDeleted?.(); change(() => deleteRoutine(getStore(), r.id)); notify(t('routine.deleted')); }}
        />
      );
    }
  };
  return { open: (r) => setStep({ r, at: 'menu' }), sheets: sheet() };
}
