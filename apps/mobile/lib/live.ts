import { useSyncExternalStore } from 'react';

/** A value read from the phone's database, cached until something says it changed. */
export interface Resource<T> {
  get(): T;
  /** Call after writing what this reads. */
  refresh(): void;
  subscribe(listener: () => void): () => void;
}

export function resource<T>(read: () => T): Resource<T> {
  let cache: { value: T } | null = null;
  const listeners = new Set<() => void>();
  return {
    get: () => (cache ??= { value: read() }).value,
    refresh: () => {
      cache = null;
      listeners.forEach((l) => l());
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}

export const useResource = <T>(r: Resource<T>): T => useSyncExternalStore(r.subscribe, r.get);
