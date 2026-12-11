// @ts-check
// The entrance group's picture, from the curve-trace exemplar: the card's
// transform progress over time, with a dot running along it at true speed.
import { canvasVisual } from 'knobs';
import { control } from '../controls.js';
import { bezierProgress, entranceBezier } from '../entrance.js';

export default function visual() {
  return canvasVisual('The card\'s entrance progress over time, with a dot running along the curve', () => {
    // The dot's last few positions as [time, progress], so they redraw at any width.
    /** @type {[number, number][]} */
    const trail = [];
    return (pen, w, h, now) => {
      const duration = Number(control('entrance.duration'));
      const delay = Number(control('entrance.delay'));
      const points = entranceBezier(Number(control('entrance.overshoot')));
      const rest = 400;
      const loop = delay + duration + rest;
      const elapsed = ((now * 1000) % loop + loop) % loop;

      let unit = 1;
      if (elapsed < delay) unit = 0;
      else if (elapsed < delay + duration) unit = (elapsed - delay) / duration;
      const progress = unit === 0 ? 0 : bezierProgress(points, unit);

      const plotTop = 8;
      const plotBottom = h - 20;
      const yMax = 1.6;
      // Inset so the marker's ring is not cut off at either end of the loop.
      const inset = 8;
      const xOf = (/** @type {number} */ t) => inset + t * (w - 2 * inset);
      const yOf = (/** @type {number} */ value) => plotBottom - (value / yMax) * (plotBottom - plotTop);

      const y1 = yOf(1);
      pen.line(0, y1, w, y1, pen.dim, 1, [4, 3]);
      pen.text('1.0', 0, Math.max(0, y1 - 12));

      /** @type {[number, number][]} */
      const curve = [];
      for (let i = 0; i <= 80; i++) {
        const t = i / 80;
        curve.push([xOf(t), yOf(bezierProgress(points, t))]);
      }
      pen.plot(curve, pen.fg, 1.5);

      const x = xOf(unit);
      const y = yOf(progress);
      // A new loop starts the trail again, so no dots stay behind at the far end.
      const last = trail[trail.length - 1];
      if (last && unit < last[0]) trail.length = 0;
      trail.push([unit, progress]);
      while (trail.length > 8) trail.shift();
      for (let i = 0; i < trail.length - 1; i++) {
        const point = trail[i];
        const fade = (i + 1) / trail.length;
        pen.ctx.save();
        pen.ctx.globalAlpha = fade;
        pen.dot(xOf(point[0]), yOf(point[1]), 2, pen.dim);
        pen.ctx.restore();
      }
      pen.ring(x, y, 6, pen.fg, 1.5);
      pen.dot(x, y, 3.5, pen.fg);
      pen.ends(w, h - 13, '0 ms', `${Math.round(duration)} ms`);
    };
  });
}
