/**
 * Brzycki up to 10 reps, Epley from 11 to 30, then flat. Both are published formulas, they meet exactly
 * at 10 reps, and they stay within half a point of the table people switching from the original know.
 */
export function estimatedOneRepMax(weight: number, reps: number): number | null {
  if (!(weight > 0) || !(reps >= 1)) return null;
  if (reps === 1) return weight;
  if (reps <= 10) return (weight * 36) / (37 - reps);
  return weight * (1 + Math.min(reps, 30) / 30);
}
