/** Draws every exercise to one HTML file, to check the poses without a phone: node scripts/preview.ts out.html [from:to] [columns] */
import { FIGURE_BOX, figureArt, type Pose } from '@log/design/figure';
import { writeFileSync } from 'node:fs';
import { exercises, figures } from '../src/index.ts';

const p = (d: string, fill: string, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
const cells = exercises.slice(...(process.argv[3] ?? '0:9999').split(':').map(Number)).map((e) => {
  const spec = figures[e.slug ?? ''];
  if (!spec) return `<div>${e.name}<br>no figure</div>`;
  const draw = (pose: Pose) => {
    const a = figureArt(spec, pose);
    return `<svg viewBox="${FIGURE_BOX.join(' ')}" width="118">${a.props.map((d) => p(d, '#A8B1AE')).join('')}${a.far.map((d) => p(d, '#98A39F')).join('')}${a.near.map((d) => p(d, '#0E1211', 'stroke="#fff" stroke-width="1.2"')).join('')}${a.work.map((d) => p(d, '#CC6555')).join('')}${a.gear.map((d) => p(d, '#59635F', 'fill-opacity=".92"')).join('')}${a.hubs.map((d) => p(d, '#fff')).join('')}</svg>`;
  };
  return `<div>${e.name}<br>${draw(spec.start)}${draw(spec.end)}</div>`;
});
writeFileSync(process.argv[2] ?? 'figures.html', `<body style="font:12px sans-serif;background:#fff;margin:8px"><div style="display:grid;grid-template-columns:repeat(${process.argv[4] ?? 6},246px);gap:6px">${cells.join('')}</div>`);
