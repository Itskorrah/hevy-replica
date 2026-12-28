import type { Session } from '@log/core';
import { MiniBar, type StripSet } from '@log/design';
import { useRootNavigationState, useRouter } from 'expo-router';
import { useMemo } from 'react';
import { live } from '../../lib/data';
import { t } from '../../lib/i18n';
import { useWorkout } from '../../lib/use';

/** One bar per set, as high as its weight against the heaviest of that exercise. */
export function stripOf(exercises: Pick<Session['exercises'][number], 'sets'>[]): StripSet[][] {
  return exercises.map((e) => {
    const top = Math.max(0, ...e.sets.map((s) => s.weight?.kg ?? 0));
    return e.sets.map((s) => ({ done: s.done, load: top && s.weight ? s.weight.kg / top : undefined }));
  });
}

interface Place { name: string; state?: { routes: Place[] } }
const has = (routes: Place[] | undefined, prefix: string): boolean => !!routes?.some((r) => r.name.startsWith(prefix) || has(r.state?.routes, prefix));

/** True when the workout screen is not already open below or on top of this one. */
export function useWorkoutElsewhere(): boolean {
  const routes = useRootNavigationState()?.routes as Place[] | undefined;
  const { session } = useWorkout();
  return !!session && !has(routes, 'workout/');
}

/** The minimised workout: one tap brings it back. */
export function WorkoutBar() {
  const router = useRouter();
  const { session } = useWorkout();
  const groups = useMemo(() => stripOf(session?.exercises ?? []), [session?.exercises]);
  if (!session) return null;
  return (
    <MiniBar
      title={session.title || t('workout.untitled')}
      startedAt={session.startedAt + session.pausedMs}
      pausedAt={session.finishing?.at ?? session.pausedAt}
      rest={session.rest ?? undefined}
      groups={groups}
      onOpen={() => openWorkout(router)}
    />
  );
}

/** Opens the running workout where it was left: at the save screen if Finish was already tapped. */
export function openWorkout(router: Pick<ReturnType<typeof useRouter>, 'push'>): void {
  const { session } = live.get();
  if (!session) return;
  router.push('/workout');
  if (session.finishing) router.push('/workout/save');
}
