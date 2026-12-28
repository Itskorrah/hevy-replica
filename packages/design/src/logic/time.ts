/** 107 becomes 1:47, 3725 becomes 1:02:05. */
export function clock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const two = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${two(m)}:${two(s % 60)}` : `${m}:${two(s % 60)}`;
}

/** Whole seconds until a moment. Rounds up, so a rest of 90 seconds starts at 1:30 and reaches 0 on time. */
export const secondsLeft = (endsAt: number, now: number): number => Math.max(0, Math.ceil((endsAt - now) / 1000));
export const secondsSince = (startedAt: number, now: number): number => Math.max(0, Math.floor((now - startedAt) / 1000));
