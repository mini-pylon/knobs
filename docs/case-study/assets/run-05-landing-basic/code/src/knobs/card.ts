// The picture beside the `card` group: the preview card at rest and fully
// hovered, at one scale over one baseline. Adapted from the knobs
// `before-after` exemplar. Poses come from cardPose, the function the page
// styles the card with, so the picture cannot drift from the page.
import { canvasVisual } from 'knobs';
import type { Pen } from 'knobs';
import { control, knobs } from '../controls';
import { cardPose } from '../cardHover';
import type { CardPose } from '../cardHover';

// .preview-card in styles.css: its max-width, and the height its content gives it.
const CARD_W = 420;
const CARD_H = 159;
const CARD_RADIUS = 16;
const CARD_PAD = 24;

function maxOf(path: string): number {
  const built = knobs.byPath.get(path);
  return built?.type === 'number' ? built.max : 0;
}

// The view is sized for the largest lift, scale and shadow the controls
// allow, so a change of any of them moves only the hover card.
const LIFT_MAX = maxOf('card.lift');
const SCALE_MAX = maxOf('card.scale');
const WORST = cardPose(true, { lift: 0, scale: SCALE_MAX, shadow: maxOf('card.shadow') });
const GROW = (CARD_H * (SCALE_MAX - 1)) / 2;
// Card px above and below the resting card's bottom edge, and to each side.
const ROOM_UP = CARD_H + LIFT_MAX + GROW;
// A blurred shadow has faded out about half its blur from its edge.
const ROOM_DOWN = GROW + (WORST.shadowY + WORST.shadowBlur * 0.5) * SCALE_MAX;
const ROOM_WIDE = (CARD_W + WORST.shadowBlur) * SCALE_MAX;

const LABEL_H = 20;

/** The page's own colors, read from its custom properties. */
function pageColor(name: string, fallback: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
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

interface Colors {
  surface: string;
  border: string;
  ink: string;
  muted: string;
  accent: string;
}

/** The preview card in a pose: shadow, surface, then the header, metric and bar. */
function drawCard(pen: Pen, cx: number, baseY: number, k: number, pose: CardPose, colors: Colors): void {
  const ctx = pen.ctx;
  // One card px. CSS scales about the card's center, shadow included.
  const u = k * pose.scale;
  const w = CARD_W * u;
  const h = CARD_H * u;
  const x = cx - w / 2;
  const y = baseY - (CARD_H / 2 + pose.lift) * k - h / 2;
  // Canvas shadows ignore the transform, so they are sized in device px.
  const device = ctx.getTransform().a;

  ctx.save();
  ctx.shadowColor = `rgba(0, 0, 0, ${pose.shadowAlpha})`;
  ctx.shadowBlur = pose.shadowBlur * u * device;
  ctx.shadowOffsetY = pose.shadowY * u * device;
  roundRect(ctx, x, y, w, h, CARD_RADIUS * u);
  ctx.fillStyle = colors.surface;
  ctx.fill();
  ctx.restore();

  ctx.save();
  roundRect(ctx, x, y, w, h, CARD_RADIUS * u);
  ctx.strokeStyle = colors.border;
  ctx.lineWidth = 1;
  ctx.stroke();

  const left = x + CARD_PAD * u;
  const inner = w - 2 * CARD_PAD * u;
  // Header: the accent dot and its label.
  ctx.fillStyle = colors.accent;
  ctx.beginPath();
  ctx.arc(left + 4 * u, y + 32 * u, 4 * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = colors.muted;
  ctx.fillRect(left + 16 * u, y + 29 * u, 62 * u, 6 * u);
  // Metric: the figure and its caption.
  ctx.fillStyle = colors.ink;
  ctx.fillRect(left, y + 72 * u, 108 * u, 26 * u);
  ctx.fillStyle = colors.muted;
  ctx.fillRect(left + 120 * u, y + 88 * u, 124 * u, 6 * u);
  // Bar: the track and its 68% fill.
  const barY = y + 126 * u;
  const barH = 8 * u;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  roundRect(ctx, left, barY, inner, barH, barH / 2);
  ctx.fill();
  ctx.fillStyle = colors.accent;
  roundRect(ctx, left, barY, inner * 0.68, barH, barH / 2);
  ctx.fill();
  ctx.restore();
}

export const cardPicture = canvasVisual('The preview card at rest and fully hovered', () => {
  return (pen, w, h) => {
    const feel = {
      lift: Number(control('card.lift')),
      scale: Number(control('card.scale')),
      shadow: Number(control('card.shadow')),
    };
    const colors: Colors = {
      surface: pageColor('--surface', '#141821'),
      border: pageColor('--border', '#252c3b'),
      ink: pageColor('--ink', '#eef2f7'),
      muted: pageColor('--muted', '#93a0b4'),
      accent: String(control('theme.accent')),
    };
    const rest = cardPose(false, feel);
    const hover = cardPose(true, feel);

    const panels = pen.panels(w, [1, 1]);
    const roomW = Math.min(panels[0].w, panels[1].w);
    const roomH = Math.max(1, h - LABEL_H - 4);
    const k = Math.min(1, roomW / ROOM_WIDE, roomH / (ROOM_UP + ROOM_DOWN));
    // The room is centered in the stage; the baseline is the resting card's bottom edge.
    const baseY = LABEL_H + (roomH - (ROOM_UP + ROOM_DOWN) * k) / 2 + ROOM_UP * k;
    const ctx = pen.ctx;

    const sides: [string, CardPose][] = [['rest', rest], ['hover', hover]];
    sides.forEach(([label, pose], i) => {
      const panel = panels[i];
      pen.within(panel, () => {
        pen.text(label, 0, 0);
        // A stage lighter than the page, so the black shadow shows its reach.
        ctx.save();
        ctx.globalAlpha = 0.3;
        ctx.fillStyle = pen.dim;
        roundRect(ctx, 0, LABEL_H - 4, panel.w, h - LABEL_H + 4, 6);
        ctx.fill();
        ctx.restore();
        drawCard(pen, panel.w / 2, baseY, k, pose, colors);
        if (pose === hover) {
          // Where the card rests, so a small lift or scale still reads.
          ctx.save();
          ctx.globalAlpha = 0.7;
          ctx.strokeStyle = pen.fg;
          ctx.lineWidth = 1;
          ctx.setLineDash([3, 3]);
          roundRect(ctx, (panel.w - CARD_W * k) / 2, baseY - CARD_H * k, CARD_W * k, CARD_H * k, CARD_RADIUS * k);
          ctx.stroke();
          ctx.restore();
        }
      });
    });
    // One baseline under both.
    pen.line(0, baseY, w, baseY, pen.dim, 1, [1, 3]);
  };
});
