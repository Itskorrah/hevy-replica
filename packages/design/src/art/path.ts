export type P = readonly [number, number];
const f = (n: number) => String(Math.round(n * 10) / 10);

/** Closed smooth curve through the points (Catmull-Rom as cubic Béziers). */
export function blob(pts: readonly P[], tension = 1): string {
  const n = pts.length;
  const at = (i: number) => pts[(i + n) % n]!;
  let d = `M${f(at(0)[0])},${f(at(0)[1])}`;
  for (let i = 0; i < n; i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const k = tension / 6;
    d += `C${f(b[0] + (c[0] - a[0]) * k)},${f(b[1] + (c[1] - a[1]) * k)},${f(c[0] - (e[0] - b[0]) * k)},${f(c[1] - (e[1] - b[1]) * k)},${f(c[0])},${f(c[1])}`;
  }
  return `${d}Z`;
}

/** A limb: two round ends of different size joined by straight sides. */
export function limb(a: P, b: P, ra: number, rb: number): string {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  const angle = Math.atan2(dy, dx);
  const tilt = Math.acos(Math.max(-1, Math.min(1, (ra - rb) / len)));
  const p = (c: P, r: number, t: number): string => `${f(c[0] + r * Math.cos(t))},${f(c[1] + r * Math.sin(t))}`;
  return `M${p(a, ra, angle + tilt)}A${f(ra)},${f(ra)},0,1,1,${p(a, ra, angle - tilt)}L${p(b, rb, angle - tilt)}A${f(rb)},${f(rb)},0,0,1,${p(b, rb, angle + tilt)}Z`;
}

export const circle = ([x, y]: P, r: number): string => `M${f(x - r)},${f(y)}a${f(r)},${f(r)},0,1,0,${f(r * 2)},0a${f(r)},${f(r)},0,1,0,${f(-r * 2)},0Z`;
export const rect = (x: number, y: number, w: number, h: number, r = 0): string =>
  `M${f(x + r)},${f(y)}h${f(w - 2 * r)}a${r},${r},0,0,1,${r},${r}v${f(h - 2 * r)}a${r},${r},0,0,1,${-r},${r}h${f(-(w - 2 * r))}a${r},${r},0,0,1,${-r},${-r}v${f(-(h - 2 * r))}a${r},${r},0,0,1,${r},${-r}Z`;
