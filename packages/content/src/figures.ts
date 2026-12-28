import type { FigureSpec, Pose, Prop } from '@log/design/figure';

/**
 * Two poses per exercise, drawn from joint angles (see figure.ts in the design package). Our own work, seen from the
 * side. `pnpm --filter @log/content preview out.html` draws them all.
 */
type Limb = [number, number];
const STAND: Limb = [89, 91];
const SIT: Limb = [0, 90];

const stand = (arm: Limb, more: Partial<Pose> = {}): Pose => ({ torso: -90, arm, leg: STAND, ...more });
const lie = (arm: Limb): Pose => ({ hip: [116, 126], torso: 180, arm, leg: [12, 80] });
const incline = (arm: Limb): Pose => ({ hip: [104, 134], torso: -140, arm, leg: [6, 84] });
const sit = (arm: Limb, more: Partial<Pose> = {}): Pose => ({ hip: [84, 130], torso: -92, arm, leg: SIT, ...more });

const flatBench: Prop[] = [{ kind: 'bench', at: [40, 143], length: 92 }];
const inclineBench: Prop[] = [{ kind: 'bench', at: [102, 149], length: 26 }, { kind: 'bench', at: [92, 146], length: 62, angle: -140 }];
const seat: Prop[] = [{ kind: 'bench', at: [66, 146], length: 34 }];
const chair: Prop[] = [...seat, { kind: 'box', at: [62, 74], w: 6, h: 72 }];

const benchPress: FigureSpec = { gear: 'barbell', works: ['chest', 'arm-back'], hold: 'hip', props: flatBench, start: lie([48, -90]), end: lie([-84, -90]) };
const deadlift: FigureSpec = {
  gear: 'barbell', works: ['thigh-back', 'glute', 'lower-back'],
  start: { torso: -34, head: -44, arm: [94, 94], leg: [14, 116] }, end: stand([84, 80]),
};
const pullUp: FigureSpec = {
  gear: 'none', works: ['back', 'arm-front'], hold: 'hands',
  start: { torso: -90, arm: [-86, -84], leg: [72, 166], foot: 150 }, end: { torso: -84, arm: [66, -72], leg: [72, 166], foot: 150 },
};
const curl: FigureSpec = { gear: 'barbell', works: ['arm-front'], start: stand([92, 78]), end: stand([84, -58]) };
const dumbbellCurl: FigureSpec = { ...curl, gear: 'dumbbell' };
const squat: FigureSpec = {
  gear: 'barbell-back', works: ['thigh-front', 'glute'],
  start: { torso: -86, arm: [70, -60], leg: [88, 92] }, end: { torso: -56, head: -70, arm: [96, -40], leg: [-4, 116] },
};
const hang: Pose = { torso: -90, arm: [-88, -86], leg: [80, 160], foot: 150 };

export const figures: Record<string, FigureSpec> = {
  'barbell-bench-press': benchPress,
  'incline-barbell-bench-press': { gear: 'barbell', works: ['chest', 'shoulder'], hold: 'hip', props: inclineBench, start: incline([72, -90]), end: incline([-82, -90]) },
  'close-grip-bench-press': { ...benchPress, works: ['arm-back', 'chest'], start: lie([30, -90]) },
  'dumbbell-bench-press': { ...benchPress, gear: 'dumbbell' },
  'incline-dumbbell-bench-press': { gear: 'dumbbell', works: ['chest', 'shoulder'], hold: 'hip', props: inclineBench, start: incline([72, -90]), end: incline([-82, -90]) },
  'dumbbell-pullover': { gear: 'dumbbell', works: ['chest', 'back'], hold: 'hip', props: flatBench, start: lie([196, 188]), end: lie([-88, -90]) },
  'machine-chest-press': { gear: 'none', works: ['chest', 'arm-back'], hold: 'hip', props: chair, start: sit([160, 2]), end: sit([4, 0]) },
  'push-up': {
    gear: 'none', works: ['chest', 'arm-back'], hold: 'hip',
    start: { hip: [98, 142], torso: -21, arm: [92, 92], leg: [159, 159], foot: 78 }, end: { hip: [104, 165], torso: -5, arm: [190, 75], leg: [175, 175], foot: 78 },
  },
  dip: {
    gear: 'none', works: ['chest', 'arm-back'], hold: 'hip', props: [{ kind: 'box', at: [66, 86], w: 62, h: 4 }, { kind: 'box', at: [70, 88], w: 4, h: 96 }],
    start: { hip: [96, 77], torso: -86, arm: [96, 92], leg: [70, 160], foot: 140 }, end: { hip: [104, 112], torso: -75, arm: [188, 72], leg: [70, 160], foot: 140 },
  },
  deadlift,
  'trap-bar-deadlift': { ...deadlift, works: ['thigh-front', 'glute', 'lower-back'], start: { torso: -44, head: -54, arm: [92, 92], leg: [10, 116] }, end: stand([90, 90]) },
  'romanian-deadlift': { gear: 'barbell', works: ['thigh-back', 'glute'], start: stand([84, 80]), end: { torso: -14, head: -22, arm: [92, 92], leg: [70, 98] } },
  'bent-over-barbell-row': {
    gear: 'barbell', works: ['back', 'arm-front'],
    start: { torso: -20, head: -28, arm: [92, 90], leg: [62, 108] }, end: { torso: -20, head: -28, arm: [172, 84], leg: [62, 108] },
  },
  'one-arm-dumbbell-row': {
    gear: 'dumbbell', works: ['back', 'arm-front'], props: [{ kind: 'bench', at: [128, 140], length: 52 }],
    start: { torso: -14, head: -24, arm: [94, 92], farArm: [72, 74], leg: [66, 106] }, end: { torso: -14, head: -24, arm: [186, 86], farArm: [72, 74], leg: [66, 106] },
  },
  'pull-up': pullUp,
  'chin-up': { ...pullUp, end: { torso: -84, arm: [40, -100], leg: [72, 166], foot: 150 } },
  'assisted-pull-up': { ...pullUp, start: { ...pullUp.start, leg: [80, 178] }, end: { ...pullUp.end, leg: [80, 178] } },
  'lat-pulldown': { gear: 'none', works: ['back', 'arm-front'], hold: 'hip', props: [...seat, { kind: 'cable', from: [104, -36] }], start: sit([-68, -84]), end: sit([64, -76], { torso: -98 }) },
  'seated-cable-row': {
    gear: 'none', works: ['back', 'arm-front'], hold: 'hip', props: [{ kind: 'bench', at: [36, 160], length: 46 }, { kind: 'cable', from: [196, 116] }, { kind: 'box', at: [156, 128], w: 6, h: 56 }],
    start: { hip: [66, 147], torso: -80, arm: [16, 8], leg: [-10, 14], foot: -70 }, end: { hip: [66, 147], torso: -96, arm: [128, -8], leg: [-10, 14], foot: -70 },
  },
  'inverted-row': {
    gear: 'none', works: ['back', 'arm-front'], hold: 'hip', props: [{ kind: 'box', at: [64, 80], w: 8, h: 8 }],
    start: { hip: [90, 148], torso: -166, arm: [-63, -63], leg: [14, 14], foot: -76 }, end: { hip: [102, 122], torso: -147, arm: [23, -131], leg: [33, 33], foot: -57 },
  },
  'back-extension': {
    gear: 'none', works: ['lower-back', 'glute'], hold: 'hip', props: [{ kind: 'box', at: [84, 122], w: 26, h: 62 }],
    start: { hip: [98, 110], torso: 48, arm: [120, -40], leg: [142, 142], foot: 60 }, end: { hip: [98, 110], torso: -38, arm: [62, -120], leg: [142, 142], foot: 60 },
  },
  'barbell-overhead-press': { gear: 'barbell', works: ['shoulder', 'arm-back'], start: stand([62, -72]), end: stand([-84, -90]) },
  'seated-dumbbell-shoulder-press': { gear: 'dumbbell', works: ['shoulder', 'arm-back'], hold: 'hip', props: chair, start: sit([50, -84]), end: sit([-84, -90]) },
  'dumbbell-front-raise': { gear: 'dumbbell', works: ['shoulder'], start: stand([84, 84]), end: stand([-2, -5]) },
  'face-pull': { gear: 'none', works: ['shoulder', 'back'], props: [{ kind: 'cable', from: [196, 44] }], start: stand([-6, -6]), end: stand([178, -14], { torso: -94 }) },
  'barbell-shrug': { gear: 'barbell', works: ['back', 'shoulder'], start: stand([88, 86]), end: stand([102, 74]) },
  'barbell-curl': curl,
  'ez-bar-curl': { ...curl, start: stand([94, 70]), end: stand([78, -52]) },
  'dumbbell-curl': dumbbellCurl,
  'hammer-curl': { ...dumbbellCurl, works: ['arm-front', 'forearm'], end: stand([88, -44]) },
  'triceps-pushdown': { gear: 'none', works: ['arm-back'], props: [{ kind: 'cable', from: [138, -36] }], start: stand([98, -34], { torso: -82 }), end: stand([94, 82], { torso: -82 }) },
  'overhead-dumbbell-triceps-extension': { gear: 'dumbbell', works: ['arm-back'], start: stand([-78, 142]), end: stand([-84, -92]) },
  'lying-triceps-extension': { gear: 'barbell', works: ['arm-back'], hold: 'hip', props: flatBench, start: lie([-84, 176]), end: lie([-86, -90]) },
  'barbell-back-squat': squat,
  'barbell-front-squat': { gear: 'barbell', works: ['thigh-front', 'glute'], start: { torso: -88, arm: [4, 204], leg: [88, 92] }, end: { torso: -72, head: -84, arm: [4, 204], leg: [-4, 112] } },
  'goblet-squat': { gear: 'dumbbell', works: ['thigh-front', 'glute'], start: { torso: -88, arm: [66, -58], leg: [88, 92] }, end: { torso: -66, head: -78, arm: [70, -50], leg: [-4, 114] } },
  'leg-press': {
    gear: 'none', works: ['thigh-front', 'glute'], hold: 'hip', props: [{ kind: 'bench', at: [82, 158], length: 60, angle: -140 }, { kind: 'bench', at: [64, 160], length: 30 }, { kind: 'box', at: [152, 66], w: 6, h: 118 }],
    start: { hip: [74, 146], torso: -140, arm: [70, 30], leg: [-72, 12], foot: -80 }, end: { hip: [74, 146], torso: -140, arm: [70, 30], leg: [-32, -26], foot: -80 },
  },
  'dumbbell-lunge': { gear: 'dumbbell', works: ['thigh-front', 'glute'], start: stand([90, 90]), end: { torso: -88, arm: [90, 90], leg: [10, 94], farLeg: [100, 170], foot: 0 } },
  'bulgarian-split-squat': {
    gear: 'dumbbell', works: ['thigh-front', 'glute'], props: [{ kind: 'bench', at: [8, 148], length: 34 }],
    start: { torso: -86, arm: [90, 90], leg: [80, 94], farLeg: [112, 176] }, end: { torso: -80, arm: [90, 90], leg: [8, 96], farLeg: [104, 184] },
  },
  'dumbbell-step-up': {
    gear: 'dumbbell', works: ['thigh-front', 'glute'], hold: 'hip', props: [{ kind: 'box', at: [108, 140], w: 60, h: 44 }],
    start: { hip: [92, 95], torso: -84, arm: [90, 90], leg: [-8, 88], farLeg: STAND }, end: { hip: [134, 51], torso: -90, arm: [90, 90], leg: STAND, farLeg: [78, 124] },
  },
  'leg-extension': { gear: 'none', works: ['thigh-front'], hold: 'hip', props: chair, start: sit([100, 40], { leg: [0, 98] }), end: sit([100, 40], { leg: [0, -6], foot: -70 }) },
  'seated-leg-curl': { gear: 'none', works: ['thigh-back'], hold: 'hip', props: chair, start: sit([100, 40], { leg: [0, -4], foot: -70 }), end: sit([100, 40], { leg: [0, 112] }) },
  'barbell-hip-thrust': {
    gear: 'barbell', works: ['glute', 'thigh-back'], hold: 'hip', props: [{ kind: 'bench', at: [16, 150], length: 42 }],
    start: { hip: [96, 160], torso: -156, arm: [22, 22], leg: [-46, 74] }, end: { hip: [100, 136], torso: 180, arm: [-14, -14], leg: [2, 88] },
  },
  'glute-bridge': {
    gear: 'none', works: ['glute', 'thigh-back'], hold: 'hip',
    start: { hip: [104, 171], torso: 180, arm: [8, 8], leg: [-52, 62] }, end: { hip: [100, 148], torso: 154, head: 180, arm: [2, 2], leg: [-12, 88] },
  },
  'kettlebell-swing': { gear: 'dumbbell', works: ['glute', 'thigh-back'], start: { torso: -24, head: -34, arm: [118, 124], leg: [46, 112] }, end: stand([6, 2]) },
  'standing-calf-raise': { gear: 'dumbbell', works: ['calf'], hold: 'hip', start: { hip: [94, 95], ...stand([90, 90]) }, end: { hip: [94, 83], ...stand([90, 90]), foot: 52 } },
  'seated-calf-raise': { gear: 'none', works: ['calf'], hold: 'hip', props: seat, start: sit([64, 20], { hip: [84, 136] }), end: sit([58, 14], { hip: [84, 136], leg: [-12, 92], foot: 48 }) },
  crunch: {
    gear: 'none', works: ['belly'], hold: 'hip',
    start: { hip: [112, 171], torso: 180, arm: [-110, 160], leg: [-52, 62] }, end: { hip: [112, 171], torso: -152, head: -138, arm: [-70, 190], leg: [-52, 62] },
  },
  'hanging-leg-raise': { gear: 'none', works: ['belly'], hold: 'hands', start: hang, end: { ...hang, torso: -84, leg: [-6, 4], foot: -40 } },
  plank: {
    gear: 'none', works: ['belly', 'shoulder'], hold: 'hip',
    start: { hip: [103, 158], torso: -9, arm: [90, 0], leg: [171, 171], foot: 78 }, end: { hip: [103, 158], torso: -9, arm: [90, 0], leg: [171, 171], foot: 78 },
  },
  'wall-sit': { gear: 'none', works: ['thigh-front'], hold: 'hip', props: [{ kind: 'box', at: [54, 40], w: 6, h: 144 }], start: { hip: [74, 118], torso: -90, arm: [82, 60], leg: [30, 98] }, end: { hip: [74, 137], torso: -90, arm: [82, 40], leg: SIT } },
  'dead-hang': { gear: 'none', works: ['forearm'], hold: 'hands', start: hang, end: hang },
  'jump-rope': { gear: 'none', works: ['calf'], hold: 'hip', start: { hip: [94, 95], ...stand([112, 28]) }, end: { hip: [94, 76], ...stand([112, 40]), leg: [78, 104], foot: 58 } },
  'farmers-carry': {
    gear: 'dumbbell', works: ['forearm', 'shoulder'],
    start: { torso: -90, arm: [90, 90], leg: [74, 88], farLeg: [104, 126] }, end: { torso: -90, arm: [90, 90], leg: [96, 118], farLeg: [66, 84], foot: 40 },
  },
  running: {
    gear: 'none', works: ['thigh-front', 'calf'], hold: 'hip',
    start: { hip: [94, 90], torso: -80, arm: [44, -50], farArm: [140, 46], leg: [104, 178], farLeg: [26, 104], foot: 110 }, end: { hip: [94, 88], torso: -78, arm: [140, 46], farArm: [44, -50], leg: [22, 100], farLeg: [108, 176], foot: 0 },
  },
  walking: {
    gear: 'none', works: ['calf'], hold: 'hip',
    start: { hip: [94, 97], torso: -88, arm: [70, 54], farArm: [106, 90], leg: [106, 126], farLeg: [66, 86], foot: 44 }, end: { hip: [94, 97], torso: -88, arm: [106, 90], farArm: [70, 54], leg: [66, 86], farLeg: [106, 126] },
  },
  'indoor-cycling': {
    gear: 'none', works: ['thigh-front', 'calf'], hold: 'hip', props: [{ kind: 'box', at: [54, 106], w: 30, h: 5 }, { kind: 'box', at: [66, 108], w: 5, h: 76 }, { kind: 'box', at: [140, 84], w: 5, h: 100 }, { kind: 'box', at: [128, 82], w: 22, h: 5 }],
    start: { hip: [70, 96], torso: -48, arm: [54, 20], leg: [56, 100], farLeg: [14, 116] }, end: { hip: [70, 96], torso: -48, arm: [54, 20], leg: [14, 116], farLeg: [56, 100] },
  },
  'rowing-machine': {
    gear: 'none', works: ['back', 'thigh-front'], hold: 'hip', props: [{ kind: 'box', at: [24, 166], w: 160, h: 4 }, { kind: 'cable', from: [186, 120] }],
    start: { hip: [104, 154], torso: -66, arm: [18, 12], leg: [-52, 66], foot: -40 }, end: { hip: [66, 154], torso: -104, arm: [120, -10], leg: [-6, 10], foot: -50 },
  },
  'stair-climber': {
    gear: 'none', works: ['thigh-front', 'glute'], hold: 'hip', props: [{ kind: 'box', at: [84, 164], w: 100, h: 20 }, { kind: 'box', at: [116, 144], w: 68, h: 20 }],
    start: { hip: [98, 78], torso: -80, arm: [60, 10], leg: STAND, farLeg: [20, 100] }, end: { hip: [116, 64], torso: -80, arm: [60, 10], leg: [16, 100], farLeg: [98, 106] },
  },
};
