/**
 * Makes every sound of the app from sine waves, so that they are ours. Run `pnpm --filter @log/mobile sounds` after a change.
 * A phone plays the sound of a notification at one volume, so each rest sound exists in the three volumes to choose from.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const RATE = 22_050;
const folder = join(import.meta.dirname, '../assets/sounds');

/** When it starts, its pitch, how fast it fades, how loud, and its overtones as [multiple, share]. */
interface Tone { at: number; hz: number; fade: number; gain: number; over?: [number, number][]; /** Slides to this pitch. */ to?: number; attack?: number }

const BELL: [number, number][] = [[1, 1], [2.76, 0.42], [5.4, 0.2], [8.9, 0.08]];
const WOOD: [number, number][] = [[1, 1], [3.93, 0.3], [9.2, 0.07]];
const SOFT: [number, number][] = [[1, 1], [2, 0.25], [3, 0.08]];

/** `default` is the name the settings start with. */
const REST: Record<string, Tone[]> = {
  default: [{ at: 0, hz: 880, fade: 5, gain: 0.8, over: BELL }, { at: 0.28, hz: 1174.7, fade: 4, gain: 0.9, over: BELL }],
  wood: [{ at: 0, hz: 523.3, fade: 14, gain: 1, over: WOOD }, { at: 0.16, hz: 659.3, fade: 14, gain: 1, over: WOOD }, { at: 0.32, hz: 784, fade: 10, gain: 1, over: WOOD }],
  pulse: [0, 0.22, 0.44].map((at) => ({ at, hz: 987.8, fade: 16, gain: 0.8, over: SOFT, attack: 0.008 })),
  rise: [{ at: 0, hz: 392, to: 784, fade: 2.2, gain: 0.8, over: SOFT, attack: 0.05 }],
  gong: [{ at: 0, hz: 196, fade: 2.2, gain: 1, over: [[1, 1], [1.48, 0.6], [2.1, 0.5], [2.9, 0.35], [4.2, 0.2]] }],
};
const OTHER: Record<string, Tone[]> = {
  tick: [{ at: 0, hz: 1318.5, fade: 45, gain: 0.7, over: WOOD }],
  record: [523.3, 659.3, 784, 1046.5].map((hz, i) => ({ at: i * 0.09, hz, fade: i === 3 ? 4 : 12, gain: 0.7, over: BELL })),
};
const VOLUMES = { high: 0.95, normal: 0.45, low: 0.16 };

function render(tones: Tone[]): Float64Array {
  const seconds = Math.max(...tones.map((t) => t.at + Math.min(2.2, 6 / t.fade)));
  const out = new Float64Array(Math.ceil(seconds * RATE));
  for (const { at, hz, to = hz, fade, gain, over = [[1, 1]], attack = 0.003 } of tones) {
    let turn = 0;
    for (let i = Math.floor(at * RATE); i < out.length; i += 1) {
      const t = i / RATE - at;
      turn += (hz + (to - hz) * Math.min(1, t / 0.45)) / RATE;
      const loud = gain * Math.min(1, t / attack) * Math.exp(-fade * t);
      // High overtones die sooner, as they do in wood and metal.
      out[i] = (out[i] ?? 0) + loud * over.reduce((sum, [n, share]) => sum + share * Math.exp(-(n - 1) * t * 2) * Math.sin(2 * Math.PI * n * turn), 0);
    }
  }
  const top = out.reduce((max, v) => Math.max(max, Math.abs(v)), 0);
  const end = Math.floor(0.02 * RATE);
  return out.map((v, i) => (v / top) * Math.min(1, (out.length - i) / end));
}

function wav(samples: Float64Array, volume: number): Buffer {
  const data = Buffer.alloc(samples.length * 2);
  samples.forEach((v, i) => data.writeInt16LE(Math.round(v * volume * 32_767), i * 2));
  const head = Buffer.alloc(44);
  head.write('RIFF', 0); head.writeUInt32LE(36 + data.length, 4); head.write('WAVEfmt ', 8); head.writeUInt32LE(16, 16);
  head.writeUInt16LE(1, 20); head.writeUInt16LE(1, 22); head.writeUInt32LE(RATE, 24); head.writeUInt32LE(RATE * 2, 28);
  head.writeUInt16LE(2, 32); head.writeUInt16LE(16, 34); head.write('data', 36); head.writeUInt32LE(data.length, 40);
  return Buffer.concat([head, data]);
}

mkdirSync(folder, { recursive: true });
for (const [name, tones] of Object.entries(REST)) {
  const samples = render(tones);
  // Android allows only small letters, digits and "_" in the name of a resource.
  for (const [level, volume] of Object.entries(VOLUMES)) writeFileSync(join(folder, `rest_${name}_${level}.wav`), wav(samples, volume));
}
for (const [name, tones] of Object.entries(OTHER)) writeFileSync(join(folder, `${name}.wav`), wav(render(tones), VOLUMES.high));
