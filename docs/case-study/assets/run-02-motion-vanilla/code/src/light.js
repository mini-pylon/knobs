// The light rig. The stage canvas and the drawer's picture both draw with
// drawLight, so the picture shows what the page shows.
import { control } from './controls.js';

// The size drawLight's distances are written for: the stage canvas.
export const RIG = { w: 320, h: 220 };

export function readLight() {
  return {
    angle: Number(control('light.angle')),
    intensity: Number(control('light.intensity')),
    tint: String(control('light.tint')),
  };
}

// The light's direction as a unit step on screen. 0° is right, and angles
// run counter-clockwise.
/** @param {number} angle */
export function lightOffset(angle) {
  const rad = (angle * Math.PI) / 180;
  return { x: Math.cos(rad), y: -Math.sin(rad) };
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} w
 * @param {number} h
 */
export function drawLight(ctx, w, h, light = readLight()) {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#0f131b';
  ctx.fillRect(0, 0, w, h);

  const off = lightOffset(light.angle);
  const lx = w / 2 + off.x * 76;
  const ly = h / 2 + off.y * 58;

  const grad = ctx.createRadialGradient(lx, ly, 4, w / 2, h / 2, 130);
  grad.addColorStop(0, light.tint);
  grad.addColorStop(1, 'rgba(15, 19, 27, 0)');
  ctx.globalAlpha = light.intensity;
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = 1;

  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, 34, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = light.tint;
  ctx.beginPath();
  ctx.arc(lx, ly, 6, 0, Math.PI * 2);
  ctx.fill();
}
