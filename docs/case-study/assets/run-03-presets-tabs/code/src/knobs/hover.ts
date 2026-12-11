// The drawer picture for the `hover` group: the preview card at rest and
// fully hovered, side by side. Adapted from the knobs `before-after` exemplar.
import { canvasVisual } from 'knobs';
import type { Pen } from 'knobs';
import { hoverPose, REST_POSE } from '../cardHover';
import type { CardPose } from '../cardHover';
import { control } from '../controls';

// The card is drawn smaller than on the page (about 420 x 157 px there) while
// lift and shadow keep their px, so a small lift still reads. Both sides share
// the one scale k. The view is sized for the largest lift and scale, so a
// change of either moves only the hover card.
const CARD_W = 150;
const CARD_H = 60;
const CARD_RADIUS = 7;
const LIFT_MAX = 16;
const SCALE_MAX = 1.2;
// Room kept clear beside and below a card for its shadow.
const SHADOW_ROOM = 20;
// --border in styles.css.
const BORDER = '#252c3b';
// --ink in styles.css.
const INK = '#eef2f7';

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

// The preview card's shape: header dot and label, metric, progress bar.
// The pose is applied as the page's CSS does: scale about the centre, then lift.
function drawCard(pen: Pen, cx: number, baseY: number, k: number, pose: CardPose, surface: string, accent: string, muted: string) {
  const ctx = pen.ctx;
  const s = pose.scale * k;
  const cw = CARD_W * s;
  const ch = CARD_H * s;
  const x = cx - cw / 2;
  const y = baseY - (CARD_H * k) / 2 - pose.lift * k - ch / 2;

  ctx.save();
  // Canvas shadows ignore the transform, so the pixel ratio is applied by hand.
  const ratio = ctx.getTransform().a;
  ctx.shadowColor = `rgba(0, 0, 0, ${pose.shadow.alpha})`;
  ctx.shadowBlur = pose.shadow.blur * k * ratio;
  ctx.shadowOffsetY = pose.shadow.y * k * ratio;
  roundRect(ctx, x, y, cw, ch, CARD_RADIUS * s);
  ctx.fillStyle = surface;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = BORDER;
  ctx.lineWidth = 1;
  ctx.stroke();

  const pad = 10 * s;
  const inner = cw - pad * 2;
  // Header: accent dot and a label line.
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(x + pad + 2 * s, y + pad + 2 * s, 2 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = muted;
  ctx.fillRect(x + pad + 8 * s, y + pad + 0.5 * s, inner * 0.22, 3 * s);
  // Metric: a heavy figure and its caption.
  ctx.fillStyle = INK;
  ctx.fillRect(x + pad, y + pad + 13 * s, inner * 0.3, 10 * s);
  ctx.fillStyle = muted;
  ctx.fillRect(x + pad + inner * 0.34, y + pad + 19 * s, inner * 0.36, 3 * s);
  // Progress bar, filled to the page's 68%.
  const barY = y + ch - pad - 4 * s;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.fillRect(x + pad, barY, inner, 4 * s);
  ctx.fillStyle = accent;
  ctx.fillRect(x + pad, barY, inner * 0.68, 4 * s);
  ctx.restore();
}

export const hoverVisual = canvasVisual('The preview card at rest and fully hovered', () => {
  return (pen, w, h) => {
    const hover = hoverPose(
      Number(control('hover.lift')),
      Number(control('hover.scale')),
      Number(control('hover.shadow')),
    );
    const surface = String(control('color.surface'));
    const accent = String(control('color.accent'));
    const muted = String(control('color.muted'));

    const panels = pen.panels(w, [1, 1]);
    const baseY = h - 26;
    const plotH = Math.max(1, baseY - 18);
    const roomW = Math.min(panels[0].w, panels[1].w) - 24;
    const k = Math.min(
      1.6,
      roomW / (CARD_W * SCALE_MAX + 2 * SHADOW_ROOM),
      plotH / (LIFT_MAX + CARD_H * SCALE_MAX + SHADOW_ROOM),
    );

    pen.line(8, baseY, w - 8, baseY, pen.dim, 1);
    pen.within(panels[0], () => {
      pen.text('rest', 0, 0);
      drawCard(pen, panels[0].w / 2, baseY, k, REST_POSE, surface, accent, muted);
    });
    pen.within(panels[1], () => {
      pen.text(`hover  ↑${hover.lift}px  ×${hover.scale}`, 0, 0);
      drawCard(pen, panels[1].w / 2, baseY, k, hover, surface, accent, muted);
    });
  };
});
