import type { SetType } from '@log/core';

export type { SetType };
export interface StripSet {
  done: boolean;
  /** Load against the heaviest set of this exercise, 0 to 1. Leave out when there is no weight. */
  load?: number;
  record?: boolean;
}
export interface StripBar { x: number; y: number; w: number; h: number; done: boolean; record: boolean; current: boolean }

const MIN_LOAD = 0.3;

/**
 * Lays a whole workout out as one row of bars: one bar per set, a gap between exercises, height by load.
 * Always fits the width, even at the 150-set limit.
 */
export function stripBars(groups: StripSet[][], width: number, height: number): StripBar[] {
  const filled = groups.filter((g) => g.length > 0);
  const total = filled.reduce((n, g) => n + g.length, 0);
  if (total === 0 || width <= 0) return [];
  const unit = width / (total + (filled.length - 1) * 0.9);
  const gap = Math.min(3, unit * 0.28);
  const w = Math.min(unit - gap, 18);
  const step = w + gap;
  const groupGap = filled.length > 1 ? Math.min(unit * 0.9, 14) : 0;
  const firstOpen = filled.flat().findIndex((s) => !s.done);
  let x = 0;
  let i = 0;
  const bars: StripBar[] = [];
  for (const group of filled) {
    for (const set of group) {
      const load = Math.min(1, Math.max(MIN_LOAD, set.load ?? 0.6));
      const h = Math.round(height * load);
      bars.push({ x, y: height - h, w, h, done: set.done, record: !!set.record, current: i === firstOpen });
      x += step;
      i += 1;
    }
    x += groupGap;
  }
  return bars;
}
