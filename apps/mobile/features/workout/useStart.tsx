import type { Routine, Workout } from '@log/core';
import { ConfirmDialog } from '@log/design';
import { useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { live, timeZone } from '../../lib/data';
import { t } from '../../lib/i18n';
import { openWorkout } from '../shell/WorkoutBar';
import { fillFromRoutine, repeatExercises } from './add';
import { desks } from './desk';

/** What to start: nothing for an empty workout. */
export interface Start { title?: string; routineId?: string | null; fill?: () => void }

export const repeat = (w: Workout): Start => ({ title: w.title, routineId: w.routineId, fill: () => repeatExercises(desks.live, w) });

export const fromRoutine = (r: Routine): Start => ({ title: r.title, routineId: r.id, fill: () => fillFromRoutine(desks.live, r) });

/** Starts a workout from anywhere. One that is running already is never lost without a question: show `dialog`. */
export function useStart(): { start: (what?: Start) => void; dialog: ReactNode } {
  const router = useRouter();
  const [asking, setAsking] = useState<Start | null>(null);
  const begin = ({ title = '', routineId, fill }: Start) => {
    if (!live.begin({ title, timeZone: timeZone(), routineId })) return;
    fill?.();
    openWorkout(router);
  };
  return {
    start: (what = {}) => (live.get().session ? setAsking(what) : begin(what)),
    dialog: (
      <ConfirmDialog
        open={!!asking} title={t('train.running.title')} message={t('train.running.detail')} confirm={t('train.running.open')} cancel={t('common.cancel')}
        onConfirm={() => { setAsking(null); openWorkout(router); }} onCancel={() => setAsking(null)}
        extra={{ label: t('train.running.discard'), onPress: () => { setAsking(null); if (asking && live.discard()) begin(asking); } }}
      />
    ),
  };
}
