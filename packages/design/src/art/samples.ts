/** Eight finished poses that prove the drawing system. The full set lives in packages/content from Stage 4. */
import type { FigureSpec } from './figure.ts';

export const sampleFigures = {
  squat: {
    gear: 'barbell-back', works: ['thigh-front', 'glute'],
    start: { torso: -86, arm: [70, -60], leg: [88, 92] },
    end: { torso: -56, head: -70, arm: [96, -40], leg: [-4, 116] },
  },
  benchPress: {
    gear: 'barbell', works: ['chest', 'arm-back'], hold: 'hip',
    props: [{ kind: 'bench', at: [40, 143], length: 92 }],
    start: { hip: [116, 126], torso: 180, arm: [48, -90], leg: [12, 80] },
    end: { hip: [116, 126], torso: 180, arm: [-84, -90], leg: [12, 80] },
  },
  deadlift: {
    gear: 'barbell', works: ['thigh-back', 'glute', 'lower-back'],
    start: { torso: -34, head: -44, arm: [94, 94], leg: [14, 116] },
    end: { torso: -90, arm: [84, 80], leg: [88, 92] },
  },
  bentRow: {
    gear: 'barbell', works: ['back', 'arm-front'],
    start: { torso: -20, head: -28, arm: [92, 90], leg: [62, 108] },
    end: { torso: -20, head: -28, arm: [172, 84], leg: [62, 108] },
  },
  curl: {
    gear: 'dumbbell', works: ['arm-front'],
    start: { torso: -90, arm: [92, 78], leg: [89, 91] },
    end: { torso: -90, arm: [84, -58], leg: [89, 91] },
  },
  overheadPress: {
    gear: 'barbell', works: ['shoulder', 'arm-back'],
    start: { torso: -90, arm: [62, -72], leg: [89, 91] },
    end: { torso: -90, arm: [-84, -90], leg: [89, 91] },
  },
  pullUp: {
    gear: 'none', works: ['back', 'arm-front'], hold: 'hands',
    start: { torso: -90, arm: [-86, -84], leg: [72, 166], foot: 150 },
    end: { torso: -84, arm: [66, -72], leg: [72, 166], foot: 150 },
  },
  lunge: {
    gear: 'dumbbell', works: ['thigh-front', 'glute'],
    start: { torso: -90, arm: [90, 90], leg: [89, 91] },
    end: { torso: -88, arm: [90, 90], leg: [10, 94], farLeg: [100, 170], foot: 0 },
  },
} satisfies Record<string, FigureSpec>;
export type SampleFigure = keyof typeof sampleFigures;
