export interface Scale { min: number; max: number; ticks: number[] }

/** Round axis values that enclose the data. Bars must start at zero; lines may start higher. */
export function niceScale(values: number[], fromZero: boolean, count = 3): Scale {
  const real = values.filter(Number.isFinite);
  if (real.length === 0) return { min: 0, max: 1, ticks: [0, 1] };
  let lo = fromZero ? Math.min(0, ...real) : Math.min(...real);
  let hi = Math.max(...real);
  if (lo === hi) { const pad = Math.abs(lo) * 0.1 || 1; lo = fromZero ? lo : lo - pad; hi += pad; }
  const raw = (hi - lo) / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((m) => m >= raw) ?? raw;
  const min = Math.floor(lo / step) * step;
  const max = Math.ceil(hi / step) * step;
  const ticks: number[] = [];
  for (let i = 0; min + i * step <= max + step / 1000; i++) ticks.push(Math.round((min + i * step) * 1e6) / 1e6);
  return { min, max, ticks };
}

/** 9850 stays 9850 and 12400 becomes 12.4K, so axis labels keep one width. */
export const short = (n: number): string =>
  Math.abs(n) >= 1e6 ? `${Math.round(n / 1e5) / 10}M` : Math.abs(n) >= 1e4 ? `${Math.round(n / 100) / 10}K` : String(Math.round(n * 100) / 100);

/** Corner points of a radar shape. Values are 0 to 1, the first axis points up. */
export function radarPoints(values: number[], cx: number, cy: number, r: number): [number, number][] {
  return values.map((v, i) => {
    const a = (i / values.length) * 2 * Math.PI - Math.PI / 2;
    const k = Math.max(0, Math.min(1, v)) * r;
    return [cx + Math.cos(a) * k, cy + Math.sin(a) * k];
  });
}
