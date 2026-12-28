/**
 * The body diagram. Original geometry, written as points for one half and mirrored.
 * Two views on a 200 x 430 grid. The female figure is the same drawing with other widths,
 * so a muscle can never exist in one figure and be missing in the other.
 */
import { blob, type P } from './path.ts';

export type Muscle =
  | 'abdominals' | 'shoulders' | 'biceps' | 'triceps' | 'forearms' | 'quadriceps' | 'hamstrings' | 'calves' | 'glutes'
  | 'abductors' | 'adductors' | 'lats' | 'upper_back' | 'traps' | 'lower_back' | 'chest' | 'neck';
export type Figure = 'male' | 'female';
export type View = 'front' | 'back';

export const BODY_WIDTH = 200;
export const BODY_HEIGHT = 430;

const outline: P[][] = [
  // neck and torso
  [[0, 44], [9, 46], [10, 58], [24, 67], [42, 74], [45, 92], [41, 112], [38, 132], [34, 156], [34, 176], [39, 200], [40, 222], [22, 232], [0, 226]],
  // arm
  [[38, 73], [50, 77], [57, 92], [59, 116], [61, 138], [67, 158], [71, 182], [72, 202], [64, 205], [58, 186], [51, 162], [47, 140], [43, 116], [38, 96]],
  // hand
  [[64, 200], [73, 200], [77, 216], [75, 232], [69, 238], [65, 226], [62, 212]],
  // leg
  [[1, 212], [20, 200], [40, 206], [43, 236], [39, 270], [34, 300], [36, 324], [32, 356], [26, 390], [25, 404], [14, 404], [13, 388], [11, 352], [10, 326], [12, 300], [7, 262], [2, 232]],
  // foot
  [[13, 398], [26, 398], [32, 412], [30, 420], [15, 420], [11, 412]],
];

const front: [Muscle, P[]][] = [
  ['neck', [[2, 50], [7, 50], [8, 62], [3, 70]]],
  ['traps', [[11, 60], [19, 66], [32, 72], [18, 74], [10, 70]]],
  ['shoulders', [[38, 75], [49, 79], [56, 93], [57, 107], [50, 102], [43, 91], [36, 82]]],
  ['chest', [[2, 78], [18, 77], [34, 81], [42, 94], [38, 107], [22, 113], [3, 108]]],
  ['biceps', [[45, 104], [54, 109], [58, 124], [57, 140], [51, 143], [47, 126]]],
  ['forearms', [[51, 149], [60, 146], [67, 164], [70, 192], [65, 198], [58, 178]]],
  ['abdominals', [[2, 113], [15, 117], [17, 140], [16, 168], [9, 200], [2, 206]]],
  ['abdominals', [[20, 117], [36, 110], [35, 130], [31, 154], [33, 178], [21, 188], [20, 150]]],
  ['adductors', [[4, 220], [12, 218], [15, 240], [14, 264], [9, 252], [5, 236]]],
  ['quadriceps', [[18, 206], [32, 210], [36, 240], [34, 270], [29, 294], [18, 294], [16, 262], [16, 232]]],
  ['abductors', [[35, 200], [40, 212], [41, 238], [38, 250], [36, 226]]],
  ['calves', [[14, 312], [32, 310], [33, 330], [28, 366], [19, 384], [15, 354]]],
];

const back: [Muscle, P[]][] = [
  ['neck', [[2, 46], [7, 46], [8, 54], [2, 58]]],
  ['traps', [[2, 62], [10, 61], [32, 72], [22, 84], [13, 104], [2, 126]]],
  ['shoulders', [[38, 75], [49, 79], [56, 93], [57, 107], [50, 102], [43, 91], [34, 82]]],
  ['upper_back', [[24, 88], [36, 86], [42, 98], [34, 106], [16, 110], [18, 100]]],
  ['lats', [[14, 114], [34, 110], [41, 104], [39, 126], [34, 150], [20, 160], [8, 140], [6, 126]]],
  ['lower_back', [[2, 134], [8, 148], [18, 165], [20, 184], [10, 190], [2, 192]]],
  ['triceps', [[45, 104], [54, 109], [58, 124], [57, 140], [51, 143], [47, 126]]],
  ['forearms', [[51, 149], [60, 146], [67, 164], [70, 192], [65, 198], [58, 178]]],
  ['glutes', [[2, 200], [16, 194], [33, 198], [38, 214], [32, 232], [16, 236], [3, 230]]],
  ['abductors', [[35, 192], [40, 208], [42, 232], [39, 240], [40, 214]]],
  ['adductors', [[4, 238], [9, 242], [11, 262], [8, 258]]],
  ['hamstrings', [[13, 242], [34, 238], [38, 256], [34, 290], [16, 294], [13, 268]]],
  ['calves', [[14, 306], [32, 304], [35, 324], [30, 352], [17, 354], [12, 330]]],
];

/** Width of the female figure against the male one, by height. */
const profile: [number, number][] = [[40, 0.94], [74, 0.88], [110, 0.88], [155, 0.86], [205, 1.03], [240, 1.02], [300, 0.94], [430, 0.92]];
function widthAt(y: number): number {
  const i = profile.findIndex(([py]) => py >= y);
  if (i <= 0) return profile[i === 0 ? 0 : profile.length - 1]![1];
  const [y0, k0] = profile[i - 1]!;
  const [y1, k1] = profile[i]!;
  return k0 + ((y - y0) / (y1 - y0)) * (k1 - k0);
}

const place = (pts: P[], side: 1 | -1, figure: Figure): P[] =>
  pts.map(([x, y]) => [100 + side * x * (figure === 'female' && x < 46 ? widthAt(y) : figure === 'female' ? widthAt(Math.min(y, 110)) + 0.03 : 1), y]);

const pair = (pts: P[], figure: Figure): string[] => [blob(place(pts, 1, figure)), blob(place(pts, -1, figure))];
const head = (): string => blob([[100, 5], [112, 10], [116, 24], [111, 39], [100, 47], [89, 39], [84, 24], [88, 10]]);

/** base is a list: mirrored halves wind in opposite directions and would cancel out inside one path. */
export interface BodyArt { base: string[]; muscles: { muscle: Muscle; d: string }[] }

export function bodyArt(view: View, figure: Figure): BodyArt {
  return {
    base: [head(), ...outline.flatMap((p) => pair(p, figure))],
    muscles: (view === 'front' ? front : back).map(([muscle, pts]) => ({ muscle, d: pair(pts, figure).join('') })),
  };
}
