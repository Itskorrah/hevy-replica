import { describe, expect, it } from 'vitest';
import { clockEndsAt, clockMs, isClockOver } from '../src/clock.ts';
import { apply, startSession } from '../src/session.ts';

const s = startSession({ id: 'w', title: '', at: 0, timeZone: 'UTC' });

describe('the clock', () => {
  it('counts a timer down and stops at its end', () => {
    const { clock } = apply(s, { type: 'start_clock', at: 1000, kind: 'timer', seconds: 60 });
    expect(clockMs(clock!, 11_000)).toBe(50_000);
    expect(clockEndsAt(clock)).toBe(61_000);
    expect(isClockOver(clock!, 60_999)).toBe(false);
    expect(clockMs(clock!, 99_000)).toBe(0);
    expect(isClockOver(clock!, 61_000)).toBe(true);
  });
  it('counts a stopwatch up, without its pauses', () => {
    const paused = apply(apply(s, { type: 'start_clock', at: 0, kind: 'stopwatch', seconds: 0 }), { type: 'pause_clock', at: 5000 });
    expect(clockMs(paused.clock!, 90_000)).toBe(5000);
    expect(clockMs(apply(paused, { type: 'resume_clock', at: 90_000 }).clock!, 92_000)).toBe(7000);
    expect(clockEndsAt(paused.clock)).toBeNull();
    expect(apply(paused, { type: 'pause_clock', at: 9000 })).toBe(paused);
    expect(apply(paused, { type: 'reset_clock', at: 9000 }).clock).toBeNull();
  });
  it('moves the end of a paused timer', () => {
    const paused = apply(apply(s, { type: 'start_clock', at: 0, kind: 'timer', seconds: 60 }), { type: 'pause_clock', at: 20_000 });
    expect(clockEndsAt(apply(paused, { type: 'resume_clock', at: 100_000 }).clock)).toBe(140_000);
  });
});
