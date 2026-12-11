// The hover group's picture: the preview card at rest and fully hovered,
// adapted from the knobs `before-after` exemplar.
import { canvasVisual } from 'knobs';
import type { Pen } from 'knobs';
import { control } from '../controls';
import { REST, hoverPose } from '../hover';
import type { CardPose } from '../hover';

// A miniature of the preview card, which is about 420 px wide on the page.
const CARD_W = 112;
const CARD_H = 52;
const MINI = CARD_W / 420;
// The view is sized for the largest lift, scale and shadow, so a change of
// any of them moves only the hover card. Lift is drawn in page px, so it
// reads; the shadow keeps its proportion to the card.
const LIFT_MAX = 16;
const SCALE_MAX = 1.2;
const SHADOW_MAX = 96 * MINI;

function channels(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.slice(1), 16);
  if (!Number.isFinite(n)) return [232, 197, 71];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

// The preview card: a header dot and label, the metric, and the bar at 68%.
function drawCard(pen: Pen, cx: number, baseY: number, k: number, pose: CardPose, accent: string, hovered: boolean): void {
  const s = pose.scale;
  const cw = CARD_W * k * s;
  const ch = CARD_H * k * s;
  const x = cx - cw / 2;
  const y = baseY - pose.lift * k - ch;
  const ctx = pen.ctx;
  const [r, g, b] = channels(accent);
  ctx.save();
  if (pose.blur > 0 && pose.alpha > 0) {
    ctx.shadowColor = `rgba(${r}, ${g}, ${b}, ${pose.alpha})`;
    ctx.shadowBlur = pose.blur * MINI * k;
    ctx.shadowOffsetY = pose.drop * MINI * k;
  }
  roundRect(ctx, x, y, cw, ch, 16 * MINI * k * s);
  ctx.fillStyle = hovered ? accent : pen.dim;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  const ink = hovered ? '#0b0d12' : pen.fg;
  const pad = cw * 0.12;
  const row = ch / 5;
  ctx.fillStyle = ink;
  ctx.globalAlpha = hovered ? 0.55 : 0.85;
  // Header: dot and label.
  ctx.beginPath();
  ctx.arc(x + pad + row * 0.3, y + row * 1.1, Math.max(1.5, row * 0.3), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x + pad + row, y + row * 0.9, cw * 0.24, Math.max(2, row * 0.4));
  // Metric.
  ctx.fillRect(x + pad, y + row * 2, cw * 0.36, Math.max(3, row * 0.9));
  // Bar: the track, then its 68% fill.
  const barW = cw - pad * 2;
  const barH = Math.max(2, row * 0.45);
  ctx.globalAlpha = hovered ? 0.2 : 0.3;
  ctx.fillRect(x + pad, y + row * 3.6, barW, barH);
  ctx.globalAlpha = hovered ? 0.7 : 0.85;
  ctx.fillRect(x + pad, y + row * 3.6, barW * 0.68, barH);
  ctx.restore();
}

export default canvasVisual('The preview card at rest and fully hovered', () => {
  return (pen, w, h) => {
    const hover = hoverPose({
      lift: Number(control('hover.lift')),
      scale: Number(control('hover.scale')),
      shadow: Number(control('hover.shadow')),
      shadowAlpha: Number(control('hover.shadowAlpha')),
    });
    const accent = String(control('hero.accent'));

    const panels = pen.panels(w, [1, 1]);
    const baseY = h - 26;
    const plotH = Math.max(1, baseY - 18);
    const roomW = Math.min(panels[0].w, panels[1].w) - 24;
    const k = Math.min(1, roomW / (CARD_W * SCALE_MAX + 2 * SHADOW_MAX), plotH / (LIFT_MAX + CARD_H * SCALE_MAX + SHADOW_MAX));

    pen.line(8, baseY, w - 8, baseY, pen.dim, 1);
    pen.within(panels[0], () => {
      pen.text('rest', 0, 0);
      drawCard(pen, panels[0].w / 2, baseY, k, REST, accent, false);
    });
    pen.within(panels[1], () => {
      pen.text('hover', 0, 0);
      drawCard(pen, panels[1].w / 2, baseY, k, hover, accent, true);
    });
  };
});
