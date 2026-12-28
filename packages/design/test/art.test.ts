import { describe, expect, it } from 'vitest';
import { bodyArt, type Muscle } from '../src/art/body.ts';
import { FIGURE_BOX, figureArt, FLOOR, joints, type FigureSpec } from '../src/art/figure.ts';
import { sampleFigures } from '../src/art/samples.ts';

const MUSCLES: Muscle[] = ['abdominals', 'shoulders', 'biceps', 'triceps', 'forearms', 'quadriceps', 'hamstrings', 'calves', 'glutes', 'abductors', 'adductors', 'lats', 'upper_back', 'traps', 'lower_back', 'chest', 'neck'];

describe('body', () => {
  it('shows every muscle in the schema that can be drawn, in both figures', () => {
    for (const figure of ['male', 'female'] as const) {
      const drawn = new Set([...bodyArt('front', figure).muscles, ...bodyArt('back', figure).muscles].map((m) => m.muscle));
      expect([...drawn].sort()).toEqual([...MUSCLES].sort());
    }
  });
  it('makes clean paths', () => {
    for (const v of ['front', 'back'] as const) for (const m of bodyArt(v, 'female').muscles) expect(m.d).not.toMatch(/NaN|undefined/);
  });
});

describe('figure', () => {
  for (const [name, spec] of Object.entries(sampleFigures as Record<string, FigureSpec>)) {
    it(`draws ${name} without broken paths`, () => {
      for (const pose of [spec.start, spec.end]) {
        const a = figureArt(spec, pose);
        expect([a.far, a.near, a.work, a.gear, a.hubs, a.props].flat().join('')).not.toMatch(/NaN|undefined/);
      }
    });
  }
  it('keeps hands, head and plates inside the drawing', () => {
    const [x, y, w, h] = FIGURE_BOX;
    for (const spec of Object.values(sampleFigures as Record<string, FigureSpec>)) for (const pose of [spec.start, spec.end]) {
      const j = joints(pose, spec.hold);
      const r = spec.gear.startsWith('barbell') ? 19 : 9;
      for (const [px, py, room] of [[...j.hand, r], [...j.head, 11.5]] as [number, number, number][]) {
        expect(px - room).toBeGreaterThanOrEqual(x);
        expect(px + room).toBeLessThanOrEqual(x + w);
        expect(py - room).toBeGreaterThanOrEqual(y);
        expect(py + room).toBeLessThanOrEqual(y + h);
      }
    }
  });
  it('keeps feet on the floor and hands on the bar through the movement', () => {
    const s = sampleFigures.squat;
    expect(joints(s.start).ankle).toEqual(joints(s.end).ankle.map((n) => expect.closeTo(n, 5)));
    expect(joints(s.start).ankle[1]).toBeCloseTo(FLOOR - 4.6);
    const u = sampleFigures.pullUp;
    expect(joints(u.start, 'hands').hand[1]).toBeCloseTo(joints(u.end, 'hands').hand[1]);
  });
});
