import type { Workout } from '@log/core';
import { useState } from 'react';
import { listWorkouts } from '../../db/workouts';
import { getStore } from '../../lib/boot';
import { training } from '../../lib/data';
import { useResource } from '../../lib/live';

const PAGE = 20;

/** Your workouts, newest first, read a page at a time and again whenever one changes. */
export function useWorkouts(): { workouts: Workout[]; more: () => void } {
  const { version } = useResource(training);
  const read = () => ({ version, list: listWorkouts(getStore(), { limit: PAGE }), done: false });
  const [state, setState] = useState(read);
  if (state.version !== version) setState({ ...state, version, list: listWorkouts(getStore(), { limit: Math.max(PAGE, state.list.length + 1) }) });
  return {
    workouts: state.list,
    more: () => {
      const last = state.list.at(-1);
      if (state.done || !last) return;
      const page = listWorkouts(getStore(), { limit: PAGE, before: last });
      setState({ ...state, list: [...state.list, ...page], done: page.length < PAGE });
    },
  };
}
