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
}
export type Part = 'thigh-front' | 'thigh-back' | 'glute' | 'calf' | 'chest' | 'back' | 'belly' | 'lower-back' | 'shoulder' | 'arm-front' | 'arm-back' | 'forearm';
export type Gear = 'barbell' | 'barbell-back' | 'dumbbell' | 'none';
export type Prop = { kind: 'bench'; at: P; length: number; angle?: number } | { kind: 'cable'; from: P } | { kind: 'box'; at: P; w: number; h: number };

export interface FigureSpec { start: Pose; end: Pose; gear: Gear; works: Part[]; props?: Prop[]; hold?: 'feet' | 'hands' | 'hip' }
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
  const elbow = step(shoulder, p.arm[0], L.upper);
  const knee = step(hip, p.leg[0], L.thigh);
  const ankle = step(knee, p.leg[1], L.shin);
  return {
    hip, shoulder, elbow, hand: step(elbow, p.arm[1], L.fore), knee, ankle,
    toe: step(ankle, p.foot ?? 0, L.foot), head: step(shoulder, p.head ?? p.torso, L.neck + 4),
  };
}

export function figureArt(spec: FigureSpec, pose: Pose): FigureArt {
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
  };
  const gear: string[] = [];
  const hubs: string[] = [];
  const plate = (at: P) => { gear.push(circle(at, 19)); hubs.push(circle(at, 4.4)); };
  if (spec.gear === 'barbell') plate(j.hand);
  if (spec.gear === 'barbell-back') plate(off(mix(j.hip, j.shoulder, 0.98), t, -9));
  if (spec.gear === 'dumbbell') { gear.push(circle(j.hand, 9)); hubs.push(circle(j.hand, 3)); }
  const props = (spec.props ?? []).flatMap((p): string[] => {
    if (p.kind === 'bench') {
      const end = step(p.at, p.angle ?? 0, p.length);
      const legs = [mix(p.at, end, 0.14), mix(p.at, end, 0.86)];
      return [limb(p.at, end, 4, 4), ...legs.map((q) => rect(q[0] - 2, q[1], 4, Math.max(0, FLOOR - q[1])))];
    }
    if (p.kind === 'box') return [rect(p.at[0], p.at[1], p.w, p.h, 2)];
    return [limb(p.from, j.hand, 1, 1)];
  });
  props.push(spec.hold === 'hands' ? circle(HANG, 4) : rect(8, FLOOR, 184, 2.4, 1));
  return {
    far: [...leg(far), ...arm(far)],
    near: [limb(j.hip, j.shoulder, 12.4, 12.8), limb(j.shoulder, step(j.shoulder, pose.head ?? pose.torso, L.neck - 5), 6, 5), circle(j.head, L.head), ...leg(j), ...arm(j)],
    work: spec.works.map((w) => parts[w]()),
    gear, hubs, props,
  };
}
