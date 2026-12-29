import { editRoutine, isChanged, routineFromWorkout, type Routine, type Workout } from '@log/core';
import { ConfirmDialog } from '@log/design';
import { randomUUID } from 'expo-crypto';
import { useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { library, planned, timeZone } from '../../lib/data';
import { getStore } from '../../lib/boot';
import { t } from '../../lib/i18n';
import { snapshot } from '../workout/add';

export const emptyRoutine = (folderId: string | null = null): Routine => ({ id: randomUUID(), folderId, title: '', notes: '', position: 0, visibility: 'private', exercises: [] });
export const fromWorkout = (w: Workout): Routine => routineFromWorkout(w, randomUUID);

/** Opens a routine in the editor. One with unsaved changes, left when the app was closed, is never lost without a question: show `dialog`. */
export function useEditRoutine(): { edit: (r: Routine) => void; dialog: ReactNode } {
  const router = useRouter();
  const [asking, setAsking] = useState<Routine | null>(null);
  const open = (r: Routine | null) => {
    setAsking(null);
    const { byId } = library.get();
    const known = (id: string) => { const e = byId.get(id); return e ? snapshot(e) : null; };
    if (r && !planned.load(editRoutine(r, known, { at: getStore().now(), timeZone: timeZone() }))) return;
    router.push('/routines/edit');
  };
  const left = planned.get().session;
  return {
    edit(r) {
      const { session } = planned.get();
      if (session && isChanged(session)) setAsking(r);
      else open(r);
    },
    dialog: (
      <ConfirmDialog
        open={!!asking} title={t('routine.found.title')} message={t('routine.found.detail', { title: left?.title || t('routine.title.new') })} confirm={t('routine.found.continue')} cancel={t('common.cancel')}
        onConfirm={() => open(null)} onCancel={() => setAsking(null)} extra={{ label: t('routine.found.drop'), onPress: () => open(asking) }}
      />
    ),
  };
}
