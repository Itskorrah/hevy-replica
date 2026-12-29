import type { FigureSpec, Pose, Prop } from '@log/design/figure';
import { figures as drawn } from './figures.ts';

/**
 * Two poses for each kind of movement. The working muscles and the weight come from the exercise, so one entry serves
 * the barbell, the dumbbell and the cable version. Angles as in figure.ts: 0 forward, 90 down, 180 backward, -90 up.
 */
type Limb = [number, number];
export type Sketch = Omit<FigureSpec, 'works'> & {
  /** Where the cable or band is fixed, for the versions that have one. */
  cable?: [number, number];
};

const LEGS: Limb = [89, 91];
const SOFT: Limb = [72, 100];
const flatBench: Prop[] = [{ kind: 'bench', at: [40, 143], length: 92 }];
const incline: Prop[] = [{ kind: 'bench', at: [102, 149], length: 26 }, { kind: 'bench', at: [92, 146], length: 62, angle: -140 }];
const decline: Prop[] = [{ kind: 'bench', at: [128, 126], length: 98, angle: 164 }];
const seat: Prop[] = [{ kind: 'bench', at: [66, 146], length: 34 }];
const chair: Prop[] = [...seat, { kind: 'box', at: [62, 74], w: 6, h: 72 }];
const step: Prop[] = [{ kind: 'box', at: [84, 172], w: 40, h: 12 }];
const wall = (x: number): Prop => ({ kind: 'box', at: [x, 10], w: 6, h: 174 });

const stand = (arm: Limb, more: Partial<Pose> = {}): Pose => ({ torso: -90, arm, leg: LEGS, ...more });
const bent = (arm: Limb, more: Partial<Pose> = {}): Pose => ({ torso: -20, head: -28, arm, leg: [62, 108], ...more });
const lie = (arm: Limb, more: Partial<Pose> = {}): Pose => ({ hip: [116, 126], torso: 180, arm, leg: [12, 80], ...more });
const back = (arm: Limb, leg: Limb, more: Partial<Pose> = {}): Pose => ({ hip: [108, 171], torso: 180, arm, leg, ...more });
const face = (arm: Limb, leg: Limb, more: Partial<Pose> = {}): Pose => ({ hip: [96, 171], torso: 0, head: 4, arm, leg, foot: 170, ...more });
const sit = (arm: Limb, more: Partial<Pose> = {}): Pose => ({ hip: [84, 130], torso: -92, arm, leg: [0, 90], ...more });
const fours = (more: Partial<Pose> = {}): Pose => ({ hip: [74, 138], torso: -13, head: -6, arm: [90, 90], leg: [90, 180], foot: 176, ...more });
const front = (arm: Limb, more: Partial<Pose> = {}): Pose => ({ torso: -90, arm, leg: [84, 89], ...more });
const frontSit = (arm: Limb, more: Partial<Pose> = {}): Pose => ({ hip: [100, 134], torso: -90, arm, leg: [70, 90], short: { thigh: 0.4 }, ...more });
const BENT_KNEES: Limb = [-52, 62];
const PLANK: Pose = { hip: [98, 142], torso: -21, head: -14, arm: [92, 92], leg: [159, 159], foot: 78 };

const side = (gear: FigureSpec['gear'], start: Pose, end: Pose, more: Partial<Sketch> = {}): Sketch => ({ gear, start, end, ...more });
const fixed = (gear: FigureSpec['gear'], start: Pose, end: Pose, more: Partial<Sketch> = {}): Sketch => ({ gear, start, end, hold: 'hip', ...more });
const facing = (gear: FigureSpec['gear'], start: Pose, end: Pose, more: Partial<Sketch> = {}): Sketch => ({ gear, start, end, view: 'front', ...more });
const still = (pose: Pose, more: Partial<Sketch> = {}): Sketch => fixed('none', pose, pose, more);
const of = (slug: string, more: Partial<Sketch> = {}): Sketch => {
  const { works: _, ...spec } = drawn[slug]!;
  return { ...spec, ...more };
};

export const poses = {
  // Pressing
  'press-flat': of('barbell-bench-press'),
  'floor-press': fixed('barbell', back([40, -90], BENT_KNEES), back([-86, -90], BENT_KNEES)),
  'press-incline': of('incline-barbell-bench-press'),
  'press-decline': fixed('barbell', { hip: [112, 118], torso: 164, arm: [44, -90], leg: [-20, 82] }, { hip: [112, 118], torso: 164, arm: [-88, -90], leg: [-20, 82] }, { props: decline }),
  'press-machine': of('machine-chest-press'),
  'press-standing': side('none', { torso: -82, arm: [150, 6], leg: [70, 94], farLeg: [108, 116] }, { torso: -78, arm: [6, 2], leg: [70, 94], farLeg: [108, 116] }, { cable: [2, 66] }),
  'press-plate': side('plate', stand([120, -20]), stand([4, 0])),
  'landmine-press': side('none', { torso: -84, arm: [70, -56], leg: [74, 94], farLeg: [106, 116] }, { torso: -78, arm: [-34, -44], leg: [74, 94], farLeg: [106, 116] }, { props: [{ kind: 'cable', from: [196, 182] }] }),
  'push-up': of('push-up'),
  'push-up-incline': fixed('none', { hip: [92, 128], torso: -38, arm: [82, 82], leg: [142, 142], foot: 70 }, { hip: [98, 140], torso: -26, arm: [176, 52], leg: [152, 152], foot: 70 }, { props: [{ kind: 'box', at: [130, 152], w: 44, h: 32 }] }),
  'push-up-decline': fixed('none', { hip: [92, 126], torso: -1, arm: [92, 90], leg: [176, 176], foot: 90 }, { hip: [94, 144], torso: 16, arm: [196, 66], leg: [192, 192], foot: 100 }, { props: [{ kind: 'box', at: [4, 134], w: 24, h: 50 }] }),
  'push-up-knee': fixed('none', { hip: [90, 150], torso: -28, arm: [92, 92], leg: [142, 192], foot: 200 }, { hip: [94, 164], torso: -8, arm: [188, 74], leg: [160, 200], foot: 200 }),
  'push-up-pike': fixed('none', { hip: [92, 96], torso: 34, head: 40, arm: [66, 62], leg: [118, 112], foot: 60 }, { hip: [92, 102], torso: 52, head: 62, arm: [-10, 104], leg: [120, 110], foot: 60 }),
  handstand: fixed('none', { hip: [104, 78], torso: 91, head: 96, arm: [92, 92], leg: [-90, -92], foot: -60 }, { hip: [104, 104], torso: 91, head: 96, arm: [10, 116], leg: [-90, -92], foot: -60 }, { props: [wall(124)] }),
  dip: of('dip'),
  'dip-machine': fixed('none', sit([190, 76]), sit([92, 86]), { props: chair }),
  'bench-dip': fixed('none', { hip: [92, 138], torso: -88, arm: [100, 98], leg: [14, 60] }, { hip: [94, 158], torso: -84, arm: [198, 82], leg: [-14, 62] }, { props: [{ kind: 'bench', at: [44, 150], length: 36 }] }),
  // Flies
  'fly-above': facing('dumbbell', { hip: [100, 110], ...front([8, -20], { short: { upper: 0.9, thigh: 0.55, shin: 0.4, fore: 0.8 } }) }, { hip: [100, 110], ...front([60, 190], { short: { upper: 0.45, fore: 0.4, thigh: 0.55, shin: 0.4 } }) }, { view: 'above', hold: 'hip', props: [{ kind: 'box', at: [84, 20], w: 32, h: 104 }] }),
  'fly-front': facing('none', front([-4, -14]), front([44, 150], { short: { fore: 0.8 } }), { cable: [204, 44] }),
  'fly-high': facing('none', front([-30, -44]), front([68, 126]), { cable: [206, -34] }),
  'fly-low': facing('none', front([50, 40]), front([-20, 214], { short: { fore: 0.8 } }), { cable: [206, 178] }),
  'fly-back': facing('none', front([30, 196], { short: { upper: 0.7 } }), front([-4, -4])),
  'pec-deck': facing('none', frontSit([-4, -88]), frontSit([20, -96], { short: { thigh: 0.4, upper: 0.5 } }), { hold: 'hip', props: [{ kind: 'box', at: [82, 60], w: 36, h: 90 }, { kind: 'box', at: [96, 150], w: 8, h: 34 }] }),
  pullover: of('dumbbell-pullover'),
  'pullover-machine': fixed('none', sit([-96, -92]), sit([64, 58]), { props: chair }),
  // Shoulders
  'press-overhead': of('barbell-overhead-press', { cable: [60, 182] }),
  'press-seated': of('seated-dumbbell-shoulder-press'),
  'press-dip': side('barbell', { torso: -90, arm: [40, -76], leg: [66, 108] }, stand([-86, -90])),
  'split-jerk': side('barbell', stand([40, -76]), { torso: -90, arm: [-86, -90], leg: [38, 92], farLeg: [118, 132], foot: 0 }),
  'z-press': fixed('barbell', { hip: [82, 171], torso: -90, arm: [44, -76], leg: [2, 2], foot: -80 }, { hip: [82, 171], torso: -90, arm: [-86, -90], leg: [2, 2], foot: -80 }),
  'lateral-raise': facing('dumbbell', front([82, 86]), front([0, 6])),
  'lateral-raise-seated': facing('dumbbell', frontSit([84, 88]), frontSit([0, 6]), { hold: 'hip', props: [{ kind: 'box', at: [78, 144], w: 44, h: 8 }] }),
  'lateral-raise-cable': facing('none', front([92, 104], { farArm: [104, 60] }), front([0, 4], { farArm: [104, 60] }), { props: [{ kind: 'cable', from: [4, 178] }] }),
  'front-raise': of('dumbbell-front-raise', { cable: [30, 180] }),
  'rear-fly': side('dumbbell', bent([92, 90]), bent([196, 200], { short: { upper: 0.75, fore: 0.75 } })),
  'upright-row': facing('barbell', front([84, 110]), front([-22, 128]), { cable: [100, 182] }),
  'face-pull': of('face-pull', { props: [], cable: [196, 44] }),
  'rotation-out': facing('none', front([84, 176], { short: { fore: 0.7 } }), front([84, 0]), { oneHand: true, cable: [4, 104] }),
  'rotation-in': facing('none', front([84, 0]), front([84, 176], { short: { fore: 0.7 } }), { oneHand: true, cable: [206, 104] }),
  'side-lying-rotation': facing('dumbbell', { hip: [82, 172], torso: 0, arm: [176, 86], farArm: [20, -10], leg: [176, 178], farLeg: [178, 178] }, { hip: [82, 172], torso: 0, arm: [176, -86], farArm: [20, -10], leg: [176, 178], farLeg: [178, 178] }, { hold: 'hip', oneHand: true }),
  shrug: of('barbell-shrug'),
  'scap-hang': side('none', { torso: -90, arm: [-88, -86], leg: [80, 160], foot: 150 }, { torso: -90, arm: [-84, -90], leg: [84, 164], foot: 150, short: { upper: 0.8 } }, { hold: 'hands' }),
  'scap-push': fixed('none', { ...PLANK, hip: [98, 146], torso: -16 }, PLANK),
  halo: facing('kettlebell', front([20, -140], { short: { fore: 0.8 } }), front([-70, 200]), { oneHand: true }),
  // Pulling
  'pull-up': of('pull-up'),
  'chin-up': of('chin-up'),
  climb: side('none', { torso: -84, arm: [-80, -84], farArm: [-20, -100], leg: [10, 100], farLeg: [70, 110], foot: -10 }, { torso: -80, arm: [10, -96], farArm: [-70, -88], leg: [40, 120], farLeg: [10, 104], foot: -10 }, { hold: 'hands', props: [wall(150)] }),
  pulldown: of('lat-pulldown'),
  'pulldown-straight': side('none', { torso: -66, arm: [-24, -20], leg: [80, 96] }, { torso: -72, arm: [80, 72], leg: [80, 96] }, { cable: [176, -34] }),
  row: of('bent-over-barbell-row'),
  'row-one-arm': of('one-arm-dumbbell-row'),
  'row-flat': fixed('barbell', { hip: [78, 104], torso: 0, head: 4, arm: [90, 90], leg: [178, 178], foot: 178 }, { hip: [78, 104], torso: 0, head: 4, arm: [176, 92], leg: [178, 178], foot: 178 }, { props: [{ kind: 'bench', at: [20, 121], length: 130 }] }),
  'row-incline': fixed('dumbbell', { hip: [76, 118], torso: -38, head: -30, arm: [92, 90], leg: [118, 118], foot: 40 }, { hip: [76, 118], torso: -38, head: -30, arm: [184, 92], leg: [118, 118], foot: 40 }, { props: [{ kind: 'bench', at: [78, 138], length: 58, angle: -38 }] }),
  'row-incline-bar': fixed('barbell', { hip: [76, 118], torso: -38, head: -30, arm: [80, 80], leg: [118, 118], foot: 40 }, { hip: [76, 118], torso: -38, head: -30, arm: [168, 74], leg: [118, 118], foot: 40 }, { props: [{ kind: 'bench', at: [78, 138], length: 58, angle: -38 }] }),
  'row-machine': fixed('none', sit([4, 0], { torso: -84 }), sit([140, -6], { torso: -84 }), { props: [...seat, { kind: 'box', at: [104, 84], w: 6, h: 62 }] }),
  'row-seated': of('seated-cable-row'),
  'row-standing': side('none', { torso: -76, arm: [24, 12], leg: SOFT }, { torso: -88, arm: [132, -4], leg: SOFT }, { cable: [198, 96] }),
  'row-body': of('inverted-row'),
  renegade: fixed('dumbbell', PLANK, { ...PLANK, arm: [176, 88], farArm: [92, 92] }),
  deadlift: of('deadlift'),
  'rack-pull': side('barbell', { torso: -42, head: -48, arm: [92, 90], leg: [40, 110] }, stand([84, 80])),
  sumo: facing('barbell', front([96, 92], { torso: -90, leg: [28, 92], short: { thigh: 0.85, upper: 1 } }), front([92, 92], { leg: [66, 80] })),
  hinge: of('romanian-deadlift', { cable: [196, 176] }),
  'hinge-one': side('dumbbell', stand([90, 90], { farLeg: [96, 120] }), { torso: 6, head: 0, arm: [92, 92], leg: [80, 96], farLeg: [184, 184] }),
  'good-morning': side('barbell-back', stand([70, -60]), { torso: -18, head: -26, arm: [140, -10], leg: [70, 98] }),
  'back-extension': of('back-extension'),
  'reverse-hyper': fixed('none', { hip: [92, 104], torso: 0, head: 4, arm: [80, 20], leg: [84, 92], foot: 60 }, { hip: [92, 104], torso: 0, head: 4, arm: [80, 20], leg: [182, 182], foot: 150 }, { props: [{ kind: 'bench', at: [98, 121], length: 60 }] }),
  'back-machine': fixed('none', sit([80, 10], { torso: -62 }), sit([80, 10], { torso: -118 }), { props: seat }),
  superman: fixed('none', face([6, 2], [180, 180], { arm: [2, 0] }), face([-18, -20], [192, 194], { torso: -10, head: -14 })),
  'bird-dog': fixed('none', fours(), fours({ arm: [-12, -10], farArm: [90, 90], leg: [186, 184], farLeg: [90, 180] })),
  // Arms
  curl: of('barbell-curl', { cable: [170, 178] }),
  'curl-cable': side('none', stand([92, 72]), stand([84, -56]), { cable: [174, 178] }),
  'curl-cable-back': side('none', stand([128, 122]), stand([110, -40]), { cable: [8, 176] }),
  'curl-overhead': facing('none', front([-4, -4]), front([-4, -140]), { cable: [208, 0] }),
  preacher: fixed('barbell', sit([42, 40], { torso: -76 }), sit([42, -72], { torso: -76 }), { props: [...seat, { kind: 'bench', at: [102, 96], length: 34, angle: 42 }], cable: [186, 178] }),
  'spider-curl': fixed('dumbbell', { hip: [72, 116], torso: -44, head: -34, arm: [92, 88], leg: [118, 118], foot: 40 }, { hip: [72, 116], torso: -44, head: -34, arm: [88, -40], leg: [118, 118], foot: 40 }, { props: [{ kind: 'bench', at: [74, 136], length: 58, angle: -44 }] }),
  concentration: fixed('dumbbell', sit([84, 88], { torso: -54, head: -40, leg: [6, 92] }), sit([84, -56], { torso: -54, head: -40, leg: [6, 92] }), { props: seat }),
  'incline-curl': fixed('dumbbell', { hip: [100, 132], torso: -124, arm: [96, 92], leg: [4, 86] }, { hip: [100, 132], torso: -124, arm: [92, -50], leg: [4, 86] }, { props: [{ kind: 'bench', at: [98, 148], length: 28 }, { kind: 'bench', at: [86, 142], length: 62, angle: -124 }] }),
  'seated-curl': fixed('dumbbell', sit([92, 84]), sit([86, -56]), { props: chair }),
  'strap-curl': side('none', { torso: -112, arm: [-10, -8], leg: [66, 66], foot: -20 }, { torso: -104, arm: [-8, -150], leg: [74, 74], foot: -10 }, { props: [{ kind: 'cable', from: [176, -30] }] }),
  'wrist-curl': fixed('barbell', sit([64, 6], { torso: -70 }), sit([64, -6], { torso: -70 }), { props: seat }),
  'wrist-back': side('barbell', stand([98, 96]), stand([98, 118])),
  'wrist-roll': side('dumbbell', stand([4, 2]), stand([4, -4])),
  grip: facing('dumbbell', front([84, 88]), front([84, 88])),
  squeeze: side('none', stand([92, -20]), stand([92, -30])),
  'hang-hold': of('dead-hang'),
  pushdown: of('triceps-pushdown', { props: [], cable: [138, -36] }),
  'triceps-machine': fixed('none', sit([40, -50]), sit([44, 40]), { props: chair }),
  'triceps-overhead': of('overhead-dumbbell-triceps-extension', { cable: [40, 180] }),
  'overhead-cable': side('none', { torso: -62, arm: [-50, 196], leg: [66, 94], farLeg: [112, 124] }, { torso: -62, arm: [-46, -40], leg: [66, 94], farLeg: [112, 124] }, { cable: [4, 60] }),
  'triceps-lying': of('lying-triceps-extension', { cable: [4, 178] }),
  'triceps-incline': fixed('barbell', { hip: [104, 134], torso: -140, arm: [-88, 170], leg: [6, 84] }, { hip: [104, 134], torso: -140, arm: [-92, -90], leg: [6, 84] }, { props: incline }),
  'body-extension': fixed('none', { hip: [84, 118], torso: -42, arm: [40, 8], leg: [128, 128], foot: 50 }, { hip: [98, 142], torso: -20, head: -10, arm: [-26, 120], leg: [146, 146], foot: 60 }, { props: [{ kind: 'box', at: [140, 106], w: 8, h: 8 }] }),
  kickback: side('dumbbell', bent([182, 84]), bent([184, 180]), { cable: [196, 176] }),
  // Squats and lunges
  squat: of('barbell-back-squat'),
  'air-squat': side('none', stand([10, 4]), { torso: -58, head: -70, arm: [4, 0], leg: [-4, 116] }),
  'air-squat-db': side('dumbbell', stand([90, 90]), { torso: -58, head: -70, arm: [92, 90], leg: [-2, 114] }),
  'goblet-squat': of('goblet-squat'),
  'box-squat': side('barbell-back', stand([70, -60]), { torso: -54, head: -68, arm: [96, -40], leg: [2, 98] }, { props: [{ kind: 'box', at: [30, 150], w: 36, h: 34 }] }),
  'overhead-squat': side('barbell', stand([-96, -92]), { torso: -66, head: -78, arm: [-98, -92], leg: [-4, 114] }),
  'hack-squat': fixed('none', { hip: [74, 108], torso: -118, arm: [30, -60], leg: [52, 64], foot: 0 }, { hip: [84, 134], torso: -118, arm: [30, -60], leg: [-10, 98], foot: 0 }, { props: [{ kind: 'bench', at: [94, 156], length: 118, angle: -118 }] }),
  'squat-one': side('none', stand([10, 4], { farLeg: [60, 60] }), { torso: -54, head: -66, arm: [0, 0], leg: [2, 120], farLeg: [6, 2] }),
  'split-squat': side('dumbbell', { torso: -90, arm: [90, 90], leg: [64, 92], farLeg: [112, 118] }, { torso: -90, arm: [90, 90], leg: [6, 92], farLeg: [98, 172] }),
  bulgarian: of('bulgarian-split-squat'),
  lunge: of('dumbbell-lunge'),
  'lunge-side': facing('none', front([92, 200], { leg: [60, 66], short: { fore: 0.6 } }), { torso: -78, arm: [98, 200], farArm: [82, -20], leg: [14, 88], farLeg: [142, 142], short: { fore: 0.6 } }),
  'step-up': of('dumbbell-step-up'),
  'leg-press': of('leg-press'),
  'leg-press-seated': fixed('none', { hip: [70, 138], torso: -100, arm: [80, 40], leg: [-36, 46], foot: -70 }, { hip: [70, 138], torso: -100, arm: [80, 40], leg: [-6, 0], foot: -80 }, { props: [{ kind: 'bench', at: [52, 154], length: 34 }, { kind: 'box', at: [50, 82], w: 6, h: 72 }, { kind: 'box', at: [164, 90], w: 6, h: 94 }] }),
  'leg-extension': of('leg-extension'),
  sissy: side('none', stand([20, 10], { foot: 30 }), { torso: -126, arm: [20, 10], leg: [54, 150], foot: 40 }),
  'reverse-nordic': fixed('none', { hip: [92, 138], torso: -90, arm: [40, -20], leg: [90, 180], foot: 180 }, { hip: [74, 148], torso: -144, arm: [40, -20], leg: [52, 180], foot: 180 }),
  // Hamstrings, glutes, hips
  'lying-curl': fixed('none', { hip: [92, 128], torso: 0, head: 4, arm: [70, 20], leg: [180, 180], foot: 150 }, { hip: [92, 128], torso: 0, head: 4, arm: [70, 20], leg: [180, -62], foot: -120 }, { props: [{ kind: 'bench', at: [40, 145], length: 110 }] }),
  'standing-curl': side('none', { torso: -80, arm: [50, 20], leg: [90, 90], farLeg: [92, 100] }, { torso: -80, arm: [50, 20], leg: [90, 90], farLeg: [94, 196] }),
  nordic: fixed('none', { hip: [70, 138], torso: -90, arm: [60, -30], leg: [90, 180], foot: 180 }, { hip: [100, 156], torso: -34, arm: [30, -20], leg: [144, 180], foot: 180 }),
  'hip-thrust': of('barbell-hip-thrust'),
  bridge: of('glute-bridge'),
  'glute-kick': fixed('none', fours(), fours({ leg: [180, -96], farLeg: [90, 180], foot: -170 })),
  'kick-standing': side('none', { torso: -70, arm: [30, 10], leg: [92, 92], farLeg: [80, 96] }, { torso: -66, arm: [30, 10], leg: [92, 92], farLeg: [142, 146] }),
  'pull-through': side('none', { torso: -22, head: -30, arm: [122, 128], leg: [62, 104] }, stand([72, 80]), { cable: [2, 176] }),
  abduction: facing('none', front([60, 120], { leg: [88, 90] }), front([60, 120], { leg: [54, 56], farLeg: [92, 90] }), { props: [{ kind: 'cable', from: [4, 180], to: 'foot' }] }),
  'adduction-standing': facing('none', front([60, 120], { leg: [58, 60], farLeg: [92, 90] }), front([60, 120], { leg: [100, 98], farLeg: [92, 90] }), { props: [{ kind: 'cable', from: [206, 180], to: 'foot' }] }),
  'side-step': facing('none', front([60, 130], { leg: [78, 88] }), front([60, 130], { leg: [52, 62] })),
  'abduction-seated': facing('none', frontSit([70, 100], { leg: [84, 90] }), frontSit([70, 100], { leg: [22, 84], short: { thigh: 0.75 } }), { hold: 'hip', props: [{ kind: 'box', at: [78, 144], w: 44, h: 8 }] }),
  adduction: facing('none', frontSit([70, 100], { leg: [22, 84], short: { thigh: 0.75 } }), frontSit([70, 100], { leg: [84, 90] }), { hold: 'hip', props: [{ kind: 'box', at: [78, 144], w: 44, h: 8 }] }),
  'side-leg': facing('none', { hip: [112, 170], torso: 180, arm: [150, 60], farArm: [180, 180], leg: [2, 2], farLeg: [0, 0], foot: -20 }, { hip: [112, 170], torso: 180, arm: [150, 60], farArm: [180, 180], leg: [-40, -40], farLeg: [0, 0], foot: -60 }, { hold: 'hip' }),
  // Calves
  'calf-raise': fixed('none', { hip: [94, 84], ...stand([60, 0]), foot: 20 }, { hip: [94, 72], ...stand([60, 0]), foot: 54 }, { props: step }),
  'calf-press': fixed('none', { hip: [70, 146], torso: -140, arm: [70, 30], leg: [-20, -20], foot: -96 }, { hip: [70, 146], torso: -140, arm: [70, 30], leg: [-20, -20], foot: -50 }, { props: [{ kind: 'bench', at: [80, 158], length: 60, angle: -140 }, { kind: 'box', at: [156, 60], w: 6, h: 124 }] }),
  'donkey-calf': fixed('none', { hip: [84, 86], torso: -6, head: 0, arm: [70, 40], leg: LEGS, foot: 20 }, { hip: [84, 74], torso: -6, head: 0, arm: [70, 40], leg: LEGS, foot: 54 }, { props: [{ kind: 'box', at: [74, 172], w: 40, h: 12 }] }),
  'seated-calf': of('seated-calf-raise', { gear: 'none' }),
  tibialis: fixed('none', { hip: [70, 98], torso: -92, arm: [94, 90], leg: [78, 78], foot: 0 }, { hip: [70, 98], torso: -92, arm: [94, 90], leg: [78, 78], foot: -48 }, { props: [wall(50)] }),
  'tibialis-seated': fixed('none', sit([100, 40], { leg: [0, 40], foot: 10 }), sit([100, 40], { leg: [0, 40], foot: -50 }), { props: seat }),
  // Jumps, sled, whole body
  'squat-jump': fixed('none', { hip: [90, 128], torso: -50, head: -60, arm: [140, 150], leg: [2, 118] }, { hip: [96, 62], torso: -88, arm: [-80, -84], leg: [92, 94], foot: 60 }),
  'box-jump': fixed('none', { hip: [40, 128], torso: -50, head: -60, arm: [140, 150], leg: [2, 118] }, { hip: [114, 80], torso: -62, arm: [10, 0], leg: [4, 112] }, { props: [{ kind: 'box', at: [98, 138], w: 66, h: 46 }] }),
  sled: fixed('none', { hip: [72, 114], torso: -34, head: -40, arm: [20, 10], leg: [30, 116], farLeg: [122, 134], foot: 20 }, { hip: [72, 114], torso: -34, head: -40, arm: [20, 10], leg: [122, 134], farLeg: [30, 116], foot: 40 }, { props: [{ kind: 'box', at: [160, 90], w: 5, h: 86 }, { kind: 'box', at: [150, 176], w: 40, h: 6 }] }),
  'sled-pull': side('none', { torso: -112, arm: [20, 14], leg: [40, 92], farLeg: [80, 120] }, { torso: -112, arm: [20, 14], leg: [80, 120], farLeg: [40, 92] }, { props: [{ kind: 'cable', from: [196, 168] }, { kind: 'box', at: [176, 168], w: 24, h: 14 }] }),
  swing: of('kettlebell-swing', { gear: 'kettlebell' }),
  'swing-high': side('kettlebell', { torso: -24, head: -34, arm: [118, 124], leg: [46, 112] }, stand([-84, -88])),
  clean: side('barbell', { torso: -40, head: -50, arm: [94, 94], leg: [10, 116] }, { torso: -86, arm: [10, 212], leg: [72, 104] }),
  'hang-clean': side('barbell', { torso: -42, head: -50, arm: [94, 92], leg: [54, 108] }, { torso: -86, arm: [10, 212], leg: [72, 104] }),
  'clean-squat': side('barbell', { torso: -40, head: -50, arm: [94, 94], leg: [10, 116] }, { torso: -72, head: -84, arm: [4, 204], leg: [-4, 112] }),
  'clean-jerk': side('barbell', { torso: -40, head: -50, arm: [94, 94], leg: [10, 116] }, stand([-86, -90])),
  'clean-press-db': side('dumbbell', { torso: -34, head: -44, arm: [94, 94], leg: [14, 116] }, stand([-86, -90])),
  'high-pull': side('barbell', { torso: -40, head: -50, arm: [94, 94], leg: [10, 116] }, stand([176, 40], { foot: 40 })),
  snatch: side('barbell', { torso: -36, head: -46, arm: [94, 94], leg: [6, 116] }, { torso: -84, arm: [-92, -90], leg: [70, 104] }),
  'snatch-one': side('dumbbell', { torso: -36, head: -46, arm: [90, 92], farArm: [110, 60], leg: [10, 116] }, stand([-90, -90], { farArm: [100, 84] })),
  thruster: side('barbell', { torso: -72, head: -82, arm: [20, 236], leg: [-2, 112] }, stand([-86, -90])),
  'get-up': fixed('kettlebell', back([-90, -90], BENT_KNEES, { farArm: [30, 20] }), { hip: [92, 138], torso: -86, arm: [-90, -90], farArm: [96, 90], leg: [90, 180], farLeg: [0, 90], foot: 180 }),
  burpee: fixed('none', PLANK, { hip: [98, 66], torso: -88, arm: [-84, -86], leg: [92, 96], foot: 60 }),
  slam: side('none', stand([-90, -92]), { torso: -26, head: -30, arm: [70, 80], leg: [40, 112] }, { props: [{ kind: 'box', at: [146, 164], w: 20, h: 20 }] }),
  ropes: side('none', { torso: -60, head: -66, arm: [80, 10], farArm: [30, -20], leg: [40, 114] }, { torso: -60, head: -66, arm: [30, -20], farArm: [80, 10], leg: [40, 114] }, { props: [{ kind: 'cable', from: [204, 176] }, { kind: 'cable', from: [204, 176], to: 'far' }] }),
  carry: of('farmers-carry'),
  'carry-one': facing('dumbbell', front([86, 90], { leg: [82, 90] }), front([86, 90], { leg: [86, 90], farLeg: [100, 96] }), { oneHand: true }),
  'carry-overhead': facing('dumbbell', front([-84, -90], { farArm: [98, 92] }), front([-84, -90], { farArm: [98, 92], farLeg: [100, 96] }), { oneHand: true }),
  'carry-rack': side('kettlebell', { torso: -90, arm: [70, -76], leg: [74, 88], farLeg: [104, 126] }, { torso: -90, arm: [70, -76], leg: [96, 118], farLeg: [66, 84], foot: 40 }),
  'carry-back': side('barbell-back', { torso: -86, arm: [70, -60], leg: [74, 88], farLeg: [104, 126] }, { torso: -86, arm: [70, -60], leg: [96, 118], farLeg: [66, 84], foot: 40 }),
  crawl: fixed('none', fours({ hip: [74, 130], torso: -5, arm: [70, 80], farArm: [106, 100], leg: [70, 160], farLeg: [104, 176] }), fours({ hip: [74, 130], torso: -5, arm: [106, 100], farArm: [70, 80], leg: [104, 176], farLeg: [70, 160] })),
  crab: fixed('none', { hip: [104, 148], torso: 214, arm: [98, 94], leg: [-36, 74] }, { hip: [104, 144], torso: 210, arm: [84, 90], leg: [-24, 90] }),
  // Core
  crunch: of('crunch', { gear: 'plate' }),
  'crunch-cable': fixed('none', { hip: [80, 138], torso: -72, arm: [-60, 230], leg: [90, 180], foot: 180 }, { hip: [80, 138], torso: -8, head: 40, arm: [-20, 200], leg: [90, 180], foot: 180 }, { cable: [140, -34] }),
  'crunch-machine': fixed('none', sit([-40, 200]), sit([-10, 220], { torso: -56, head: -30 }), { props: chair }),
  'reverse-crunch': fixed('none', back([4, 2], [-84, 10]), back([4, 2], [-122, -30], { hip: [104, 162], torso: 170, head: 180 })),
  bicycle: fixed('none', back([-110, 160], [-60, 4], { torso: -154, head: -140, farLeg: [-8, -8] }), back([-110, 160], [-8, -8], { torso: -154, head: -140, farLeg: [-120, 0] })),
  'sit-up': fixed('plate', back([-60, 150], BENT_KNEES), back([20, -70], BENT_KNEES, { torso: -98 })),
  'v-up': fixed('none', back([182, 180], [2, 2]), back([-20, -20], [-52, -50], { torso: -136 })),
  'lying-leg-raise': fixed('none', back([6, 2], [2, 0]), back([6, 2], [-86, -88], { foot: -40 })),
  'hanging-knee': side('none', { torso: -90, arm: [-88, -86], leg: [88, 94], foot: 60 }, { torso: -86, arm: [-88, -86], leg: [-14, 92], foot: 40 }, { hold: 'hands' }),
  'toes-to-bar': side('none', { torso: -90, arm: [-88, -86], leg: [88, 94], foot: 60 }, { torso: -118, arm: [-66, -72], leg: [-72, -70], foot: -40 }, { hold: 'hands' }),
  captain: fixed('none', { hip: [86, 98], torso: -90, arm: [90, 0], leg: [88, 92], foot: 50 }, { hip: [86, 98], torso: -90, arm: [90, 0], leg: [-4, 0], foot: -40 }, { props: [{ kind: 'box', at: [66, 30], w: 6, h: 154 }, { kind: 'box', at: [84, 82], w: 44, h: 5 }] }),
  'knee-raise': side('none', stand([92, 88], { farLeg: [92, 92] }), stand([92, 88], { farLeg: [-6, 92] })),
  'dragon-flag': fixed('none', { hip: [92, 82], torso: 128, head: 170, arm: [-160, 110], leg: [-52, -52], foot: -20 }, { hip: [98, 128], torso: 168, head: 180, arm: [-170, 120], leg: [-10, -10], foot: 20 }, { props: [{ kind: 'bench', at: [20, 153], length: 92 }] }),
  plank: of('plank'),
  'high-plank': fixed('none', PLANK, { ...PLANK, farArm: [140, 20] }),
  'side-plank': facing('none', { hip: [98, 164], torso: -16, arm: [90, 90], farArm: [-100, -96], leg: [166, 166], farLeg: [166, 166], foot: 180, short: { fore: 0.2 } }, { hip: [98, 152], torso: -12, arm: [90, 90], farArm: [-100, -96], leg: [162, 162], farLeg: [162, 162], foot: 180, short: { fore: 0.2 } }, { hold: 'hip' }),
  'reverse-plank': still({ hip: [102, 142], torso: 202, head: 206, arm: [92, 92], leg: [20, 20], foot: -10 }),
  bear: still(fours({ hip: [76, 126], torso: 0, leg: [76, 162], foot: 90 })),
  pike: fixed('none', PLANK, { hip: [98, 96], torso: 34, head: 46, arm: [64, 62], leg: [120, 122], foot: 90 }, { props: [{ kind: 'cable', from: [30, -30], to: 'foot' }] }),
  climber: fixed('none', PLANK, { ...PLANK, leg: [44, 160], farLeg: [159, 159] }),
  'russian-twist': facing('none', { hip: [100, 160], torso: -90, arm: [120, 150], farArm: [100, 150], leg: [70, 92], short: { thigh: 0.5, shin: 0.5, upper: 0.9 } }, { hip: [100, 160], torso: -90, arm: [80, 30], farArm: [60, 30], leg: [70, 92], short: { thigh: 0.5, shin: 0.5, upper: 0.9 } }, { hold: 'hip', oneHand: true }),
  'torso-machine': facing('none', frontSit([20, -96], { torso: -90, farLeg: [150, 96], leg: [100, 90] }), frontSit([20, -96], { farLeg: [80, 90], leg: [30, 84] }), { hold: 'hip', props: [{ kind: 'box', at: [78, 144], w: 44, h: 8 }] }),
  chop: facing('none', front([-46, -44], { farArm: [-20, -42] }), front([120, 128], { farArm: [104, 120] }), { oneHand: true, cable: [206, -34] }),
  'chop-low': facing('none', front([58, 56], { farArm: [40, 44] }), front([-128, -132], { farArm: [-110, -120] }), { oneHand: true, cable: [206, 176] }),
  'landmine-twist': facing('none', front([-60, -110], { farArm: [-120, -70] }), front([30, 40], { farArm: [40, 24] }), { props: [{ kind: 'cable', from: [100, 180] }] }),
  'anti-rotation': facing('none', front([70, 190], { short: { fore: 0.7 } }), front([110, 100], { farArm: [70, 80], short: { upper: 0.5, fore: 0.4 } }), { oneHand: true, cable: [206, 78] }),
  rollout: fixed('barbell', { hip: [76, 132], torso: -20, arm: [70, 80], leg: [84, 180], foot: 180 }, { hip: [92, 154], torso: -4, arm: [14, 18], leg: [142, 180], foot: 180 }),
  fallout: fixed('none', { hip: [62, 99], torso: -70, arm: [60, 60], leg: [106, 106], foot: 30 }, { hip: [91, 114], torso: -52, arm: [-20, -20], leg: [128, 128], foot: 40 }, { props: [{ kind: 'cable', from: [176, -30] }] }),
  'dead-bug': fixed('none', back([-90, -90], [-88, 4]), back([188, 184], [-88, 4], { farArm: [-90, -90], farLeg: [-8, -6] })),
  'side-bend': facing('dumbbell', front([86, 90], { farArm: [160, -20] }), front([80, 88], { torso: -66, farArm: [160, -20], leg: [86, 90], farLeg: [98, 91] }), { oneHand: true }),
  hollow: still(back([196, 192], [-14, -12], { torso: 190, head: 196 })),
  'l-sit': still({ hip: [84, 128], torso: -90, arm: [88, 90], leg: [0, 0], foot: -40 }, { props: [{ kind: 'box', at: [76, 138], w: 22, h: 5 }, { kind: 'box', at: [84, 142], w: 5, h: 42 }] }),
  // Neck
  'neck-front': fixed('none', lie([20, 10], { head: 150 }), lie([20, 10], { head: 214 }), { props: flatBench }),
  'neck-back': fixed('none', { hip: [72, 126], torso: 0, head: 42, arm: [80, 60], leg: [178, 178], foot: 150 }, { hip: [72, 126], torso: 0, head: -28, arm: [80, 60], leg: [178, 178], foot: 150 }, { props: [{ kind: 'bench', at: [20, 143], length: 96 }] }),
  'neck-machine': fixed('none', sit([80, 20], { head: -50 }), sit([80, 20], { head: -118 }), { props: seat }),
  // Cardio
  run: of('running'),
  walk: of('walking'),
  bike: of('indoor-cycling'),
  'bike-recumbent': fixed('none', { hip: [62, 134], torso: -112, arm: [60, 10], leg: [-24, 40], farLeg: [2, 14], foot: -50 }, { hip: [62, 134], torso: -112, arm: [60, 10], leg: [2, 14], farLeg: [-24, 40], foot: -50 }, { props: [{ kind: 'bench', at: [46, 150], length: 30 }, { kind: 'box', at: [140, 126], w: 20, h: 20 }] }),
  elliptical: fixed('none', { hip: [94, 88], torso: -84, arm: [30, -20], farArm: [120, 10], leg: [60, 100], farLeg: [112, 118], foot: 10 }, { hip: [94, 88], torso: -84, arm: [120, 10], farArm: [30, -20], leg: [112, 118], farLeg: [60, 100], foot: 20 }, { props: [{ kind: 'box', at: [152, 40], w: 5, h: 144 }] }),
  ski: side('none', { torso: -82, arm: [-60, -70], leg: [84, 94] }, { torso: -40, head: -46, arm: [130, 150], leg: [52, 110] }, { props: [wall(176)] }),
  swim: facing('none', { hip: [92, 100], torso: 0, arm: [6, 2], farArm: [150, 170], leg: [178, 176], farLeg: [184, 188] }, { hip: [92, 100], torso: 0, arm: [210, 190], farArm: [-6, -2], leg: [184, 188], farLeg: [178, 176] }, { view: 'above', hold: 'hip' }),
  skate: side('none', { torso: -44, head: -54, arm: [130, 150], farArm: [40, 10], leg: [20, 104], farLeg: [130, 140] }, { torso: -44, head: -54, arm: [40, 10], farArm: [130, 150], leg: [30, 108], farLeg: [100, 170] }),
  kayak: fixed('none', { hip: [92, 162], torso: -84, arm: [40, 0], farArm: [-10, -30], leg: [-14, 20], foot: -60 }, { hip: [92, 162], torso: -92, arm: [120, 10], farArm: [-20, 0], leg: [-14, 20], foot: -60 }, { props: [{ kind: 'box', at: [20, 174], w: 164, h: 10 }] }),
  stairs: of('stair-climber'),
  'jumping-jack': facing('none', front([84, 88]), front([-52, -62], { leg: [58, 60] })),
  'high-knees': fixed('none', { hip: [94, 92], torso: -88, arm: [120, 10], farArm: [60, -50], leg: [-4, 96], farLeg: LEGS }, { hip: [94, 92], torso: -88, arm: [60, -50], farArm: [120, 10], leg: LEGS, farLeg: [-4, 96] }),
  boxing: side('none', { torso: -82, arm: [70, -70], farArm: [60, -76], leg: [70, 96], farLeg: [106, 118] }, { torso: -78, arm: [-2, -2], farArm: [60, -76], leg: [70, 96], farLeg: [106, 118] }),
  // Mobility
  cat: fixed('none', fours({ torso: -9, head: -40 }), fours({ torso: -14, head: 60 })),
  child: still({ hip: [66, 160], torso: 10, head: 16, arm: [14, 4], leg: [28, 180], foot: 180 }),
  'world-stretch': side('none', { torso: -30, arm: [80, 84], leg: [2, 100], farLeg: [150, 160], foot: 0 }, { torso: -34, arm: [-90, -90], farArm: [80, 84], leg: [2, 100], farLeg: [150, 160], foot: 0 }),
  'down-dog': still({ hip: [92, 92], torso: 40, head: 46, arm: [42, 42], leg: [116, 112], foot: 50 }),
  cobra: fixed('none', face([200, 80], [180, 180]), face([84, 78], [180, 180], { torso: -48, head: -70 })),
  'ham-stretch': side('none', stand([90, 88], { farLeg: [60, 60] }), { torso: -36, head: -40, arm: [80, 80], leg: [96, 92], farLeg: [52, 52], foot: 0 }),
  'seated-bend': fixed('none', { hip: [70, 171], torso: -86, arm: [30, 10], leg: [0, 0], foot: -84 }, { hip: [70, 171], torso: -34, head: -20, arm: [20, 10], leg: [0, 0], foot: -84 }),
  'quad-stretch': fixed('none', { hip: [94, 95], ...stand([90, 90]) }, { hip: [94, 95], ...stand([116, 100], { leg: [98, 226], farLeg: LEGS, farArm: [20, 0], foot: 200 }) }),
  'hip-flexor': fixed('none', { hip: [92, 140], torso: -90, arm: [80, 40], leg: [2, 92], farLeg: [92, 180], foot: 0 }, { hip: [106, 146], torso: -92, arm: [80, 40], leg: [-6, 106], farLeg: [122, 180], foot: 0 }),
  pigeon: still({ hip: [92, 166], torso: -70, arm: [70, 80], leg: [20, 176], farLeg: [174, 178], foot: 180 }),
  butterfly: still(front([70, 120], { hip: [100, 166], leg: [10, 164], short: { thigh: 0.9, shin: 0.9 } }), { view: 'front' }),
  'calf-stretch': still({ hip: [92, 104], torso: -66, arm: [-4, -6], leg: [118, 118], farLeg: [34, 104], foot: 10 }, { props: [wall(170)] }),
  'door-stretch': facing('none', front([-4, -88]), front([-10, -92], { leg: [80, 90] }), { props: [{ kind: 'box', at: [152, -20], w: 8, h: 204 }, { kind: 'box', at: [40, -20], w: 8, h: 204 }] }),
  'cross-body': facing('none', front([84, 88]), front([170, 176], { farArm: [40, -30] })),
  'triceps-stretch': facing('none', front([84, 88]), front([-100, 110], { farArm: [-80, -10] })),
  'neck-stretch': facing('none', front([84, 88]), front([84, 88], { head: -60 })),
  'pass-through': side('none', stand([84, 84]), stand([-100, -100])),
  roll: fixed('none', face([80, 0], [180, 180], { hip: [92, 158], torso: -8 }), face([70, 0], [180, 180], { hip: [104, 158], torso: -8 }), { props: [{ kind: 'box', at: [62, 166], w: 18, h: 18 }] }),
  warrior: facing('none', front([0, 0], { leg: [66, 70] }), front([0, 0], { leg: [20, 90], farLeg: [138, 138] })),
  windmill: facing('kettlebell', front([-88, -90], { leg: [70, 76] }), { torso: -150, arm: [-90, -90], farArm: [92, 92], leg: [70, 76], farLeg: [108, 104] }, { oneHand: true }),
  'stand-hold': side('none', stand([80, 110]), stand([80, 110])),
  // One of a kind
  'clean-rack-one': side('kettlebell', { torso: -24, head: -34, arm: [118, 124], leg: [46, 112] }, stand([72, -80])),
  flutter: fixed('none', back([6, 2], [-6, -4], { farLeg: [-28, -26] }), back([6, 2], [-28, -26], { farLeg: [-6, -4] })),
  'lying-knee': fixed('none', back([6, 2], [-6, -4]), back([6, 2], [-112, 6])),
  'tuck-jump': fixed('none', { hip: [90, 128], torso: -50, head: -60, arm: [140, 150], leg: [2, 118] }, { hip: [92, 84], torso: -80, arm: [40, 60], leg: [-34, 100], foot: 40 }),
  clam: facing('none', { hip: [104, 172], torso: 180, arm: [150, 60], farArm: [180, 180], leg: [24, 160], farLeg: [24, 160], foot: 170 }, { hip: [104, 172], torso: 180, arm: [150, 60], farArm: [180, 180], leg: [-50, 116], farLeg: [24, 160], foot: 170 }, { hold: 'hip' }),
  hydrant: fixed('none', fours(), fours({ leg: [176, 92], farLeg: [90, 180], foot: 100 })),
  'crunch-weighted': fixed('plate', back([-20, -150], BENT_KNEES), back([4, -120], BENT_KNEES, { torso: -152, head: -138 })),
  'leg-press-vertical': fixed('none', back([10, 4], [-104, -20], { foot: -100 }), back([10, 4], [-86, -88], { foot: -10 }), { props: [{ kind: 'box', at: [80, 62], w: 5, h: 122 }, { kind: 'box', at: [160, 62], w: 5, h: 122 }] }),
  'y-raise': fixed('dumbbell', { hip: [76, 118], torso: -38, head: -30, arm: [92, 90], leg: [118, 118], foot: 40 }, { hip: [76, 118], torso: -38, head: -30, arm: [-30, -32], leg: [118, 118], foot: 40 }, { props: [{ kind: 'bench', at: [78, 138], length: 58, angle: -38 }] }),
  'good-morning-seated': fixed('barbell-back', sit([70, -60]), sit([120, -30], { torso: -30, head: -38 }), { props: seat }),
} satisfies Record<string, Sketch>;

export type PoseName = keyof typeof poses;
