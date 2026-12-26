// Import groups into defineControls and pass previews to mountKnobs.
// Each recipe works independently. Replace the sample art and copy with
// your page's own render functions and defaults. See options.md for checks.
import { specimenPreview, swatchPreview, typePreview, curvePreview } from 'knobs';

// Ring mark. Vary the number of folds and check both the tile and favicon.
export function mark(store) {
  const folds = Number(store.control('mark.folds'));
  const depth = Number(store.control('mark.depth'));
  const count = Number(store.control('mark.lines'));
  const paths = [];
  for (let i = 0; i < count; i++) {
    const a = i / count * Math.PI * 2;
    const r = 133 + depth * Math.cos(a * folds);
    const x = 250 + r * Math.cos(a);
    const y = 250 + r * Math.sin(a);
    const tilt = a + 0.84 + 0.46 * Math.cos(a * folds);
    paths.push(`<ellipse rx="86" ry="43" transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(tilt * 180 / Math.PI).toFixed(2)})"/>`);
  }
  return '<svg viewBox="0 0 500 500" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">' + paths.join('') + '</svg>';
}

export const groups = [
  { name: 'mark', controls: [
    { key: 'folds', type: 'number', value: 5, min: 2, max: 9, step: 1 },
    { key: 'depth', type: 'number', value: 32, min: 0, max: 38, step: 1 },
    { key: 'lines', type: 'number', value: 128, min: 40, max: 180, step: 1 },
  ] },
  { name: 'palette', controls: [
    { key: 'ink', type: 'color', value: '#214bf3' },
    { key: 'paper', type: 'color', value: '#f7f6ef' },
  ] },
  { name: 'type', controls: [
    { key: 'headline', type: 'text', value: 'Tune it live.' },
    { key: 'size', type: 'number', value: 96, min: 56, max: 116, step: 1, unit: 'px' },
    { key: 'face', type: 'select', value: 'Sans', options: ['Sans', 'Serif', 'Mono'] },
  ] },
  { name: 'motion', controls: [
    { key: 'duration', type: 'number', value: 850, min: 200, max: 1800, step: 10, unit: 'ms' },
    ...['x1', 'y1', 'x2', 'y2'].map((key, i) => ({
      key, type: /** @type {const} */ ('number'), value: [0.25, 0.1, 0.25, 1][i],
      min: i % 2 ? -0.4 : 0, max: i % 2 ? 1.4 : 1, step: 0.01,
    })),
  ] },
];

export const fonts = { Sans: 'Helvetica Neue, Arial, sans-serif', Serif: 'Georgia, serif', Mono: 'monospace' };
export const points = s => /** @type {[number, number, number, number]} */ (
  ['x1', 'y1', 'x2', 'y2'].map(key => Number(s.control('motion.' + key)))
);

export const previews = {
  mark: specimenPreview({ svg: mark, lockup: { label: 'Knobs' } }),
  // Color. Change ink and check sample contrast against the new color.
  palette: swatchPreview({
    value: s => String(s.control('palette.ink')),
    ink: s => {
      const rgb = String(s.control('palette.ink')).slice(1).match(/../g).map(v => parseInt(v, 16));
      return rgb[0] * 0.3 + rgb[1] * 0.59 + rgb[2] * 0.11 > 140 ? 'dark' : 'light';
    },
  }),
  // Type. Check wrapping with a longer headline at several sizes.
  type: typePreview({
    text: s => String(s.control('type.headline')),
    font: s => fonts[s.control('type.face')],
    size: s => Number(s.control('type.size')) / 3,
  }),
  // Motion. Drag either point, then click the graph to replay the pulse.
  motion: curvePreview({
    bezier: points, duration: s => Number(s.control('motion.duration')),
    onChange: ([x1, y1, x2, y2], s) => s.batch({
      'motion.x1': x1, 'motion.y1': y1, 'motion.x2': x2, 'motion.y2': y2,
    }),
  }),
};
