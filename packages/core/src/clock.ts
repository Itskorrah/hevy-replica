import type { Clock } from './types.ts';

/** The stopwatch on the row of a timed set, in whole seconds. */
export const watchS = (watch: { startedAt: number }, now: number): number => Math.max(0, Math.floor((now - watch.startedAt) / 1000));

export const startClock = (kind: Clock['kind'], seconds: number, at: number): Clock => ({ kind, seconds, startedAt: at, ranMs: 0 });

/** How long the clock has run, without its pauses. A timer stops at its end. */
export function clockRanMs(clock: Clock, now: number): number {
  const ran = clock.ranMs + (clock.startedAt === null ? 0 : Math.max(0, now - clock.startedAt));
  return clock.kind === 'timer' ? Math.min(ran, clock.seconds * 1000) : ran;
}

/** What it shows: a timer counts down, a stopwatch up. */
export const clockMs = (clock: Clock, now: number): number => (clock.kind === 'timer' ? clock.seconds * 1000 - clockRanMs(clock, now) : clockRanMs(clock, now));

/** When a running timer rings, or null while it is paused and for a stopwatch. */
export const clockEndsAt = (clock: Clock | null): number | null =>
  clock?.kind === 'timer' && clock.startedAt !== null ? clock.startedAt + clock.seconds * 1000 - clock.ranMs : null;

export const isClockOver = (clock: Clock, now: number): boolean => clock.kind === 'timer' && clockMs(clock, now) === 0;
