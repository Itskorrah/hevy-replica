/** Draws the art to one HTML file, to look at it without a phone: node scripts/preview-art.ts out.html */
import { writeFileSync } from 'node:fs';
import { bodyArt, type Muscle } from '../src/art/body.ts';
import { FIGURE_BOX, figureArt, type FigureSpec } from '../src/art/figure.ts';
import { sampleFigures } from '../src/art/samples.ts';

const p = (d: string, fill: string, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
const heat: Partial<Record<Muscle, string>> = { chest: '#731A13', triceps: '#CC6555', shoulders: '#CC6555', quadriceps: '#A93A2D', glutes: '#A93A2D', lats: '#731A13', calves: '#E09A8B', biceps: '#E09A8B' };
const bodies = (['male', 'female'] as const).flatMap((g) => (['front', 'back'] as const).map((v) => {
  const a = bodyArt(v, g);
  return `<svg viewBox="0 0 200 430" width="190">${a.base.map((d) => p(d, '#DCE1DF')).join('')}${a.muscles.map((m) => p(m.d, heat[m.muscle] ?? '#C3CBC8', 'stroke="#fff" stroke-width="1.6"')).join('')}</svg>`;
}));
const figures = Object.entries(sampleFigures as Record<string, FigureSpec>).map(([name, spec]) => {
  const draw = (pose: FigureSpec['start']) => {
    const a = figureArt(spec, pose);
    return `<svg viewBox="${FIGURE_BOX.join(' ')}" width="170">${a.props.map((d) => p(d, '#A8B1AE')).join('')}${a.far.map((d) => p(d, '#98A39F')).join('')}${a.near.map((d) => p(d, '#0E1211', 'stroke="#fff" stroke-width="1.2"')).join('')}${a.work.map((d) => p(d, '#CC6555')).join('')}${a.gear.map((d) => p(d, '#59635F', 'fill-opacity=".92"')).join('')}${a.hubs.map((d) => p(d, '#fff')).join('')}</svg>`;
  };
  return `<div>${name}<br>${draw(spec.start)}${draw(spec.end)}</div>`;
});
writeFileSync(process.argv[2] ?? 'art.html', `<body style="font:14px sans-serif;background:#fff;margin:12px"><div>${bodies.join('')}</div><div style="display:grid;grid-template-columns:repeat(4,350px)">${figures.join('')}</div>`);
