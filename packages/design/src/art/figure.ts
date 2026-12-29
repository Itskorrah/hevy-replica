/**
 * The exercise figure: a jointed mannequin posed with angles, so 420 exercises need pose data, not 840 drawings.
 * Angles are absolute, in degrees: 0 points forward (right), 90 down, 180 backward, -90 up.
 * The floor is at y = 184. The figure is moved so that its feet stand on the floor or its hands hold the bar,
 * so a pose needs only angles.
 */
import { circle, limb, rect, type P } from './path.ts';

/** x, y, width, height of the drawing area. The space above is for overhead lifts. */
export const FIGURE_BOX = [-14, -40, 228, 228] as const;
export const FLOOR = 184;

export interface Pose {
  /** Only needed when neither feet nor hands are the fixed point. */
  hip?: P;
  /** Direction from the hips to the shoulders. */
  torso: number;
  head?: number;
  /** Shoulder to elbow, elbow to hand. */
  arm: [number, number];
  /** Hip to knee, knee to ankle. */
  leg: [number, number];
  foot?: number;
  /** The far limbs, when they differ from the near ones. */
  farArm?: [number, number];
  farLeg?: [number, number];
  /** Lengths of a limb that points towards the viewer, as a share: 1 when left out. */
  short?: { upper?: number; fore?: number; thigh?: number; shin?: number };
}
export type Part = 'thigh-front' | 'thigh-back' | 'glute' | 'calf' | 'chest' | 'back' | 'belly' | 'lower-back' | 'shoulder' | 'arm-front' | 'arm-back' | 'forearm'
  | 'traps' | 'neck' | 'side' | 'thigh-in' | 'hip-out';
export type Gear = 'barbell' | 'barbell-back' | 'dumbbell' | 'kettlebell' | 'plate' | 'none';
export type Prop = { kind: 'bench'; at: P; length: number; angle?: number } | { kind: 'cable'; from: P; /** To the other hand, or to the ankle. */ to?: 'far' | 'foot' } | { kind: 'box'; at: P; w: number; h: number };

export interface FigureSpec {
  start: Pose; end: Pose; gear: Gear; works: Part[]; props?: Prop[]; hold?: 'feet' | 'hands' | 'hip';
  /**
   * Seen from the side when left out. From the front the near limbs are those on the right of the drawing, and the others
   * mirror them unless they are given. `above` is the front view of someone lying down: there is no floor line.
   */
  view?: 'front' | 'above';
  /** The weight is in one hand only. */
  oneHand?: boolean;
}
export interface FigureArt { far: string[]; near: string[]; work: string[]; gear: string[]; hubs: string[]; props: string[] }

const L = { torso: 50, neck: 19, head: 11.5, upper: 30, fore: 28, thigh: 42, shin: 42, foot: 15 };
const step = (from: P, angle: number, len: number): P => {
  const a = (angle * Math.PI) / 180;
  return [from[0] + Math.cos(a) * len, from[1] + Math.sin(a) * len];
};
const mix = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

const STAND: P = [94, FLOOR - 4.6];
const HANG: P = [104, 14];

export function joints(p: Pose, hold: FigureSpec['hold'] = 'feet') {
  if (hold === 'hip') return reach(p, p.hip ?? [98, 96]);
  const j = reach(p, [0, 0]);
  const [from, to] = hold === 'feet' ? [j.ankle, STAND] : [j.hand, HANG];
  return reach(p, [to[0] - from[0], to[1] - from[1]]);
}

function reach(p: Pose, hip: P) {
  const shoulder = step(hip, p.torso, L.torso);
  const elbow = step(shoulder, p.arm[0], L.upper * (p.short?.upper ?? 1));
  const knee = step(hip, p.leg[0], L.thigh * (p.short?.thigh ?? 1));
  const ankle = step(knee, p.leg[1], L.shin * (p.short?.shin ?? 1));
  return {
    hip, shoulder, elbow, hand: step(elbow, p.arm[1], L.fore * (p.short?.fore ?? 1)), knee, ankle,
    toe: step(ankle, p.foot ?? 0, L.foot), head: step(shoulder, p.head ?? p.torso, L.neck + 4),
  };
}

export function figureArt(spec: FigureSpec, pose: Pose): FigureArt {
  if (spec.view) return frontArt(spec, pose);
  const j = joints(pose, spec.hold);
  // The far limbs share this body, wherever it was moved to.
  const far = reach({ ...pose, arm: pose.farArm ?? pose.arm, leg: pose.farLeg ?? pose.leg }, j.hip);
  const arm = (k: typeof j) => [limb(k.shoulder, k.elbow, 8, 6.2), limb(k.elbow, k.hand, 6.2, 4.6)];
  const leg = (k: typeof j) => [limb(k.hip, k.knee, 12, 8.4), limb(k.knee, k.ankle, 8.4, 5.2), limb(k.ankle, k.toe, 4.6, 3.4)];
  // "Front" of the body is clockwise from the direction hip to shoulder.
  const off = (at: P, along: number, d: number): P => step(at, along + 90, d);
  const thigh = pose.leg[0];
  const shin = pose.leg[1];
  const upper = pose.arm[0];
  const t = pose.torso;
  const between = (a: P, b: P, from: number, to: number, side: number, along: number, ra: number, rb: number) =>
    limb(off(mix(a, b, from), along, side), off(mix(a, b, to), along, side), ra, rb);
  const parts: Record<Part, () => string> = {
    'thigh-front': () => between(j.hip, j.knee, 0.22, 0.86, -4.2, thigh, 6.4, 4),
    'thigh-back': () => between(j.hip, j.knee, 0.25, 0.86, 4.4, thigh, 6, 3.8),
    glute: () => circle(off(j.hip, t, -5), 8.6),
    calf: () => between(j.knee, j.ankle, 0.12, 0.6, 3, shin, 4.8, 3),
    chest: () => between(j.hip, j.shoulder, 0.68, 0.94, 5.4, t, 5.4, 6),
    back: () => between(j.hip, j.shoulder, 0.5, 0.95, -5, t, 5, 6.4),
    belly: () => between(j.hip, j.shoulder, 0.12, 0.56, 5.2, t, 4.6, 4.8),
    'lower-back': () => between(j.hip, j.shoulder, 0.1, 0.45, -5.4, t, 4.6, 4.6),
    shoulder: () => circle(j.shoulder, 7.4),
    'arm-front': () => between(j.shoulder, j.elbow, 0.28, 0.86, -2.6, upper, 4, 3),
    'arm-back': () => between(j.shoulder, j.elbow, 0.2, 0.86, 2.6, upper, 4.2, 3),
    forearm: () => between(j.elbow, j.hand, 0.1, 0.65, 0, pose.arm[1], 4.2, 3.2),
    traps: () => between(j.hip, j.shoulder, 0.8, 1.06, -4, t, 4.4, 5),
    neck: () => limb(mix(j.shoulder, j.head, 0.3), mix(j.shoulder, j.head, 0.6), 5.4, 4.8),
    side: () => between(j.hip, j.shoulder, 0.14, 0.55, 1, t, 5.6, 5.6),
    'thigh-in': () => between(j.hip, j.knee, 0.18, 0.7, 0, thigh, 6.4, 4.4),
    'hip-out': () => circle(off(j.hip, t, -1), 8),
  };
  const gear: string[] = [];
  const hubs: string[] = [];
  const plate = (at: P) => { gear.push(circle(at, 19)); hubs.push(circle(at, 4.4)); };
  if (spec.gear === 'barbell') plate(j.hand);
  if (spec.gear === 'barbell-back') plate(off(mix(j.hip, j.shoulder, 0.98), t, -9));
  if (spec.gear === 'plate') { gear.push(circle(j.hand, 14)); hubs.push(circle(j.hand, 3.4)); }
  if (spec.gear === 'dumbbell') { gear.push(circle(j.hand, 9)); hubs.push(circle(j.hand, 3)); }
  if (spec.gear === 'kettlebell') kettlebell(j.hand, pose.arm[1], gear, hubs);
  const props = drawProps(spec, { hand: j.hand, far: far.hand, foot: j.ankle });
  props.push(spec.hold === 'hands' ? circle(HANG, 4) : rect(8, FLOOR, 184, 2.4, 1));
  return {
    far: [...leg(far), ...arm(far)],
    near: [limb(j.hip, j.shoulder, 12.4, 12.8), limb(j.shoulder, step(j.shoulder, pose.head ?? pose.torso, L.neck - 5), 6, 5), circle(j.head, L.head), ...leg(j), ...arm(j)],
    work: spec.works.map((w) => parts[w]()),
    gear, hubs, props,
  };
}

/** Hangs from the hand in the direction of the forearm. */
function kettlebell(hand: P, angle: number, gear: string[], hubs: string[]): void {
  // Held up, it rests against the forearm.
  const bell: P = Math.sin((angle * Math.PI) / 180) < -0.3 ? [hand[0] + 7, hand[1] + 9] : step(hand, angle, 11);
  gear.push(circle(hand, 5.5), circle(bell, 9.5));
  hubs.push(circle(hand, 2.6));
}

function drawProps(spec: FigureSpec, at: { hand: P; far: P; foot: P }): string[] {
  return (spec.props ?? []).flatMap((p): string[] => {
    if (p.kind === 'bench') {
      const end = step(p.at, p.angle ?? 0, p.length);
      const legs = [mix(p.at, end, 0.14), mix(p.at, end, 0.86)];
      return [limb(p.at, end, 4, 4), ...legs.map((q) => rect(q[0] - 2, q[1], 4, Math.max(0, FLOOR - q[1])))];
    }
    if (p.kind === 'box') return [rect(p.at[0], p.at[1], p.w, p.h, 2)];
    return [limb(p.from, at[p.to ?? 'hand'], 1, 1)];
  });
}

/** Half the width of the shoulders and of the hips, from the front. */
const WIDE = { shoulder: 16, hip: 8 };
const MIDDLE = 100;

/** The same mannequin from the front: both sides of the body show, so raises, flies and side bends can be read. */
function frontArt(spec: FigureSpec, pose: Pose): FigureArt {
  const t = pose.torso;
  const mirror = ([a, b]: [number, number]): [number, number] => [2 * t - a, 2 * t - b];
  const limbs = (hip: P) => {
    const top = step(hip, t, L.torso);
    const side = (s: 1 | -1, arm: [number, number], leg: [number, number], foot: number) => {
      const shoulder = step(top, t + 90 * s, WIDE.shoulder);
      const hipJoint = step(hip, t + 90 * s, WIDE.hip);
      const elbow = step(shoulder, arm[0], L.upper * (pose.short?.upper ?? 1));
      const knee = step(hipJoint, leg[0], L.thigh * (pose.short?.thigh ?? 1));
      const ankle = step(knee, leg[1], L.shin * (pose.short?.shin ?? 1));
      return { shoulder, hip: hipJoint, elbow, hand: step(elbow, arm[1], L.fore * (pose.short?.fore ?? 1)), knee, ankle, toe: step(ankle, foot, 7), arm, leg };
    };
    const foot = pose.foot ?? 50;
    return { top, right: side(1, pose.arm, pose.leg, foot), left: side(-1, pose.farArm ?? mirror(pose.arm), pose.farLeg ?? mirror(pose.leg), 2 * t - foot) };
  };
  const at = (hip: P): P => {
    const j = limbs(hip);
    if (spec.hold === 'hands') return [hip[0], hip[1] + HANG[1] - Math.min(j.right.hand[1], j.left.hand[1])];
    return [hip[0], hip[1] + STAND[1] - Math.max(j.right.ankle[1], j.left.ankle[1])];
  };
  const hip = spec.hold === 'hip' ? pose.hip ?? [MIDDLE, 96] : at([MIDDLE, 96]);
  const { top, right, left } = limbs(hip);
  const both = [right, left];
  const head = step(top, pose.head ?? t, L.neck + 6);
  const along = (from: number, to: number, aside: number, ra: number, rb: number, asideTo = aside): string[] =>
    [1, -1].map((s) => limb(step(mix(hip, top, from), t + 90 * s, aside), step(mix(hip, top, to), t + 90 * s, asideTo), ra, rb));
  const on = (a: P, b: P, from: number, to: number, ra: number, rb: number) => limb(mix(a, b, from), mix(a, b, to), ra, rb);
  const inner = (s: 1 | -1, p: P, by: number) => step(p, t + 90 * s, -by);
  const parts: Record<Part, () => string[]> = {
    chest: () => along(0.76, 0.86, 6.6, 6, 6.6),
    back: () => along(0.42, 0.84, 9, 3.6, 5.4, 11),
    traps: () => both.map((k) => on(step(top, t, 7), k.shoulder, 0.1, 0.72, 4.4, 4)),
    neck: () => [limb(step(top, t, 6), step(top, t, 12), 5.4, 5.2)],
    belly: () => [on(hip, top, 0.12, 0.6, 6.4, 7)],
    side: () => along(0.14, 0.56, 9.6, 3.4, 3.8),
    'lower-back': () => [on(hip, top, 0.08, 0.4, 6, 5.4)],
    glute: () => along(0, 0.02, 6.6, 7.4, 7.4),
    'hip-out': () => both.map((k, i) => circle(inner(i ? -1 : 1, mix(k.hip, k.knee, 0.1), -5), 6)),
    'thigh-in': () => both.map((k, i) => limb(inner(i ? -1 : 1, mix(k.hip, k.knee, 0.14), 3.4), inner(i ? -1 : 1, mix(k.hip, k.knee, 0.66), 2.4), 5, 3.6)),
    'thigh-front': () => both.map((k) => on(k.hip, k.knee, 0.2, 0.82, 6.6, 4.8)),
    'thigh-back': () => both.map((k) => on(k.hip, k.knee, 0.3, 0.84, 6, 4.6)),
    calf: () => both.map((k) => on(k.knee, k.ankle, 0.14, 0.6, 5, 3.6)),
    shoulder: () => both.map((k) => circle(k.shoulder, 7.2)),
    'arm-front': () => both.map((k) => on(k.shoulder, k.elbow, 0.34, 0.86, 4.6, 3.8)),
    'arm-back': () => both.map((k) => on(k.shoulder, k.elbow, 0.34, 0.86, 4.6, 3.8)),
    forearm: () => both.map((k) => on(k.elbow, k.hand, 0.1, 0.66, 4.2, 3.2)),
  };
  const gear: string[] = [];
  const hubs: string[] = [];
  const hands = spec.oneHand ? [right] : both;
  if (spec.gear === 'barbell' || spec.gear === 'barbell-back') {
    const y = spec.gear === 'barbell' ? (right.hand[1] + left.hand[1]) / 2 : top[1] - 1;
    gear.push(rect(MIDDLE - 78, y - 1.6, 156, 3.2, 1.6), rect(MIDDLE - 74, y - 18, 6, 36, 2), rect(MIDDLE + 68, y - 18, 6, 36, 2));
  }
  for (const k of hands) {
    if (spec.gear === 'dumbbell') { gear.push(rect(k.hand[0] - 10, k.hand[1] - 5.5, 6, 11, 2), rect(k.hand[0] + 4, k.hand[1] - 5.5, 6, 11, 2), rect(k.hand[0] - 5, k.hand[1] - 1.8, 10, 3.6, 1)); }
    if (spec.gear === 'kettlebell') kettlebell(k.hand, k.arm[1], gear, hubs);
    if (spec.gear === 'plate') { gear.push(circle(k.hand, 14)); hubs.push(circle(k.hand, 3.4)); }
  }
  const props = drawProps(spec, { hand: right.hand, far: left.hand, foot: right.ankle });
  if (spec.hold === 'hands') props.push(rect(MIDDLE - 66, HANG[1] - 2, 132, 4, 2));
  else if (spec.view === 'front') props.push(rect(8, FLOOR, 184, 2.4, 1));
  return {
    far: [],
    near: [
      limb(right.shoulder, left.shoulder, 7.4, 7.4), limb(step(top, t, -4), hip, 15, 11), limb(right.hip, left.hip, 9.6, 9.6), limb(top, step(top, t, 14), 6, 5), circle(head, L.head),
      ...both.flatMap((k) => [limb(k.hip, k.knee, 9.8, 7.2), limb(k.knee, k.ankle, 7.2, 4.8), limb(k.ankle, k.toe, 4.4, 3.6), limb(k.shoulder, k.elbow, 7.2, 5.6), limb(k.elbow, k.hand, 5.6, 4.2)]),
    ],
    work: spec.works.flatMap((w) => parts[w]()),
    gear, hubs, props,
  };
}
