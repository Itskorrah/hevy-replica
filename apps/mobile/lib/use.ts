import { useSyncExternalStore } from 'react';
import { format, live } from './data';
import { useResource } from './live';

/** The workout in progress, and whether its last change could be stored. */
export const useWorkout = () => useSyncExternalStore(live.subscribe, live.get);
export const useFormat = () => useResource(format);
