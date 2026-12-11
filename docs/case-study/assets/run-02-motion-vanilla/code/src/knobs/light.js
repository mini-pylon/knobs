// @ts-check
// The light group's picture, from the angle-dial exemplar: a dial for the
// light's direction, and the stage canvas's own rig drawn small beside it.
import { canvasVisual } from 'knobs';
import { RIG, drawLight, lightOffset, readLight } from '../light.js';

export default function visual() {
  return canvasVisual('A dial for the light\'s angle and the stage lit from that direction', () => {
    return (pen, w, h) => {
      const light = readLight();
      // 0° is right, and angles run counter-clockwise, as on the stage.
      const off = lightOffset(light.angle);
      const panels = pen.panels(w, [1, 1]);

      pen.within(panels[0], () => {
        const pw = panels[0].w;
        pen.text(`angle ${Math.round(light.angle)}°  intensity ${light.intensity.toFixed(2)}`, 0, 0);
        const top = 18;
        const side = 38;
        const below = 16;
        const cx = pw / 2;
        const cy = top + (h - top - below) / 2;
        const dialR = Math.max(16, Math.min(cx - side, pw - cx - side, cy - top - 14, h - below - cy - 2, 72));
        pen.line(cx - dialR, cy, cx + dialR, cy, pen.dim, 1);
        pen.line(cx, cy - dialR, cx, cy + dialR, pen.dim, 1);
        pen.ring(cx, cy, dialR, pen.fg, 1.25);
        pen.text('0°', cx + dialR + 4, cy - 6);
        const north = '90°';
        pen.text(north, cx - pen.width(north) / 2, cy - dialR - 13);
        const west = '180°';
        pen.text(west, Math.max(0, cx - dialR - 4 - pen.width(west)), cy - 6);
        const south = '270°';
        pen.text(south, cx - pen.width(south) / 2, cy + dialR + 3);
        // Keep the dot and its ring inside the panel even at the rim.
        const dotR = 5;
        const dx = cx + off.x * (dialR - dotR);
        const dy = cy + off.y * (dialR - dotR);
        pen.line(cx, cy, dx, dy, pen.fg, 1.25);
        pen.dot(dx, dy, dotR, light.tint);
        pen.ring(dx, dy, dotR + 2, pen.fg, 1.25);
      });

      pen.within(panels[1], () => {
        const pw = panels[1].w;
        const scale = Math.min(pw / RIG.w, h / RIG.h);
        const ctx = pen.ctx;
        ctx.save();
        ctx.translate((pw - RIG.w * scale) / 2, (h - RIG.h * scale) / 2);
        ctx.scale(scale, scale);
        ctx.beginPath();
        ctx.rect(0, 0, RIG.w, RIG.h);
        ctx.clip();
        drawLight(ctx, RIG.w, RIG.h, light);
        ctx.restore();
      });
    };
  });
}
