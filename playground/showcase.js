// Workbench showcase scenario exercising every standardized convention with
// single-purpose, domain-neutral tabs and pure, chromeless interactive previews.
import { curvePreview, specimenPreview, swatchPreview, typePreview } from 'knobs';

function n(v) {
  return Number(v.toFixed(2)).toString();
}

function renderMarkSvg(mark, framePadding) {
  const cx = 12;
  const cy = 12;
  const pts = Math.max(3, Math.round(mark.points));
  const outerR = 8.8;
  const innerR = outerR * mark.innerRatio;
  const vertices = [];
  for (let i = 0; i < pts * 2; i += 1) {
    const r = i % 2 === 0 ? outerR : innerR;
    const rad = (i * Math.PI) / pts - Math.PI / 2;
    vertices.push(`${n(cx + Math.cos(rad) * r)} ${n(cy + Math.sin(rad) * r)}`);
  }
  const d = `M ${vertices[0]} L ${vertices.slice(1).join(' L ')} Z`;

  let viewBox = '0 0 24 24';
  if (framePadding !== undefined) {
    const pad = Math.max(0, Math.min(35, framePadding));
    const scale = 1 / Math.max(0.25, 1 - (pad * 2) / 100);
    const size = 24 * scale;
    const off = (24 - size) / 2;
    viewBox = `${n(off)} ${n(off)} ${n(size)} ${n(size)}`;
  }

  const fillOpacity = mark.style === 'solid' ? 0.92 : mark.style === 'duotone' ? 0.18 : 0;
  const strokeOpacity = mark.style === 'solid' ? 0.92 : 1;
  const coreR = Math.max(1.2, innerR * 0.38);

  const parts = [];
  if (fillOpacity > 0) {
    parts.push(`<path d="${d}" fill="currentColor" fill-opacity="${n(fillOpacity)}" stroke="none"/>`);
  }
  parts.push(`<path d="${d}" stroke-opacity="${n(strokeOpacity)}"/>`);
  if (mark.style !== 'solid') {
    parts.push(`<circle cx="${cx}" cy="${cy}" r="${n(coreR)}" stroke-opacity="0.55"/>`);
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" fill="none" stroke="currentColor" stroke-width="${n(mark.strokeWidth)}" stroke-linecap="round" stroke-linejoin="round"><g transform="rotate(${mark.angle} 12 12)">${parts.join('')}</g></svg>`;
}

const TEMPLATE_ICONS = {
  standard: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="16" rx="2"/><rect x="5" y="6" width="4.5" height="12" rx="1"/><line x1="12" y1="9" x2="18" y2="9"/><line x1="12" y1="13" x2="18" y2="13"/></svg>',
  rail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="8" y1="4" x2="8" y2="20"/><line x1="11" y1="9" x2="18" y2="9"/><line x1="11" y1="13" x2="18" y2="13"/></svg>',
  split: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="10" y1="4" x2="10" y2="20"/><line x1="10" y1="9" x2="21" y2="9"/><line x1="15.5" y1="9" x2="15.5" y2="20"/></svg>',
  board: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="3" y1="8.5" x2="21" y2="8.5"/><line x1="9" y1="8.5" x2="9" y2="20"/><line x1="15" y1="8.5" x2="15" y2="20"/></svg>',
  gallery: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="3" y1="8.5" x2="21" y2="8.5"/><rect x="5.5" y="11" width="3.5" height="6.5" rx="0.6"/><rect x="10.25" y="11" width="3.5" height="6.5" rx="0.6"/><rect x="15" y="11" width="3.5" height="6.5" rx="0.6"/></svg>',
  focus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="16" rx="2"/><rect x="7" y="8" width="10" height="8" rx="1"/></svg>',
};

const PALETTES = {
  obsidian: { label: 'Obsidian', bg: '#000000', card: '#131313', inner: '#1b1b1b', dot: '#00e58a' },
  graphite: { label: 'Graphite', bg: '#111214', card: '#191b1f', inner: '#22252b', dot: '#38bdf8' },
  espresso: { label: 'Espresso', bg: '#14110f', card: '#1d1916', inner: '#28221e', dot: '#f59e0b' },
  cobalt: { label: 'Cobalt', bg: '#071126', card: '#0d1a36', inner: '#152548', dot: '#60a5fa' },
  pine: { label: 'Pine', bg: '#071611', card: '#0d221b', inner: '#143026', dot: '#34d399' },
  sage: { label: 'Sage', bg: '#10150b', card: '#192012', inner: '#232c19', dot: '#a3e635' },
  plum: { label: 'Plum', bg: '#130b20', card: '#1d1130', inner: '#281942', dot: '#c084fc' },
  amber: { label: 'Amber', bg: '#171208', card: '#221b0d', inner: '#2e2514', dot: '#fbbf24' },
};

const EASING_PRESETS = {
  ease: [0.25, 0.1, 0.25, 1],
  'ease-out': [0, 0, 0.58, 1],
  'out-cubic': [0.33, 1, 0.68, 1],
  'out-quart': [0.25, 1, 0.5, 1],
  'out-expo': [0.16, 1, 0.3, 1],
  'in-out-circ': [0.79, 0.14, 0.15, 0.86],
  'spring-soft': [0.34, 1.25, 0.64, 1],
  'spring-pop': [0.34, 1.56, 0.64, 1],
};

function easingPresetValues(key) {
  const [x1, y1, x2, y2] = EASING_PRESETS[key];
  return { 'motion.x1': x1, 'motion.y1': y1, 'motion.x2': x2, 'motion.y2': y2 };
}

const LENGTH_LABELS = { 1: 'Short', 2: 'Brief', 3: 'Medium', 4: 'Long', 5: 'Full' };
const SPECIMEN_PASSAGES = {
  1: 'Grid systems bring calm order to complex interfaces.',
  2: 'Grid systems bring calm order to complex interfaces, letting hierarchy emerge from proportion rather than decoration.',
  3: 'Grid systems bring calm order to complex interfaces, letting hierarchy emerge from proportion rather than decoration. Good typography disappears until you notice how effortlessly a page reads.',
  4: 'Grid systems bring calm order to complex interfaces, letting hierarchy emerge from proportion rather than decoration. Good typography disappears until you notice how effortlessly a page reads. Tight rhythm, optical alignment, and restrained contrast turn dense information into something quiet and legible.',
  5: 'Grid systems bring calm order to complex interfaces, letting hierarchy emerge from proportion rather than decoration. Good typography disappears until you notice how effortlessly a page reads. Tight rhythm, optical alignment, and restrained contrast turn dense information into something quiet and legible. When scale and measure are tuned together, every breakpoint feels intentional rather than squeezed.',
};

function wordCount(text) {
  return String(text).trim().split(/\s+/).filter(Boolean).length;
}

function readMark(store) {
  return {
    padding: Number(store.control('mark.padding')),
    lockupSize: Number(store.control('mark.lockupSize')),
    points: Number(store.control('mark.points')),
    innerRatio: Number(store.control('mark.innerRatio')),
    angle: Number(store.control('mark.angle')),
    strokeWidth: Number(store.control('mark.strokeWidth')),
    style: String(store.control('mark.style')),
  };
}

function readOklch(get) {
  return `oklch(${Number(get('surface.oklchL')).toFixed(3)} ${Number(get('surface.oklchC')).toFixed(3)} ${get('surface.oklchH')})`;
}

function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}

function hexToRgb(hex) {
  const m = String(hex ?? '').trim().match(/^#([0-9a-fA-F]{6})$/);
  if (!m) return [220, 232, 245];
  const v = Number.parseInt(m[1], 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}

function hash2(ix, iy) {
  let h = Math.imul(ix + 11, 374761393) ^ Math.imul(iy + 23, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function valueNoise2(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm2(x, y) {
  return (
    0.58 * valueNoise2(x, y) +
    0.29 * valueNoise2(x * 2.03 + 11.4, y * 2.03 - 7.1) +
    0.13 * valueNoise2(x * 4.07 - 3.2, y * 4.07 + 19.3)
  );
}

function volumeDensityAt(nx, ny, detail, softness, density) {
  const noise = fbm2(nx * detail * 0.55 + 4.2, ny * detail * 0.55 + 7.6);
  const dist = Math.hypot(nx * 0.92, ny * 1.12) + (noise - 0.5) * 0.42;
  const edgeR = 0.68;
  const half = Math.max(0.02, softness);
  const t = clamp((dist - (edgeR - half)) / (half * 2), 0, 1);
  const mask = 1 - t * t * (3 - 2 * t);
  const billow = 0.48 + 0.52 * noise;
  return mask * billow * (density / 10);
}

function createVolumePreview() {
  return {
    height: 'medium',
    backdrop: 'dark',
    mount(container, store) {
      const canvas = document.createElement('canvas');
      canvas.setAttribute('data-interactive', 'true');
      canvas.setAttribute('aria-label', 'Volumetric cross-section and draggable density profile');
      canvas.style.cssText = 'width:100%;height:96px;display:block;touch-action:none;cursor:crosshair';
      container.replaceChildren(canvas);

      const off = document.createElement('canvas');
      const OW = 84;
      const OH = 56;
      off.width = OW;
      off.height = OH;
      const octx = off.getContext('2d');
      const img = octx.createImageData(OW, OH);

      let dragging = false;
      let plotBox = { x: 0, y: 0, w: 1, h: 1 };

      function draw() {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const cssW = Math.max(240, Math.round(canvas.clientWidth || container.clientWidth || 300));
        const cssH = 96;
        if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
          canvas.width = Math.round(cssW * dpr);
          canvas.height = Math.round(cssH * dpr);
        }
        const ctx = canvas.getContext('2d');
        ctx.save();
        ctx.scale(dpr, dpr);
        ctx.clearRect(0, 0, cssW, cssH);

        const density = Number(store.control('volume.density'));
        const softness = Number(store.control('volume.softness'));
        const absorption = Number(store.control('volume.absorption'));
        const detail = Number(store.control('volume.detail'));
        const scatter = Number(store.control('volume.scatter'));
        const [tr, tg, tb] = hexToRgb(store.control('volume.tint'));

        // Left half: volumetric slice with Beer-Lambert self-shadowing + forward scatter.
        const data = img.data;
        const lx = -0.64;
        const ly = -0.76;
        for (let py = 0; py < OH; py += 1) {
          const ny = (py / (OH - 1)) * 2 - 1;
          for (let px = 0; px < OW; px += 1) {
            const nx = (px / (OW - 1)) * 2 - 1;
            const rho = volumeDensityAt(nx, ny, detail, softness, density);
            const idx = (py * OW + px) * 4;
            if (rho <= 0.004) {
              data[idx] = 0;
              data[idx + 1] = 0;
              data[idx + 2] = 0;
              data[idx + 3] = 0;
              continue;
            }
            let occ = 0;
            for (let s = 1; s <= 4; s += 1) {
              occ += volumeDensityAt(nx + lx * s * 0.14, ny + ly * s * 0.14, detail, softness, density);
            }
            const direct = Math.exp(-occ * absorption * 0.32);
            const rim = Math.exp(-rho * 1.6) * scatter * 0.65;
            const shade = clamp(0.16 + direct * 0.84 + rim, 0, 1.25);
            const alpha = clamp(1 - Math.exp(-rho * 1.9), 0, 1);
            data[idx] = Math.round(clamp(tr * shade, 0, 255));
            data[idx + 1] = Math.round(clamp(tg * shade, 0, 255));
            data[idx + 2] = Math.round(clamp(tb * shade, 0, 255));
            data[idx + 3] = Math.round(alpha * 255);
          }
        }
        octx.putImageData(img, 0, 0);

        const gap = 12;
        const leftW = Math.floor((cssW - gap) * 0.5);
        const rightX = leftW + gap;
        const rightW = cssW - rightX;

        ctx.save();
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(off, 0, 4, leftW, cssH - 8);
        ctx.restore();

        // Subtle divider between slice and profile.
        ctx.strokeStyle = 'rgba(255,255,255,0.08)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(leftW + gap / 2, 8);
        ctx.lineTo(leftW + gap / 2, cssH - 8);
        ctx.stroke();

        // Right half: radial density & transmittance profile + draggable knee handle.
        const padX = 8;
        const padY = 12;
        const pw = Math.max(40, rightW - padX * 2);
        const ph = cssH - padY * 2;
        plotBox = { x: rightX + padX, y: padY, w: pw, h: ph };

        const xOf = t => plotBox.x + t * plotBox.w;
        const yOf = v => plotBox.y + (1 - clamp(v, 0, 1)) * plotBox.h;

        // Reference guides (0 and 0.5).
        ctx.strokeStyle = 'rgba(255,255,255,0.12)';
        ctx.beginPath();
        ctx.moveTo(plotBox.x, yOf(0));
        ctx.lineTo(plotBox.x + plotBox.w, yOf(0));
        ctx.stroke();

        ctx.save();
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = 'rgba(255,255,255,0.12)';
        ctx.beginPath();
        ctx.moveTo(plotBox.x, yOf(0.5));
        ctx.lineTo(plotBox.x + plotBox.w, yOf(0.5));
        ctx.stroke();
        ctx.restore();

        const peak = clamp(density / 18, 0.03, 1);
        const edgeCenter = 0.56;
        const halfW = Math.max(0.04, softness);

        const profileAt = u => {
          const t = clamp((u - (edgeCenter - halfW)) / (halfW * 2), 0, 1);
          return peak * (1 - t * t * (3 - 2 * t));
        };

        // Transmittance curve (Beer-Lambert attenuation through slab).
        ctx.beginPath();
        let depthAcc = 0;
        const steps = 48;
        for (let i = 0; i <= steps; i += 1) {
          const u = i / steps;
          depthAcc += profileAt(u) * (1 / steps) * 18;
          const trans = Math.exp(-depthAcc * absorption * 0.08);
          const x = xOf(u);
          const y = yOf(trans);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = `rgba(${tr},${tg},${tb},0.35)`;
        ctx.lineWidth = 1.25;
        ctx.stroke();

        // Vertical edge zero-crossing hairline + dashed wobble envelopes + contrast band.
        const wobble = clamp(detail * 0.015, 0.04, 0.16);
        const contrastSpread = clamp(0.18 + scatter * 0.25, 0.14, 0.42);
        const edgeX = xOf(edgeCenter);
        ctx.strokeStyle = 'rgba(255,255,255,0.14)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(edgeX, plotBox.y);
        ctx.lineTo(edgeX, plotBox.y + plotBox.h);
        ctx.stroke();

        // Shaded contrast band around the density curve.
        ctx.beginPath();
        for (let i = 0; i <= steps; i += 1) {
          const u = i / steps;
          const v = clamp(profileAt(u) * (1 + contrastSpread * 0.5), 0, 1);
          if (i === 0) ctx.moveTo(xOf(u), yOf(v));
          else ctx.lineTo(xOf(u), yOf(v));
        }
        for (let i = steps; i >= 0; i -= 1) {
          const u = i / steps;
          const v = clamp(profileAt(u) * (1 - contrastSpread * 0.5), 0, 1);
          ctx.lineTo(xOf(u), yOf(v));
        }
        ctx.closePath();
        ctx.fillStyle = `rgba(${tr},${tg},${tb},0.13)`;
        ctx.fill();

        // Dashed wobble bounds (±wobble around edge center).
        ctx.save();
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = `rgba(${tr},${tg},${tb},0.34)`;
        ctx.lineWidth = 1;
        for (const shift of [-wobble, wobble]) {
          ctx.beginPath();
          for (let i = 0; i <= steps; i += 1) {
            const u = i / steps;
            const x = xOf(u);
            const y = yOf(profileAt(u + shift));
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
        ctx.restore();

        // Main density profile stroke.
        ctx.beginPath();
        for (let i = 0; i <= steps; i += 1) {
          const u = i / steps;
          const x = xOf(u);
          const y = yOf(profileAt(u));
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = `rgb(${tr},${tg},${tb})`;
        ctx.lineWidth = 1.75;
        ctx.stroke();

        // Draggable handle at (falloff softness, peak density).
        const softNorm = (softness - 0.04) / (0.45 - 0.04);
        const hx = xOf(0.14 + softNorm * 0.72);
        const hy = yOf(peak);
        ctx.beginPath();
        ctx.arc(hx, hy, dragging ? 5.5 : 4.5, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = 'rgba(0,0,0,0.65)';
        ctx.stroke();

        ctx.restore();
      }

      function applyPointer(event) {
        const rect = canvas.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        const u = clamp((x - plotBox.x) / plotBox.w, 0, 1);
        const v = clamp(1 - (y - plotBox.y) / plotBox.h, 0, 1);
        const softNorm = clamp((u - 0.14) / 0.72, 0, 1);
        const nextSoft = Math.round((0.04 + softNorm * (0.45 - 0.04)) * 100) / 100;
        const nextDens = Math.round((0.5 + v * (18 - 0.5)) * 10) / 10;
        store.batch({ 'volume.softness': nextSoft, 'volume.density': nextDens });
      }

      canvas.addEventListener('pointerdown', event => {
        const rect = canvas.getBoundingClientRect();
        if (event.clientX - rect.left < plotBox.x - 10) return;
        event.preventDefault();
        dragging = true;
        canvas.setPointerCapture?.(event.pointerId);
        applyPointer(event);
      });
      canvas.addEventListener('pointermove', event => {
        if (!dragging) return;
        applyPointer(event);
      });
      const endDrag = () => {
        if (!dragging) return;
        dragging = false;
        draw();
      };
      canvas.addEventListener('pointerup', endDrag);
      canvas.addEventListener('pointercancel', endDrag);

      draw();
      return {
        update: draw,
        destroy() { dragging = false; },
      };
    },
  };
}

// Pure chromeless scroll track model & renderer (hang blocks, morph arches, snap bars).
const TRACK_SLOTS = ['01', '02', '03', '04', '05', '06'];

function smoothstep(a, b, x) {
  const t = clamp((x - a) / Math.max(1e-5, b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

function makeTrackModel(store, scrollPosRef) {
  const hang = () => Math.max(0, Number(store.control('scroll.hang')));
  const morph = () => Math.max(0.1, Number(store.control('scroll.morph')));
  const hangAt = n => (n === 0 ? 0 : hang());
  const slotStart = n => {
    let s = 0;
    for (let k = 0; k < n; k += 1) s += hangAt(k) + morph();
    return s;
  };
  const trackLength = () => {
    const last = TRACK_SLOTS.length - 1;
    return slotStart(last) + hangAt(last);
  };
  const progressFromScroll = pos => {
    const last = TRACK_SLOTS.length - 1;
    const m = morph();
    for (let n = 0; n < last; n += 1) {
      const a = slotStart(n);
      const b = a + hangAt(n);
      if (pos <= b) return n;
      if (pos < b + m) return n + (pos - b) / m;
    }
    return last;
  };
  return {
    slots: () => TRACK_SLOTS,
    hangAt,
    morph,
    slotStart,
    trackLength,
    scroll: () => clamp(scrollPosRef.scroll, 0, trackLength()),
    cloudScroll: () => clamp(scrollPosRef.cloud, 0, trackLength()),
    progress: () => progressFromScroll(clamp(scrollPosRef.cloud, 0, trackLength())),
  };
}

function drawWingsTrack(ctx, model, store, rect, h, snapRange) {
  const TOP = 10;
  const base = h - 10;
  const H = Math.max(12, base - TOP);
  const W = rect.w;
  const len = Math.max(0.01, model.trackLength());
  const X = v => (v / len) * W;
  const curve = Number(store.control('dispersal.curve'));
  const burst = t => Math.pow(Math.max(Math.sin(t * Math.PI), 0), curve);

  const names = model.slots();
  const last = names.length - 1;
  const m = model.morph();
  const raw = model.progress();
  const progress = Math.abs(raw - Math.round(raw)) < 0.004 ? Math.round(raw) : raw;
  const i = clamp(Math.floor(progress), 0, last);
  const f = progress - i;
  const flatAt = n => n === 0;

  ctx.save();
  ctx.translate(rect.x, 0);
  ctx.beginPath();
  ctx.rect(0, 0, W, h);
  ctx.clip();

  names.forEach((_, n) => {
    const a = model.slotStart(n);
    const b = a + model.hangAt(n);
    if (b > a) {
      ctx.fillStyle = 'rgba(255,255,255,0.09)';
      ctx.fillRect(X(a), TOP, X(b) - X(a), H);
    }
    if (n < last) {
      ctx.strokeStyle = 'rgba(255,255,255,0.42)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      for (let q = 0; q <= 28; q += 1) {
        const u = q / 28;
        const px = X(b + u * m);
        const py = base - (flatAt(n) ? 0 : burst(u)) * H;
        if (q === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    if (snapRange !== null && b > a) {
      const mid = (a + b) / 2;
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 1.75;
      ctx.beginPath();
      ctx.moveTo(X(clamp(mid - snapRange, 0, len)), TOP + 3.5);
      ctx.lineTo(X(clamp(mid + snapRange, 0, len)), TOP + 3.5);
      ctx.stroke();
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(X(mid), TOP);
      ctx.lineTo(X(mid), TOP + 7);
      ctx.stroke();
    }
  });

  // Baseline.
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, base + 0.5);
  ctx.lineTo(W, base + 0.5);
  ctx.stroke();

  // Scroll line.
  const scroll = model.scroll();
  const xs = X(scroll);
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(xs, TOP);
  ctx.lineTo(xs, base);
  ctx.stroke();

  // Cloud dot riding the burst arch.
  const start = model.slotStart(i);
  const where = f > 0 ? start + model.hangAt(i) + f * m : clamp(model.cloudScroll(), start, start + model.hangAt(i));
  const dotY = f > 0 && !flatAt(i) ? base - burst(f) * H : base;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(X(where), dotY, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
  return { i, f, flatAt };
}

function createDispersalPreview() {
  return {
    height: 'medium',
    backdrop: 'dark',
    mount(container, store) {
      const canvas = document.createElement('canvas');
      canvas.setAttribute('data-interactive', 'true');
      canvas.setAttribute('aria-label', 'Volumetric dispersal breakup preview and burst curve');
      canvas.style.cssText = 'width:100%;height:104px;display:block;touch-action:none;cursor:pointer';
      container.replaceChildren(canvas);

      const off = document.createElement('canvas');
      const OW = 84;
      const OH = 56;
      off.width = OW;
      off.height = OH;
      const octx = off.getContext('2d');
      const img = octx.createImageData(OW, OH);

      let sideRect = { x: 0, w: 1 };
      let rafId = 0;
      let startAt = performance.now();
      let lastDrawAt = 0;

      function draw(now = performance.now()) {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const cssW = Math.max(240, Math.round(canvas.clientWidth || container.clientWidth || 300));
        const cssH = 104;
        if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
          canvas.width = Math.round(cssW * dpr);
          canvas.height = Math.round(cssH * dpr);
        }
        const ctx = canvas.getContext('2d');
        ctx.save();
        ctx.scale(dpr, dpr);
        ctx.clearRect(0, 0, cssW, cssH);

        const elapsed = (now - startAt) / 1000;
        const held = Boolean(store.control('dispersal.preview'));
        const curve = Number(store.control('dispersal.curve'));
        const expand = Number(store.control('dispersal.expand'));
        const drift = Number(store.control('dispersal.drift'));
        const driftScale = Number(store.control('dispersal.driftScale'));
        const driftSpeed = Number(store.control('dispersal.driftSpeed'));
        const fracture = Number(store.control('dispersal.fracture'));
        const fractureScale = Number(store.control('dispersal.fractureScale'));
        const fractureBias = Number(store.control('dispersal.fractureBias'));
        const fragments = Number(store.control('dispersal.fragments'));
        const fragmentCut = Number(store.control('dispersal.fragmentCut'));
        const fragmentSoft = Number(store.control('dispersal.fragmentSoft'));
        const thinning = Number(store.control('dispersal.thinning'));
        const swirl = Number(store.control('dispersal.swirl'));
        const lift = Number(store.control('dispersal.lift'));

        const burstFn = t => Math.pow(Math.max(Math.sin(t * Math.PI), 0), curve);
        const cycle = (elapsed * 0.28) % 1;
        const b = held ? 1 : burstFn(cycle);

        // Left: animated volumetric fracture & wisp field responding to all dispersal controls.
        const data = img.data;
        const tAnim = elapsed * driftSpeed * 0.35;
        const baseR = 0.52 + expand * b * 0.16;
        const alphaScale = clamp(1 - thinning * b * 0.78, 0.18, 1);

        for (let py = 0; py < OH; py += 1) {
          const ny0 = (py / (OH - 1)) * 2 - 1;
          for (let px = 0; px < OW; px += 1) {
            const nx0 = (px / (OW - 1)) * 2 - 1;
            const idx = (py * OW + px) * 4;

            // Swirl & vertical lift during dispersal.
            const rad0 = Math.hypot(nx0, ny0);
            const ang = Math.atan2(ny0, nx0) + swirl * b * 0.45 * (0.4 + rad0);
            let ux = Math.cos(ang) * rad0;
            let uy = Math.sin(ang) * rad0 - lift * b * 0.18;

            // Drift noise displacement.
            if (drift > 0.001) {
              const dn = fbm2(ux * driftScale + tAnim, uy * driftScale - tAnim * 0.6) - 0.5;
              const dn2 = fbm2(ux * driftScale - tAnim * 0.5 + 9.2, uy * driftScale + tAnim + 3.7) - 0.5;
              ux += dn * drift * b * 0.38;
              uy += dn2 * drift * b * 0.38;
            }

            // Base distance + crisp fracture cut & wisp modulation.
            const fracNoise = fbm2(ux * fractureScale * 0.55 + tAnim * 0.4, uy * fractureScale * 0.55 - tAnim * 0.25);
            const fineNoise = fbm2(ux * fractureScale * 1.15 - tAnim * 0.3 + 5.1, uy * fractureScale * 1.15 + tAnim * 0.2);
            const d = Math.hypot(ux * 0.86, uy * 1.06) - baseR + (fracNoise - fractureBias) * (0.28 + fracture * 0.95) * b;
            let density = (1 - smoothstep(-0.14, 0.18, d)) * (0.58 + 0.42 * fineNoise);

            // Fragmentation into separate wisps.
            if (fragments > 0.005 && density > 0.004) {
              const wisp = fbm2(ux * 4.2 + 12.1 + tAnim * 0.55, uy * 4.2 - 6.4);
              const soft = Math.max(0.03, fragmentSoft * 0.45);
              const wMask = smoothstep(fragmentCut - soft, fragmentCut + soft, wisp);
              density *= (1 - fragments * b * 0.92) + fragments * b * 0.92 * wMask;
            }

            const a = clamp(density * alphaScale * 1.15, 0, 1);
            if (a <= 0.006) {
              data[idx] = 0;
              data[idx + 1] = 0;
              data[idx + 2] = 0;
              data[idx + 3] = 0;
              continue;
            }
            const lum = Math.round(clamp(135 + fracNoise * 95 + fineNoise * 35, 110, 255));
            data[idx] = Math.round(lum * 0.94);
            data[idx + 1] = Math.round(lum * 0.97);
            data[idx + 2] = lum;
            data[idx + 3] = Math.round(a * 235);
          }
        }
        octx.putImageData(img, 0, 0);

        const gap = 12;
        const leftW = Math.floor((cssW - gap) * 0.56);
        sideRect = { x: leftW + gap, w: cssW - (leftW + gap) };

        ctx.save();
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(off, 0, 4, leftW, cssH - 8);
        ctx.restore();

        // Divider.
        ctx.strokeStyle = 'rgba(255,255,255,0.08)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(leftW + gap / 2, 10);
        ctx.lineTo(leftW + gap / 2, cssH - 10);
        ctx.stroke();

        // Right: pure chromeless burst arch sin(pi*t)^curve.
        const TOP = 12;
        const base = cssH - 12;
        const H = Math.max(12, base - TOP);
        const W = sideRect.w;

        ctx.save();
        ctx.translate(sideRect.x, 0);
        ctx.beginPath();
        ctx.rect(0, 0, W, cssH);
        ctx.clip();

        ctx.strokeStyle = 'rgba(255,255,255,0.16)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, base + 0.5);
        ctx.lineTo(W, base + 0.5);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(0, base);
        for (let q = 0; q <= 44; q += 1) {
          const u = q / 44;
          ctx.lineTo(u * W, base - burstFn(u) * H);
        }
        ctx.lineTo(W, base);
        ctx.closePath();
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fill();

        ctx.strokeStyle = 'rgba(255,255,255,0.9)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let q = 0; q <= 44; q += 1) {
          const u = q / 44;
          const px = u * W;
          const py = base - burstFn(u) * H;
          if (q === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();

        if (held) {
          ctx.save();
          ctx.strokeStyle = 'rgba(255,255,255,0.42)';
          ctx.setLineDash([3, 3]);
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(0, TOP + 0.5);
          ctx.lineTo(W, TOP + 0.5);
          ctx.stroke();
          ctx.restore();
        } else {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(cycle * W, base - b * H, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
        ctx.restore();
      }

      function loop(now) {
        if (now - lastDrawAt >= 48) {
          lastDrawAt = now;
          draw(now);
        }
        rafId = requestAnimationFrame(loop);
      }

      canvas.addEventListener('pointerdown', event => {
        const rect = canvas.getBoundingClientRect();
        if (event.clientX - rect.left >= sideRect.x) {
          event.preventDefault();
          store.set('dispersal.preview', store.control('dispersal.preview') ? 0 : 1);
        }
      });

      draw();
      rafId = requestAnimationFrame(loop);
      return {
        update: () => draw(performance.now()),
        destroy() {
          cancelAnimationFrame(rafId);
          rafId = 0;
        },
      };
    },
  };
}

function createScrollPreview(trackState) {
  return {
    height: 'medium',
    backdrop: 'dark',
    mount(container, store) {
      const canvas = document.createElement('canvas');
      canvas.setAttribute('data-interactive', 'true');
      canvas.setAttribute('aria-label', 'Scroll track with hang, morph, snap zones, and snap glide curve');
      canvas.style.cssText = 'width:100%;height:104px;display:block;touch-action:none;cursor:ew-resize';
      container.replaceChildren(canvas);

      const model = makeTrackModel(store, trackState);
      let dragging = false;
      let glideRaf = 0;
      let restTimer = 0;
      let stripRect = { x: 0, w: 1 };

      function stopGlide() {
        if (restTimer) {
          clearTimeout(restTimer);
          restTimer = 0;
        }
        if (glideRaf) {
          cancelAnimationFrame(glideRaf);
          glideRaf = 0;
        }
      }

      function draw() {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const cssW = Math.max(240, Math.round(canvas.clientWidth || container.clientWidth || 300));
        const cssH = 104;
        if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
          canvas.width = Math.round(cssW * dpr);
          canvas.height = Math.round(cssH * dpr);
        }
        const ctx = canvas.getContext('2d');
        ctx.save();
        ctx.scale(dpr, dpr);
        ctx.clearRect(0, 0, cssW, cssH);

        const gap = 12;
        const unit = (cssW - gap) / 3.4;
        stripRect = { x: 0, w: Math.floor(unit * 2.4) };
        const sideRect = { x: stripRect.w + gap, w: cssW - (stripRect.w + gap) };

        const snapOn = Boolean(store.control('scroll.snap'));
        const snapRange = snapOn ? Number(store.control('scroll.snapRange')) : null;
        drawWingsTrack(ctx, model, store, stripRect, cssH, snapRange);

        // Right panel: pure rest-then-glide cubic S-curve (chromeless).
        const TOP = 10;
        const base = cssH - 10;
        const H = Math.max(12, base - TOP);
        const W = sideRect.w;
        const rest = Number(store.control('scroll.snapDelay'));
        const glide = Math.max(0.05, Number(store.control('scroll.snapTime')));
        const total = rest + glide;

        ctx.save();
        ctx.translate(sideRect.x, 0);
        ctx.beginPath();
        ctx.rect(0, 0, W, cssH);
        ctx.clip();

        ctx.strokeStyle = 'rgba(255,255,255,0.16)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, base + 0.5);
        ctx.lineTo(W, base + 0.5);
        ctx.stroke();

        if (snapOn) {
          const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(2 - 2 * t, 3) / 2);
          const xSec = sec => (sec / total) * W;
          if (rest > 0) {
            ctx.save();
            ctx.strokeStyle = 'rgba(255,255,255,0.35)';
            ctx.setLineDash([3, 3]);
            ctx.beginPath();
            ctx.moveTo(xSec(rest), TOP);
            ctx.lineTo(xSec(rest), base);
            ctx.stroke();
            ctx.restore();
          }
          ctx.strokeStyle = 'rgba(255,255,255,0.9)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(0, base);
          for (let q = 0; q <= 32; q += 1) {
            const u = q / 32;
            ctx.lineTo(xSec(rest + u * glide), base - ease(u) * H);
          }
          ctx.stroke();
        } else {
          ctx.save();
          ctx.strokeStyle = 'rgba(255,255,255,0.22)';
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(0, base - H * 0.5);
          ctx.lineTo(W, base - H * 0.5);
          ctx.stroke();
          ctx.restore();
        }

        ctx.restore();
        ctx.restore();
      }

      function applyPointer(event) {
        const rect = canvas.getBoundingClientRect();
        const u = clamp((event.clientX - rect.left - stripRect.x) / Math.max(1, stripRect.w), 0, 1);
        const pos = u * model.trackLength();
        trackState.scroll = pos;
        trackState.cloud = pos;
        draw();
      }

      function maybeSnap() {
        if (!store.control('scroll.snap')) return;
        const snapRange = Number(store.control('scroll.snapRange'));
        const restMs = Math.min(400, Number(store.control('scroll.snapDelay')) * 250);
        const glideMs = Math.min(700, Math.max(140, Number(store.control('scroll.snapTime')) * 260));
        let target = null;
        let best = Infinity;
        for (let n = 1; n < TRACK_SLOTS.length; n += 1) {
          const mid = model.slotStart(n) + model.hangAt(n) / 2;
          const d = Math.abs(trackState.scroll - mid);
          if (d <= snapRange && d < best) {
            best = d;
            target = mid;
          }
        }
        if (target == null || Math.abs(target - trackState.scroll) < 0.01) return;
        stopGlide();
        const runGlide = () => {
          const from = trackState.cloud;
          const start = performance.now();
          const step = now => {
            const t = clamp((now - start) / glideMs, 0, 1);
            const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(2 - 2 * t, 3) / 2;
            trackState.cloud = from + (target - from) * eased;
            trackState.scroll = trackState.cloud;
            draw();
            if (t < 1) glideRaf = requestAnimationFrame(step);
            else glideRaf = 0;
          };
          glideRaf = requestAnimationFrame(step);
        };
        if (restMs > 0) restTimer = setTimeout(runGlide, restMs);
        else runGlide();
      }

      canvas.addEventListener('pointerdown', event => {
        const rect = canvas.getBoundingClientRect();
        if (event.clientX - rect.left > stripRect.x + stripRect.w + 4) return;
        event.preventDefault();
        stopGlide();
        dragging = true;
        canvas.setPointerCapture?.(event.pointerId);
        applyPointer(event);
      });
      canvas.addEventListener('pointermove', event => {
        if (!dragging) return;
        applyPointer(event);
      });
      const endDrag = () => {
        if (!dragging) return;
        dragging = false;
        draw();
        maybeSnap();
      };
      canvas.addEventListener('pointerup', endDrag);
      canvas.addEventListener('pointercancel', endDrag);

      draw();
      return {
        update: draw,
        destroy() {
          dragging = false;
          stopGlide();
        },
      };
    },
  };
}

function createDivePreview() {
  return {
    height: 'medium',
    backdrop: 'dark',
    mount(container, store) {
      const canvas = document.createElement('canvas');
      canvas.setAttribute('data-interactive', 'true');
      canvas.setAttribute('aria-label', 'Infinitely looping dive timeline, progress curves, and live waveform trace');
      canvas.style.cssText = 'width:100%;height:104px;display:block;touch-action:none;cursor:ew-resize';
      container.replaceChildren(canvas);

      const TRACE_SEC = 10;
      const samples = [];
      let dragging = false;
      let rafId = 0;
      let lineRect = { x: 0, w: 1 };
      let curvesRect = { x: 0, w: 1 };
      const mountSec = performance.now() / 1000;

      function cycleAt(sec, din, dout) {
        const restTop = 0.14;
        const restBot = 0.22;
        const period = Math.max(0.6, din + restTop + dout + restBot);
        const phase = ((sec % period) + period) % period;
        if (phase < din) return { value: phase / din, falling: false };
        if (phase < din + restTop) return { value: 1, falling: false };
        if (phase < din + restTop + dout) return { value: 1 - (phase - din - restTop) / dout, falling: true };
        return { value: 0, falling: false };
      }

      // Pre-seed scrolling trace so Panel 3 opens with a live undulating waveform.
      {
        const din = Math.max(0.2, Number(store.control('dive.in')));
        const dout = Math.max(0.2, Number(store.control('dive.out')));
        for (let dt = TRACE_SEC; dt >= 0; dt -= 0.08) {
          const t = mountSec - dt;
          samples.push({ t, v: cycleAt(t, din, dout).value });
        }
      }

      function recordSample(nowSec, val) {
        if (samples.length && nowSec - samples[samples.length - 1].t < 0.04) {
          samples[samples.length - 1].v = val;
        } else {
          samples.push({ t: nowSec, v: val });
        }
        while (samples.length && nowSec - samples[0].t > TRACE_SEC) samples.shift();
      }

      function draw(nowMs = performance.now()) {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const cssW = Math.max(240, Math.round(canvas.clientWidth || container.clientWidth || 300));
        const cssH = 104;
        if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
          canvas.width = Math.round(cssW * dpr);
          canvas.height = Math.round(cssH * dpr);
        }
        const ctx = canvas.getContext('2d');
        ctx.save();
        ctx.scale(dpr, dpr);
        ctx.clearRect(0, 0, cssW, cssH);

        const gap = 10;
        const unit = (cssW - gap * 2) / 3.25;
        lineRect = { x: 0, w: Math.floor(unit * 1.0) };
        curvesRect = { x: lineRect.w + gap, w: Math.floor(unit * 1.35) };
        const liveRect = { x: curvesRect.x + curvesRect.w + gap, w: cssW - (curvesRect.x + curvesRect.w + gap) };

        const TOP = 10;
        const base = cssH - 10;
        const H = Math.max(12, base - TOP);

        const din = Math.max(0.2, Number(store.control('dive.in')));
        const dout = Math.max(0.2, Number(store.control('dive.out')));
        const fadeAt = Number(store.control('dive.fadeAt'));
        const hold = Number(store.control('dive.hold'));
        const nowSec = nowMs / 1000;

        let cur;
        let falling = false;
        if (dragging) {
          cur = hold;
        } else {
          const st = cycleAt(nowSec, din, dout);
          cur = st.value;
          falling = st.falling;
        }
        recordSample(nowSec, cur);

        // --- Panel 1: timeline triangle (pure chromeless) ---
        ctx.save();
        ctx.translate(lineRect.x, 0);
        ctx.beginPath();
        ctx.rect(0, 0, lineRect.w, cssH);
        ctx.clip();
        const W1 = lineRect.w;
        const T = Math.max(0.1, din + dout);
        const X1 = t => (t / T) * W1;
        const Y1 = v => base - v * H;

        ctx.strokeStyle = 'rgba(255,255,255,0.16)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, base + 0.5);
        ctx.lineTo(W1, base + 0.5);
        ctx.moveTo(X1(din), TOP);
        ctx.lineTo(X1(din), base);
        ctx.stroke();

        // Dashed hold reference line.
        ctx.save();
        ctx.strokeStyle = 'rgba(255,255,255,0.34)';
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(0, Y1(hold));
        ctx.lineTo(W1, Y1(hold));
        ctx.stroke();
        ctx.restore();

        // Fade markers on both legs.
        ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        for (const t of [din * fadeAt, din + dout * (1 - fadeAt)]) {
          ctx.beginPath();
          ctx.moveTo(X1(t), Y1(fadeAt));
          ctx.lineTo(X1(t), base);
          ctx.stroke();
        }

        // Triangle ramp.
        ctx.strokeStyle = 'rgba(255,255,255,0.9)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(0, base);
        ctx.lineTo(X1(din), TOP);
        ctx.lineTo(W1, base);
        ctx.stroke();

        // Live dot climbing & descending.
        const dotX = falling ? X1(din + dout * (1 - cur)) : X1(din * cur);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(dotX, Y1(cur), 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // --- Panel 2: fray, erode, wear, fade by progress (pure chromeless) ---
        ctx.save();
        ctx.translate(curvesRect.x, 0);
        ctx.beginPath();
        ctx.rect(0, 0, curvesRect.w, cssH);
        ctx.clip();
        const W2 = curvesRect.w;
        const fray = Number(store.control('dive.fray'));
        const erode = Number(store.control('dive.erode'));
        const wear = Number(store.control('dive.wear'));
        const spread = d => d * d * (3 - 2 * d);
        const frayAt = d => smoothstep(0, 0.45, d);
        const series = [
          { fn: d => frayAt(d) * fray, stroke: 'rgba(255,255,255,0.92)', dash: [] },
          { fn: d => frayAt(d) * erode, stroke: 'rgba(255,255,255,0.75)', dash: [4, 3] },
          { fn: d => Math.pow(spread(d), 3) * wear, stroke: 'rgba(255,255,255,0.65)', dash: [1.5, 2.5] },
          { fn: d => 1 - smoothstep(Math.min(fadeAt, 0.98), 1, d), stroke: 'rgba(255,255,255,0.36)', dash: [] },
        ];
        const top = Math.max(1, fray, erode, wear);
        const Y2 = v => base - (v / top) * H;

        ctx.strokeStyle = 'rgba(255,255,255,0.16)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, base + 0.5);
        ctx.lineTo(W2, base + 0.5);
        ctx.stroke();

        for (const s of series) {
          ctx.save();
          ctx.strokeStyle = s.stroke;
          ctx.lineWidth = 1.35;
          ctx.setLineDash(s.dash);
          ctx.beginPath();
          for (let q = 0; q <= 40; q += 1) {
            const d = q / 40;
            const px = d * W2;
            const py = Y2(s.fn(d));
            if (q === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
          ctx.restore();
        }

        // Live sweeping vertical cursor.
        ctx.strokeStyle = 'rgba(255,255,255,0.88)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cur * W2, TOP);
        ctx.lineTo(cur * W2, base);
        ctx.stroke();
        ctx.restore();

        // --- Panel 3: live scrolling wave trace (pure chromeless) ---
        ctx.save();
        ctx.translate(liveRect.x, 0);
        ctx.beginPath();
        ctx.rect(0, 0, liveRect.w, cssH);
        ctx.clip();
        const W3 = liveRect.w;

        ctx.strokeStyle = 'rgba(255,255,255,0.16)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, TOP + 0.5);
        ctx.lineTo(W3, TOP + 0.5);
        ctx.moveTo(0, base + 0.5);
        ctx.lineTo(W3, base + 0.5);
        ctx.stroke();

        if (samples.length > 1) {
          ctx.strokeStyle = 'rgba(255,255,255,0.9)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          let lastX = W3;
          let lastY = base - cur * H;
          samples.forEach((pt, idx) => {
            const x = W3 - ((nowSec - pt.t) / TRACE_SEC) * W3;
            const y = base - pt.v * H;
            if (idx === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
            lastX = x;
            lastY = y;
          });
          ctx.stroke();

          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(lastX, lastY, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        ctx.restore();
      }

      function loop(now) {
        draw(now);
        rafId = requestAnimationFrame(loop);
      }

      function applyScrub(event) {
        const rect = canvas.getBoundingClientRect();
        const lx = event.clientX - rect.left;
        let next = null;
        if (lx >= curvesRect.x - 6 && lx <= curvesRect.x + curvesRect.w + 6) {
          next = clamp((lx - curvesRect.x) / Math.max(1, curvesRect.w), 0, 1);
        } else if (lx <= lineRect.w + 6) {
          next = clamp(1 - (event.clientY - rect.top - 10) / Math.max(1, 104 - 20), 0, 1);
        }
        if (next === null) return;
        store.set('dive.hold', Math.round(next * 100) / 100);
      }

      canvas.addEventListener('pointerdown', event => {
        const rect = canvas.getBoundingClientRect();
        if (event.clientX - rect.left > curvesRect.x + curvesRect.w + 6) return;
        event.preventDefault();
        dragging = true;
        canvas.setPointerCapture?.(event.pointerId);
        applyScrub(event);
      });
      canvas.addEventListener('pointermove', event => {
        if (!dragging) return;
        applyScrub(event);
      });
      const endDrag = () => {
        if (!dragging) return;
        dragging = false;
        draw();
      };
      canvas.addEventListener('pointerup', endDrag);
      canvas.addEventListener('pointercancel', endDrag);

      draw();
      rafId = requestAnimationFrame(loop);
      return {
        update: () => draw(performance.now()),
        destroy() {
          dragging = false;
          cancelAnimationFrame(rafId);
          rafId = 0;
        },
      };
    },
  };
}

const RENDER_KEYS = [
  'render.engine',
  'render.samples',
  'render.resolution',
  'render.lens',
  'render.sunAzimuth',
  'render.sunElevation',
  'render.environment',
];

function formatBlenderCli(get) {
  const engine = get('render.engine') === 'eevee' ? 'BLENDER_EEVEE_NEXT' : 'CYCLES';
  return `blender -b scene.blend -E ${engine} -- --samples ${get('render.samples')} --res ${get('render.resolution')} --lens ${get('render.lens')} --sun ${get('render.sunAzimuth')},${get('render.sunElevation')} --world ${get('render.environment')}`;
}

function createRenderPreview(getRenderState) {
  return {
    height: 'medium',
    backdrop: 'dark',
    mount(container, store) {
      const canvas = document.createElement('canvas');
      canvas.setAttribute('data-interactive', 'true');
      canvas.setAttribute('aria-label', 'Interactive sun rig dial and headless studio render proxy');
      canvas.style.cssText = 'width:100%;height:96px;display:block;touch-action:none;cursor:grab';
      container.replaceChildren(canvas);

      let dragging = false;
      let dial = { cx: 48, cy: 48, r: 34 };

      function draw() {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const cssW = Math.max(240, Math.round(canvas.clientWidth || container.clientWidth || 300));
        const cssH = 96;
        if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
          canvas.width = Math.round(cssW * dpr);
          canvas.height = Math.round(cssH * dpr);
        }
        const ctx = canvas.getContext('2d');
        ctx.save();
        ctx.scale(dpr, dpr);
        ctx.clearRect(0, 0, cssW, cssH);

        const az = Number(store.control('render.sunAzimuth'));
        const el = Number(store.control('render.sunElevation'));
        const lens = Number(store.control('render.lens'));
        const env = String(store.control('render.environment'));
        const rState = getRenderState();

        // Left: draggable sun azimuth / elevation dial.
        const dialW = Math.min(108, Math.floor(cssW * 0.36));
        const cx = Math.floor(dialW / 2);
        const cy = Math.floor(cssH / 2);
        const r = Math.min(cx - 10, cy - 10, 35);
        dial = { cx, cy, r };

        ctx.strokeStyle = 'rgba(255,255,255,0.12)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx - r, cy);
        ctx.lineTo(cx + r, cy);
        ctx.moveTo(cx, cy - r);
        ctx.lineTo(cx, cy + r);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(cx, cy, r * 0.5, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255,255,255,0.08)';
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        ctx.stroke();

        // Subject marker at center of dial.
        ctx.fillStyle = 'rgba(255,255,255,0.38)';
        ctx.fillRect(cx - 2.5, cy - 2.5, 5, 5);

        const azRad = (az * Math.PI) / 180;
        const reach = 1 - clamp(el, 5, 85) / 90;
        const sx = cx + Math.sin(azRad) * reach * (r - 4);
        const sy = cy - Math.cos(azRad) * reach * (r - 4);

        ctx.strokeStyle = 'rgba(255,214,130,0.45)';
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(sx, sy);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(sx, sy, dragging ? 5.5 : 4.5, 0, Math.PI * 2);
        ctx.fillStyle = '#ffd580';
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = '#000000';
        ctx.stroke();

        // Right: headless studio proxy viewport reacting to lens, world, and sun vector.
        const vpX = dialW + 8;
        const vpY = 6;
        const vpW = cssW - vpX - 6;
        const vpH = cssH - 12;
        const horizon = vpY + vpH * 0.62;

        ctx.save();
        ctx.beginPath();
        ctx.roundRect(vpX, vpY, vpW, vpH, 6);
        ctx.clip();

        // Sky or studio sweep background.
        const elNorm = (el - 5) / 80;
        const bgGrad = ctx.createLinearGradient(0, vpY, 0, vpY + vpH);
        if (env === 'studio') {
          bgGrad.addColorStop(0, '#222429');
          bgGrad.addColorStop(0.62, '#181a1e');
          bgGrad.addColorStop(1, '#101215');
        } else {
          const topL = Math.round(14 + elNorm * 26);
          const midL = Math.round(32 + elNorm * 40);
          const warmR = Math.round(52 + (1 - elNorm) * 78);
          bgGrad.addColorStop(0, `rgb(${topL},${topL + 8},${topL + 22})`);
          bgGrad.addColorStop(0.62, `rgb(${warmR},${midL + 10},${midL + 16})`);
          bgGrad.addColorStop(1, '#141517');
        }
        ctx.fillStyle = bgGrad;
        ctx.fillRect(vpX, vpY, vpW, vpH);

        // Ground plane.
        ctx.fillStyle = env === 'studio' ? 'rgba(255,255,255,0.04)' : 'rgba(10,12,16,0.68)';
        ctx.fillRect(vpX, horizon, vpW, vpY + vpH - horizon);

        // Lens zoom scale (24mm wide -> 135mm tight).
        const zoomScale = 0.62 + ((lens - 24) / (135 - 24)) * 0.72;
        const monoW = 22 * zoomScale;
        const monoH = 44 * zoomScale;
        const mx = vpX + vpW * 0.5;
        const my = horizon + 10;

        // Cast ground shadow driven by sun azimuth & elevation.
        const shadowLen = clamp((1.35 - elNorm) * 46, 10, 62) * zoomScale;
        const shadowDx = -Math.sin(azRad) * shadowLen;
        const shadowDy = Math.cos(azRad) * shadowLen * 0.22 + 4;
        ctx.fillStyle = 'rgba(0,0,0,0.48)';
        ctx.beginPath();
        ctx.moveTo(mx - monoW * 0.52, my);
        ctx.lineTo(mx + monoW * 0.52, my);
        ctx.lineTo(mx + monoW * 0.52 + shadowDx, my + shadowDy);
        ctx.lineTo(mx - monoW * 0.52 + shadowDx, my + shadowDy);
        ctx.closePath();
        ctx.fill();

        // Lit 3D architectural monolith (two faces shaded by sun direction).
        const litRight = Math.sin(azRad);
        const frontL = clamp(0.32 + Math.cos(azRad) * 0.25 + elNorm * 0.28, 0.16, 0.92);
        const sideL = clamp(0.28 + litRight * 0.34 + elNorm * 0.22, 0.14, 0.9);
        const sideW = monoW * 0.36;
        const frontW = monoW * 0.64;
        const fVal = Math.round(frontL * 235);
        const sVal = Math.round(sideL * 215);

        ctx.fillStyle = `rgb(${fVal},${Math.round(fVal * 0.98)},${Math.round(fVal * 0.95)})`;
        ctx.fillRect(mx - monoW * 0.5, my - monoH, frontW, monoH);
        ctx.fillStyle = `rgb(${sVal},${Math.round(sVal * 0.96)},${Math.round(sVal * 0.92)})`;
        ctx.fillRect(mx - monoW * 0.5 + frontW, my - monoH + 2, sideW, monoH - 2);

        // Top bevel highlight.
        ctx.fillStyle = `rgba(255,244,218,${(0.25 + elNorm * 0.55).toFixed(2)})`;
        ctx.fillRect(mx - monoW * 0.5, my - monoH, monoW, 2);

        // Subtle async headless scanline sweep while rendering.
        if (rState.progress > 0 && rState.progress < 1) {
          const scanY = vpY + rState.progress * vpH;
          ctx.fillStyle = 'rgba(0,0,0,0.42)';
          ctx.fillRect(vpX, scanY, vpW, vpY + vpH - scanY);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(vpX, scanY - 1, vpW, 1.5);
        }

        ctx.strokeStyle = 'rgba(255,255,255,0.12)';
        ctx.lineWidth = 1;
        ctx.strokeRect(vpX + 0.5, vpY + 0.5, vpW - 1, vpH - 1);
        ctx.restore();

        ctx.restore();
      }

      function applyDialPointer(event) {
        const rect = canvas.getBoundingClientRect();
        const dx = event.clientX - rect.left - dial.cx;
        const dy = event.clientY - rect.top - dial.cy;
        const dist = Math.hypot(dx, dy);
        const az = Math.round((Math.atan2(dx, -dy) * 180) / Math.PI);
        const reach = clamp(dist / Math.max(1, dial.r - 4), 0, 1);
        const el = Math.round(clamp((1 - reach) * 90, 5, 85));
        store.batch({ 'render.sunAzimuth': az, 'render.sunElevation': el });
      }

      canvas.addEventListener('pointerdown', event => {
        const rect = canvas.getBoundingClientRect();
        const dx = event.clientX - rect.left - dial.cx;
        const dy = event.clientY - rect.top - dial.cy;
        if (Math.hypot(dx, dy) > dial.r + 12) return;
        event.preventDefault();
        dragging = true;
        canvas.style.cursor = 'grabbing';
        canvas.setPointerCapture?.(event.pointerId);
        applyDialPointer(event);
      });
      canvas.addEventListener('pointermove', event => {
        if (!dragging) return;
        applyDialPointer(event);
      });
      const endDrag = () => {
        if (!dragging) return;
        dragging = false;
        canvas.style.cursor = 'grab';
        draw();
      };
      canvas.addEventListener('pointerup', endDrag);
      canvas.addEventListener('pointercancel', endDrag);

      draw();
      return {
        update: draw,
        destroy() { dragging = false; },
      };
    },
  };
}

export function createShowcase() {
  let activeState = 'Idle';
  let renderProgress = 0;
  let renderKind = 'Preview';
  let renderTimer = 0;
  let lastRenderSnapshot = null;
  const listeners = new Set();
  const renderListeners = new Set();
  const notifyState = text => {
    activeState = text;
    for (const fn of listeners) fn();
  };
  const notifyRender = () => {
    for (const fn of renderListeners) fn();
  };

  function snapRender(get) {
    return Object.fromEntries(RENDER_KEYS.map(k => [k, get(k)]));
  }

  function pendingRenderChanges(get) {
    if (!lastRenderSnapshot) return 0;
    let count = 0;
    for (const k of RENDER_KEYS) {
      if (!Object.is(get(k), lastRenderSnapshot[k])) count += 1;
    }
    return count;
  }

  function renderStatusText(get) {
    if (renderProgress > 0 && renderProgress < 1) {
      return `Rendering ${renderKind.toLowerCase()} · ${Math.round(renderProgress * 100)}%`;
    }
    const dirty = pendingRenderChanges(get);
    if (dirty > 0) return `${dirty} ${dirty === 1 ? 'change' : 'changes'} pending`;
    const spp = get('render.samples');
    const res = get('render.resolution');
    return `${renderKind} · ${spp} spp · ${res}`;
  }

  function triggerRender(store, kind) {
    if (renderTimer) clearInterval(renderTimer);
    renderKind = kind;
    renderProgress = 0.08;
    const durationMs = kind === 'Final' ? 480 : 240;
    const started = performance.now();
    notifyRender();
    renderTimer = setInterval(() => {
      const t = (performance.now() - started) / durationMs;
      if (t >= 1) {
        clearInterval(renderTimer);
        renderTimer = 0;
        renderProgress = 0;
        lastRenderSnapshot = snapRender(p => store.control(p));
        notifyRender();
        return;
      }
      renderProgress = clamp(t, 0.08, 0.96);
      notifyRender();
    }, 32);
  }

  const trackState = { scroll: 2.65, cloud: 2.65 };

  const groups = [
    {
      name: 'mark',
      label: 'mark',
      about: 'Click-to-zoom SVG specimen preview, formatted sliders, and Copy SVG action chip',
      controls: [
        { key: 'padding', label: 'Container padding', type: 'number', value: 6, min: 0, max: 35, step: 1, unit: '%' },
        { key: 'lockupSize', label: 'Lockup icon size', type: 'number', value: 16.5, min: 10, max: 24, step: 0.5, unit: 'px' },
        { key: 'points', label: 'Points', type: 'number', value: 7, min: 3, max: 8, step: 1 },
        { key: 'innerRatio', label: 'Inner radius', type: 'number', value: 0.59, min: 0.25, max: 0.9, step: 0.02, format: v => `${Math.round(v * 100)}%` },
        { key: 'angle', label: 'Rotation', type: 'number', value: 0, min: -180, max: 180, step: 5, unit: '°' },
        { key: 'strokeWidth', label: 'Stroke weight', type: 'number', value: 1.75, min: 1.0, max: 2.8, step: 0.05, unit: 'px' },
        {
          key: 'style',
          label: 'Style',
          type: 'select',
          value: 'solid',
          options: [
            { value: 'outline', label: 'Outline' },
            { value: 'duotone', label: 'Duotone' },
            { value: 'solid', label: 'Solid' },
          ],
        },
        {
          type: 'actions',
          buttons: [
            {
              label: 'Copy SVG',
              copiedLabel: 'Copied',
              copy: store => {
                const mark = readMark(store);
                return renderMarkSvg(mark, mark.padding);
              },
            },
          ],
        },
      ],
    },
    {
      name: 'layout',
      label: 'layout',
      about: 'Raw render() preview escape hatch, swatch pills, conditional controls, and layout grid presets',
      controls: [
        {
          key: 'palette',
          label: 'Palette',
          type: 'select',
          value: 'obsidian',
          display: 'swatches',
          options: [
            { value: 'obsidian', label: 'Obsidian', swatch: ['#000000', '#00e58a'] },
            { value: 'graphite', label: 'Graphite', swatch: ['#111214', '#38bdf8'] },
            { value: 'espresso', label: 'Espresso', swatch: ['#14110f', '#f59e0b'] },
            { value: 'cobalt', label: 'Cobalt', swatch: ['#071126', '#60a5fa'] },
            { value: 'pine', label: 'Pine', swatch: ['#071611', '#34d399'] },
            { value: 'sage', label: 'Sage', swatch: ['#10150b', '#a3e635'] },
            { value: 'plum', label: 'Plum', swatch: ['#130b20', '#c084fc'] },
            { value: 'amber', label: 'Amber', swatch: ['#171208', '#fbbf24'] },
          ],
        },
        {
          key: 'template',
          label: 'Template',
          type: 'select',
          value: 'standard',
          display: 'grid',
          columns: 3,
          options: [
            { value: 'standard', label: 'Standard', icon: TEMPLATE_ICONS.standard, preset: { 'layout.sidebar': 'floating', 'layout.sidebarWidth': 196, 'layout.columns': 3, 'layout.header': 0 } },
            { value: 'rail', label: 'Rail', icon: TEMPLATE_ICONS.rail, preset: { 'layout.sidebar': 'flush', 'layout.sidebarWidth': 156, 'layout.columns': 3, 'layout.header': 0 } },
            { value: 'split', label: 'Split', icon: TEMPLATE_ICONS.split, preset: { 'layout.sidebar': 'flush', 'layout.sidebarWidth': 224, 'layout.columns': 2, 'layout.header': 1 } },
            { value: 'board', label: 'Board', icon: TEMPLATE_ICONS.board, preset: { 'layout.sidebar': 'floating', 'layout.sidebarWidth': 180, 'layout.columns': 4, 'layout.header': 1 } },
            { value: 'gallery', label: 'Gallery', icon: TEMPLATE_ICONS.gallery, preset: { 'layout.sidebar': 'off', 'layout.columns': 3, 'layout.header': 1 } },
            { value: 'focus', label: 'Focus', icon: TEMPLATE_ICONS.focus, preset: { 'layout.sidebar': 'off', 'layout.columns': 1, 'layout.header': 0 } },
          ],
        },
        {
          key: 'sidebar',
          label: 'Sidebar',
          type: 'select',
          value: 'floating',
          options: [
            { value: 'floating', label: 'Floating' },
            { value: 'flush', label: 'Flush' },
            { value: 'off', label: 'Off' },
          ],
        },
        {
          key: 'sidebarWidth',
          label: 'Sidebar width',
          type: 'number',
          value: 196,
          min: 148,
          max: 240,
          step: 2,
          unit: 'px',
          when: get => get('layout.sidebar') !== 'off',
        },
        {
          key: 'sidebarInset',
          label: 'Sidebar inset',
          type: 'number',
          value: 6,
          min: 4,
          max: 18,
          step: 1,
          unit: 'px',
          when: get => get('layout.sidebar') === 'floating',
        },
        { key: 'columns', label: 'Card columns', type: 'number', value: 3, min: 1, max: 4, step: 1 },
        { key: 'header', label: 'Top bar', type: 'toggle', value: 0, labels: ['Compact', 'Full'] },
      ],
    },
    {
      name: 'motion',
      label: 'motion',
      about: 'Interactive draggable cubic-bezier curve, grouped dropdown, preset strip, and linked stagger bounds',
      controls: [
        {
          type: 'readout',
          label: 'Cubic bezier',
          value: get => `${get('motion.x1')}, ${get('motion.y1')}, ${get('motion.x2')}, ${get('motion.y2')}`,
          copy: get => `transition: all ${get('motion.duration')}ms cubic-bezier(${get('motion.x1')}, ${get('motion.y1')}, ${get('motion.x2')}, ${get('motion.y2')});`,
        },
        {
          key: 'easing',
          label: 'Easing',
          type: 'select',
          value: 'in-out-circ',
          display: 'dropdown',
          options: [
            { value: 'ease', label: 'Ease', group: 'CSS', preset: easingPresetValues('ease') },
            { value: 'ease-out', label: 'Ease Out', group: 'CSS', preset: easingPresetValues('ease-out') },
            { value: 'out-cubic', label: 'Out Cubic', group: 'Smooth', preset: easingPresetValues('out-cubic') },
            { value: 'out-quart', label: 'Out Quart', group: 'Smooth', preset: easingPresetValues('out-quart') },
            { value: 'out-expo', label: 'Out Expo', group: 'Snappy', preset: easingPresetValues('out-expo') },
            { value: 'in-out-circ', label: 'In-Out Circ', group: 'Snappy', preset: easingPresetValues('in-out-circ') },
            { value: 'spring-soft', label: 'Spring Soft', group: 'Expressive', preset: easingPresetValues('spring-soft') },
            { value: 'spring-pop', label: 'Spring Pop', group: 'Expressive', preset: easingPresetValues('spring-pop') },
            { value: 'custom', label: 'Custom', group: 'Custom' },
          ],
        },
        { key: 'x1', label: 'Handle 1 X', type: 'number', value: 0.79, min: 0, max: 1, step: 0.01, when: get => get('motion.easing') === 'custom' },
        { key: 'y1', label: 'Handle 1 Y', type: 'number', value: 0.14, min: -0.4, max: 1.4, step: 0.01, when: get => get('motion.easing') === 'custom' },
        { key: 'x2', label: 'Handle 2 X', type: 'number', value: 0.15, min: 0, max: 1, step: 0.01, when: get => get('motion.easing') === 'custom' },
        { key: 'y2', label: 'Handle 2 Y', type: 'number', value: 0.86, min: -0.4, max: 1.4, step: 0.01, when: get => get('motion.easing') === 'custom' },
        {
          key: 'duration',
          label: 'Duration',
          type: 'number',
          value: 340,
          min: 160,
          max: 900,
          step: 10,
          unit: 'ms',
          presets: [240, 340, 420, 560, 720],
        },
        {
          key: 'gapMinMs',
          label: 'Stagger min',
          type: 'number',
          value: 50,
          min: 0,
          max: 300,
          step: 5,
          unit: 'ms',
          maxWith: 'motion.gapMaxMs',
        },
        {
          key: 'gapMaxMs',
          label: 'Stagger max',
          type: 'number',
          value: 175,
          min: 0,
          max: 300,
          step: 5,
          unit: 'ms',
          minWith: 'motion.gapMinMs',
        },
      ],
    },
    {
      name: 'type',
      label: 'type',
      about: 'Typography specimen preview, stepped slider with clickable stops, and computed CSS copy',
      controls: [
        {
          key: 'length',
          label: 'Passage length',
          type: 'number',
          value: 3,
          min: 1,
          max: 5,
          step: 1,
          stops: ['Short', 'Brief', 'Medium', 'Long', 'Full'],
          format: v => `${LENGTH_LABELS[v] ?? v} · ${wordCount(SPECIMEN_PASSAGES[v] ?? '')}w`,
        },
        {
          key: 'weight',
          label: 'Weight',
          type: 'select',
          value: '400',
          options: [
            { value: '400', label: 'Regular' },
            { value: '500', label: 'Medium' },
            { value: '600', label: 'Semibold' },
          ],
        },
        { key: 'size', label: 'Font size', type: 'number', value: 13, min: 11, max: 18, step: 0.5, unit: 'px' },
        { key: 'leading', label: 'Line height', type: 'number', value: 1.5, min: 1.2, max: 1.9, step: 0.05 },
        {
          key: 'tracking',
          label: 'Tracking',
          type: 'number',
          value: 0,
          min: -0.03,
          max: 0.06,
          step: 0.005,
          format: v => `${v > 0 ? '+' : ''}${Number(v).toFixed(3)}em`,
        },
        {
          type: 'actions',
          buttons: [
            {
              label: 'Copy CSS',
              copiedLabel: 'Copied',
              copy: store => [
                `font-size: ${store.control('type.size')}px;`,
                `line-height: ${store.control('type.leading')};`,
                `letter-spacing: ${Number(store.control('type.tracking')).toFixed(3)}em;`,
                `font-weight: ${store.control('type.weight')};`,
              ].join(' '),
            },
          ],
        },
      ],
    },
    {
      name: 'surface',
      label: 'surface',
      about: 'Flush OKLCH swatch preview, click-to-copy readout card, inline presets, and conditional grain',
      controls: [
        {
          type: 'readout',
          label: 'Surface OKLCH',
          swatch: readOklch,
          value: get => `${Number(get('surface.oklchL')).toFixed(3)} ${Number(get('surface.oklchC')).toFixed(3)} ${get('surface.oklchH')}°`,
          copy: readOklch,
        },
        { key: 'oklchL', label: 'Lightness (L)', type: 'number', value: 0.215, min: 0.12, max: 0.92, step: 0.005 },
        { key: 'oklchC', label: 'Chroma (C)', type: 'number', value: 0.006, min: 0, max: 0.14, step: 0.002 },
        { key: 'oklchH', label: 'Hue (H)', type: 'number', value: 265, min: 0, max: 360, step: 2, unit: '°' },
        {
          type: 'presets',
          label: 'Preset',
          resetPaths: ['surface.oklchL', 'surface.oklchC', 'surface.oklchH'],
          options: [
            { id: 'obsidian', label: 'Obsidian', values: { 'surface.oklchL': 0.16, 'surface.oklchC': 0.004, 'surface.oklchH': 260 } },
            { id: 'slate', label: 'Slate', values: { 'surface.oklchL': 0.215, 'surface.oklchC': 0.006, 'surface.oklchH': 265 } },
            { id: 'cobalt', label: 'Cobalt', values: { 'surface.oklchL': 0.28, 'surface.oklchC': 0.068, 'surface.oklchH': 258 } },
            { id: 'paper', label: 'Paper', values: { 'surface.oklchL': 0.9, 'surface.oklchC': 0.008, 'surface.oklchH': 85 } },
          ],
        },
        {
          key: 'grain',
          label: 'Grain',
          type: 'select',
          value: 'svg',
          options: [
            { value: 'off', label: 'Off' },
            { value: 'svg', label: 'SVG' },
            { value: 'canvas', label: 'Canvas' },
          ],
        },
        {
          key: 'grainAmount',
          label: 'Grain amount',
          type: 'number',
          value: 0.35,
          min: 0,
          max: 1,
          step: 0.05,
          format: v => `${Math.round(v * 100)}%`,
          when: get => get('surface.grain') !== 'off',
        },
      ],
    },
    {
      name: 'volume',
      label: 'volume',
      about: 'Volumetric material cross-section with Beer-Lambert shading, color tint, and draggable density profile',
      controls: [
        {
          type: 'presets',
          label: 'Preset',
          resetPaths: ['volume.density', 'volume.softness', 'volume.absorption', 'volume.detail', 'volume.scatter', 'volume.tint'],
          options: [
            { id: 'cumulus', label: 'Cumulus', values: { 'volume.density': 8.5, 'volume.softness': 0.14, 'volume.absorption': 3.2, 'volume.detail': 4.6, 'volume.scatter': 0.45, 'volume.tint': '#dce8f5' } },
            { id: 'mist', label: 'Mist', values: { 'volume.density': 3.4, 'volume.softness': 0.34, 'volume.absorption': 1.1, 'volume.detail': 2.8, 'volume.scatter': 0.72, 'volume.tint': '#c8d9eb' } },
            { id: 'smoke', label: 'Smoke', values: { 'volume.density': 13.2, 'volume.softness': 0.18, 'volume.absorption': 7.4, 'volume.detail': 6.8, 'volume.scatter': 0.15, 'volume.tint': '#8e96a1' } },
            { id: 'ember', label: 'Ember', values: { 'volume.density': 10.6, 'volume.softness': 0.11, 'volume.absorption': 4.8, 'volume.detail': 8.2, 'volume.scatter': 0.85, 'volume.tint': '#f5a962' } },
          ],
        },
        { key: 'density', label: 'Density', type: 'number', value: 8.5, min: 0.5, max: 18, step: 0.1 },
        { key: 'softness', label: 'Edge softness', type: 'number', value: 0.14, min: 0.04, max: 0.45, step: 0.01, format: v => `${Math.round(v * 100)}%` },
        { key: 'absorption', label: 'Absorption', type: 'number', value: 3.2, min: 0, max: 10, step: 0.1 },
        { key: 'detail', label: 'Noise scale', type: 'number', value: 4.6, min: 1, max: 12, step: 0.2 },
        { key: 'scatter', label: 'Forward scatter', type: 'number', value: 0.45, min: 0, max: 1, step: 0.02, format: v => `${Math.round(v * 100)}%` },
        { key: 'tint', label: 'Albedo tint', type: 'color', value: '#dce8f5' },
      ],
    },
    {
      name: 'dispersal',
      label: 'dispersal',
      about: 'how the volume breaks apart between shapes as you scroll',
      controls: [
        { key: 'preview', label: 'preview', type: 'toggle', value: 1, labels: ['off', 'on'], about: 'hold the current shape at full dispersal while this tab is open' },
        { key: 'expand', label: 'expand', type: 'number', value: 0, min: 0, max: 3, step: 0.01, about: 'how far the volume swells at the midpoint' },
        { key: 'curve', label: 'curve', type: 'number', value: 2, min: 0.25, max: 8, step: 0.05, about: 'burst falloff; low = disperses early, high = brief spike' },
        { key: 'drift', label: 'drift', type: 'number', value: 0, min: 0, max: 4, step: 0.01, about: 'noise displacement of the volume' },
        { key: 'driftScale', label: 'driftScale', type: 'number', value: 1.45, min: 0.1, max: 6, step: 0.01, about: 'drift noise frequency' },
        { key: 'driftSpeed', label: 'driftSpeed', type: 'number', value: 1, min: 0, max: 10, step: 0.05, about: 'how fast the drift field animates' },
        { key: 'fracture', label: 'fracture', type: 'number', value: 0.31, min: 0, max: 2, step: 0.01, about: 'noise cut into the surface distance' },
        { key: 'fractureScale', label: 'fractureScale', type: 'number', value: 3.1, min: 0.5, max: 12, step: 0.05, about: 'fracture noise frequency' },
        { key: 'fractureBias', label: 'fractureBias', type: 'number', value: 0.4, min: 0, max: 1, step: 0.01, about: 'low = erodes more, high = grows more' },
        { key: 'fragments', label: 'fragments', type: 'number', value: 0.08, min: 0, max: 1, step: 0.01, about: 'how much the volume splits into separate wisps' },
        { key: 'fragmentCut', label: 'fragmentCut', type: 'number', value: 0.3, min: 0, max: 1, step: 0.01, about: 'wisp threshold; high = fewer, smaller wisps' },
        { key: 'fragmentSoft', label: 'fragmentSoft', type: 'number', value: 0.38, min: 0, max: 1, step: 0.01, about: 'wisp edge softness' },
        { key: 'thinning', label: 'thinning', type: 'number', value: 0.36, min: 0, max: 1, step: 0.01, about: 'density lost at the midpoint' },
        { key: 'swirl', label: 'swirl', type: 'number', value: 0, min: -4, max: 4, step: 0.01, about: 'twist around the view axis during dispersal' },
        { key: 'lift', label: 'lift', type: 'number', value: 0, min: -2, max: 2, step: 0.01, about: 'vertical drift during dispersal' },
      ],
    },
    {
      name: 'scroll',
      label: 'scroll',
      about: 'how scrolling moves through shapes: hang, morph, ease, and snap',
      controls: [
        { key: 'hang', label: 'hang', type: 'number', value: 1.18, min: 0, max: 2, step: 0.05, about: 'screen heights of scroll each shape holds before morphing' },
        { key: 'morph', label: 'morph', type: 'number', value: 1, min: 0.3, max: 3, step: 0.05, about: 'screen heights of scroll each morph between shapes takes' },
        { key: 'scrollEase', label: 'scrollEase', type: 'number', value: 9, min: 0.5, max: 40, step: 0.1, about: 'how quickly the volume catches up to the scroll position' },
        { key: 'snap', label: 'snap', type: 'toggle', value: 1, labels: ['off', 'on'], about: 'glide to a shape centre when scroll rests nearby' },
        { key: 'snapRange', label: 'snapRange', type: 'number', value: 1.05, min: 0, max: 2, step: 0.05, when: get => Boolean(get('scroll.snap')) },
        { key: 'snapDelay', label: 'snapDelay', type: 'number', value: 0, min: 0, max: 2, step: 0.05, unit: 's', when: get => Boolean(get('scroll.snap')) },
        { key: 'snapTime', label: 'snapTime', type: 'number', value: 1.9, min: 0.1, max: 3, step: 0.05, unit: 's', when: get => Boolean(get('scroll.snap')) },
      ],
    },
    {
      name: 'dive',
      label: 'dive',
      about: 'clicking an object: frays into wisps that drift apart, then fades',
      controls: [
        { key: 'preview', label: 'preview', type: 'toggle', value: 1, labels: ['off', 'on'], about: 'hold the object mid-dive at hold while this tab is open' },
        { key: 'hold', label: 'hold', type: 'number', value: 0.38, min: 0, max: 1, step: 0.01, about: 'the point of the dive held while preview is on' },
        { key: 'drift', label: 'drift', type: 'number', value: 0, min: 0, max: 4, step: 0.01 },
        { key: 'driftScale', label: 'driftScale', type: 'number', value: 0.35, min: 0.1, max: 3, step: 0.01 },
        { key: 'lift', label: 'lift', type: 'number', value: 0, min: -3, max: 3, step: 0.01 },
        { key: 'reach', label: 'reach', type: 'number', value: 0, min: 0, max: 8, step: 0.05 },
        { key: 'fray', label: 'fray', type: 'number', value: 0.35, min: 0, max: 3, step: 0.01 },
        { key: 'erode', label: 'erode', type: 'number', value: 0.18, min: 0, max: 2, step: 0.01 },
        { key: 'wear', label: 'wear', type: 'number', value: 0.23, min: 0, max: 1.5, step: 0.01 },
        { key: 'fadeAt', label: 'fadeAt', type: 'number', value: 0.06, min: 0, max: 0.98, step: 0.01 },
        { key: 'in', label: 'in', type: 'number', value: 1, min: 0.2, max: 6, step: 0.05, unit: 's' },
        { key: 'out', label: 'out', type: 'number', value: 1.22, min: 0.2, max: 6, step: 0.05, unit: 's' },
        { key: 'link', label: 'link', type: 'toggle', value: 0, labels: ['off', 'on'] },
      ],
    },
    {
      name: 'render',
      label: 'render',
      about: 'Headless batch renderer controls with interactive sun rig dial, studio proxy, and on-demand render jobs',
      controls: [
        {
          type: 'readout',
          label: 'Render status',
          value: get => renderStatusText(get),
          copy: formatBlenderCli,
        },
        {
          key: 'engine',
          label: 'Engine',
          type: 'select',
          value: 'cycles',
          options: [
            { value: 'cycles', label: 'Cycles' },
            { value: 'eevee', label: 'EEVEE' },
          ],
        },
        {
          key: 'samples',
          label: 'Samples',
          type: 'number',
          value: 64,
          min: 16,
          max: 512,
          step: 16,
          presets: [16, 64, 128, 256],
        },
        {
          key: 'resolution',
          label: 'Output',
          type: 'select',
          value: '1080p',
          options: [
            { value: '720p', label: '720p' },
            { value: '1080p', label: '1080p' },
            { value: '2160p', label: '2160p' },
          ],
        },
        {
          key: 'lens',
          label: 'Focal length',
          type: 'number',
          value: 85,
          min: 24,
          max: 135,
          step: 1,
          unit: 'mm',
          presets: [35, 50, 85, 135],
        },
        { key: 'sunAzimuth', label: 'Sun azimuth', type: 'number', value: -32, min: -180, max: 180, step: 1, unit: '°' },
        { key: 'sunElevation', label: 'Sun elevation', type: 'number', value: 28, min: 5, max: 85, step: 1, unit: '°' },
        {
          key: 'environment',
          label: 'World',
          type: 'select',
          value: 'sky',
          options: [
            { value: 'sky', label: 'Sky' },
            { value: 'studio', label: 'Studio' },
          ],
        },
        {
          type: 'actions',
          label: 'Headless job',
          buttons: [
            { label: 'Preview', run: store => triggerRender(store, 'Preview') },
            { label: 'Final', run: store => triggerRender(store, 'Final') },
            { label: 'Copy CLI', copiedLabel: 'Copied', copy: store => formatBlenderCli(p => store.control(p)) },
          ],
        },
      ],
    },
    {
      name: 'states',
      label: 'states',
      about: 'Stateless action chips and live state readout without a preview header',
      controls: [
        {
          type: 'actions',
          label: 'Jump to state',
          reset: () => notifyState('Idle'),
          resetLabel: 'Reset state',
          buttons: [
            { label: 'Idle', run: () => notifyState('Idle') },
            { label: 'Draft', run: () => notifyState('Draft') },
            { label: 'Loading', run: () => notifyState('Loading') },
            { label: 'Success', run: () => notifyState('Success') },
            { label: 'Empty', run: () => notifyState('Empty') },
            { label: 'Offline', run: () => notifyState('Offline') },
            { label: 'Error', run: () => notifyState('Error') },
          ],
        },
        {
          type: 'readout',
          label: 'Active state',
          value: () => activeState,
        },
      ],
    },
  ];

  return {
    groups,
    options(store) {
      lastRenderSnapshot = snapRender(p => store.control(p));
      const renderPreviewSpec = createRenderPreview(() => ({ progress: renderProgress, kind: renderKind }));
      let renderHandle = null;
      const wrappedRenderPreview = {
        ...renderPreviewSpec,
        mount(container, s, state) {
          renderHandle = renderPreviewSpec.mount(container, s, state);
          return {
            update(st, nextState) { renderHandle?.update?.(st, nextState); },
            destroy() {
              if (renderTimer) {
                clearInterval(renderTimer);
                renderTimer = 0;
                renderProgress = 0;
              }
              renderHandle?.destroy?.();
              renderHandle = null;
            },
          };
        },
      };

      listeners.add(() => {
        const host = document.querySelector('[data-knobs]');
        const readouts = host?.shadowRoot?.querySelectorAll('.term-readout');
        for (const node of readouts ?? []) {
          if (node.querySelector('.term-readout-label')?.textContent === 'Active state') {
            const val = node.querySelector('.term-readout-val');
            if (val) val.textContent = activeState;
          }
        }
      });

      renderListeners.add(() => {
        renderHandle?.update?.(store);
        const host = document.querySelector('[data-knobs]');
        const readouts = host?.shadowRoot?.querySelectorAll('.term-readout');
        for (const node of readouts ?? []) {
          if (node.querySelector('.term-readout-label')?.textContent === 'Render status') {
            const val = node.querySelector('.term-readout-val');
            if (val) val.textContent = renderStatusText(p => store.control(p));
          }
        }
      });

      return {
        previews: {
          // Pure specimenPreview (click to cycle zoom 1x -> 2x -> 3x -> Full)
          mark: specimenPreview({
            svg: (s, { framed }) => {
              const mark = readMark(s);
              return renderMarkSvg(mark, framed ? mark.padding : undefined);
            },
            lockup: { label: 'Meridian', iconSize: s => s.control('mark.lockupSize') },
          }),

          // Raw render() escape hatch for bespoke miniature UI shells
          layout: {
            zoom: true,
            height: 'medium',
            render: (s, { zoom }) => {
              const palette = PALETTES[s.control('layout.palette')] ?? PALETTES.obsidian;
              const sidebar = s.control('layout.sidebar');
              const width = Math.round(((Number(s.control('layout.sidebarWidth')) - 148) / (240 - 148)) * 34 + 56);
              const inset = Math.max(3, Math.round(Number(s.control('layout.sidebarInset')) * 0.55));
              const cols = Math.max(1, Math.min(4, Math.round(Number(s.control('layout.columns')))));
              const fullHeader = Boolean(s.control('layout.header'));
              const h = zoom === 0 ? 68 : zoom === 1 ? 96 : zoom === 2 ? 152 : 208;

              const sidebarHtml = sidebar === 'off' ? '' : `<div style="width:${width}px;flex-shrink:0;${sidebar === 'floating' ? `margin:${inset}px 0 ${inset}px ${inset}px;border-radius:6px;border:1px solid rgba(255,255,255,0.08);` : 'border-right:1px solid rgba(255,255,255,0.08);'}background:${palette.inner};padding:6px;display:flex;flex-direction:column;gap:5px">
                <div style="display:flex;gap:3px;opacity:0.45"><span style="width:5px;height:5px;border-radius:999px;background:#fff"></span><span style="width:5px;height:5px;border-radius:999px;background:#fff"></span><span style="width:5px;height:5px;border-radius:999px;background:#fff"></span></div>
                <div style="display:flex;align-items:center;gap:4px;padding:2px 5px;border-radius:4px;background:rgba(255,255,255,0.09);color:#fff;font-size:9px;letter-spacing:0.01em"><span style="width:5px;height:5px;border-radius:999px;background:${palette.dot};flex-shrink:0"></span><span>Studio</span></div>
                <div style="height:4px;width:68%;border-radius:2px;background:rgba(255,255,255,0.12)"></div>
              </div>`;

              const topBarHtml = fullHeader
                ? `<div style="height:16px;padding:0 8px;border-bottom:1px solid rgba(255,255,255,0.08);display:flex;align-items:center;justify-content:space-between;flex-shrink:0">
                    <span style="height:4px;width:36px;border-radius:2px;background:rgba(255,255,255,0.22)"></span>
                    <span style="height:6px;width:16px;border-radius:3px;background:${palette.dot}66"></span>
                  </div>`
                : '';

              const cards = Array.from({ length: cols }, (_, i) =>
                `<div style="height:${zoom >= 2 ? 34 : 20}px;border-radius:4px;background:${palette.bg};border:1px solid ${i === 0 ? `${palette.dot}66` : 'rgba(255,255,255,0.08)'}"></div>`,
              ).join('');

              return `<div style="width:100%;height:${h}px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:${palette.card};display:flex;overflow:hidden">
                ${sidebarHtml}
                <div style="flex:1;min-width:0;display:flex;flex-direction:column">
                  ${topBarHtml}
                  <div style="flex:1;padding:8px;display:grid;grid-template-columns:repeat(${cols},minmax(0,1fr));gap:6px;align-content:center">${cards}</div>
                </div>
              </div>`;
            },
          },

          // Interactive curvePreview (draggable P1/P2 handles + click-to-replay pulse)
          motion: curvePreview({
            bezier: s => [
              Number(s.control('motion.x1')),
              Number(s.control('motion.y1')),
              Number(s.control('motion.x2')),
              Number(s.control('motion.y2')),
            ],
            duration: s => Number(s.control('motion.duration')),
            onChange: ([x1, y1, x2, y2], s) => {
              s.batch({
                'motion.easing': 'custom', 'motion.x1': x1, 'motion.y1': y1,
                'motion.x2': x2, 'motion.y2': y2,
              });
            },
          }),

          // Pure typePreview (click to expand clamp)
          type: typePreview({
            text: s => SPECIMEN_PASSAGES[s.control('type.length')] ?? SPECIMEN_PASSAGES[3],
            size: s => Number(s.control('type.size')),
            leading: s => Number(s.control('type.leading')),
            tracking: s => `${Number(s.control('type.tracking')).toFixed(3)}em`,
            weight: s => Number(s.control('type.weight')),
          }),

          // Pure flush swatchPreview with automatic ink contrast
          surface: swatchPreview({
            value: s => readOklch(p => s.control(p)),
            ink: s => (Number(s.control('surface.oklchL')) > 0.62 ? 'dark' : 'light'),
          }),

          // Interactive volumetric material cross-section & draggable profile
          volume: createVolumePreview(),

          // Interactive animated volumetric breakup field + burst arch
          dispersal: createDispersalPreview(),

          // Interactive wings-vdb scroll track with snap bars + rest/glide curve
          scroll: createScrollPreview(trackState),

          // Interactive wings-vdb dive timeline + progress curves + live trace
          dive: createDivePreview(),

          // Interactive sun-rig dial + headless studio render proxy
          render: wrappedRenderPreview,
        },
        stats: () => {
          const t = performance.now() / 1000;
          const wave = Math.sin(t * 2.2) * 8.5 + Math.sin(t * 5.7 + 0.9) * 4.2 + Math.cos(t * 11.3) * 1.9;
          const phase = t % 3.4;
          const spike = phase > 3.05 ? Math.sin(((phase - 3.05) / 0.35) * Math.PI) * 18.5 : 0;
          const gpuMs = clamp(18.6 + wave + spike, 4.2, 46.8);
          const dpr = Number(devicePixelRatio || 1).toFixed(2);
          const scale = 0.7;
          const cw = Math.round(innerWidth * scale);
          const ch = Math.round(innerHeight * scale);
          const steps = Math.round(72 + Number(store.control('volume.density')) * 1.0);
          const drawn = Math.max(1, Math.floor(t * 60));
          const slotNames = ['Sky', 'Loop', 'Kits', 'Portal', 'Machine', 'Wings'];
          const trackProg = clamp(trackState.cloud / 10, 0, 5);
          const slotLabel = slotNames[Math.round(trackProg)] ?? 'Wings';
          return {
            gpu: `${gpuMs.toFixed(1)} ms per frame`,
            renderer: 'WebGL 2 · ANGLE (Apple, Metal Renderer)',
            canvas: `${cw}×${ch} · scale ${scale.toFixed(2)} · ${steps} steps · balanced`,
            screen: `${innerWidth}×${innerHeight} css px · dpr ${dpr}`,
            scene: `${slotLabel} · progress ${trackProg.toFixed(2)} · chat 0.00`,
            frames: `${drawn} drawn · motion on · context ok`,
          };
        },
        status: () => {
          const pending = pendingRenderChanges(p => store.control(p));
          if (renderProgress > 0 && renderProgress < 1) return `Rendering ${renderKind.toLowerCase()}…`;
          if (pending > 0) return `${pending} ${pending === 1 ? 'change' : 'changes'} since render`;
          return activeState !== 'Idle' ? `State: ${activeState}` : '';
        },
      };
    },
  };
}
