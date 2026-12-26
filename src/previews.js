// Built-in deterministic preview primitives for mountKnobs({ previews }) and
// group.preview. Each returns a chromeless PreviewSpec — a pure visual or
// directly interactive stage with no embedded toolbars or metadata bars.

const SVG_NS = 'http://www.w3.org/2000/svg';

function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function n(v) {
  return Number(Number(v).toFixed(2)).toString();
}

function round2(v) {
  return Math.round(v * 100) / 100;
}

function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}

function resolve(val, store) {
  return typeof val === 'function' ? val(store) : val;
}

function formatCssSize(val, unit = 'px') {
  if (val == null || val === '') return '';
  return typeof val === 'number' ? `${val}${unit}` : String(val);
}

// 1. Multi-context mark / icon specimen (44px tile, inline lockup, 16px scale + click-to-zoom).
export function specimenPreview(options) {
  const {
    svg,
    lockup,
    smallSize = 16,
    zoom = true,
    backdrop = 'auto',
    height = 'compact',
  } = options;

  return {
    zoom,
    backdrop,
    height,
    render(store, state) {
      const z = state?.zoom ?? 0;
      const bd = state?.backdrop ?? 'dark';
      if (z > 0) {
        const px = z === 1 ? 92 : z === 2 ? 156 : 212;
        const mark = svg(store, { framed: true, size: px, zoom: z, backdrop: bd });
        return `<div class="kp-pv-zoomed" style="width:${px}px;height:${px}px">${mark}</div>`;
      }

      const parts = [];
      const tileMark = svg(store, { framed: true, size: 44, zoom: 0, backdrop: bd });
      parts.push(`<div class="kp-pv-tile">${tileMark}</div>`);

      if (lockup) {
        const iconSize = Number(resolve(lockup.iconSize ?? 15, store)) || 15;
        const label = esc(resolve(lockup.label, store));
        const lockupMark = svg(store, { framed: false, size: iconSize, zoom: 0, backdrop: bd });
        parts.push(
          `<div class="kp-pv-lockup">`
          + `<span class="kp-pv-lockup-icon" style="width:${iconSize}px;height:${iconSize}px">${lockupMark}</span>`
          + `<span>${label}</span>`
          + `</div>`,
        );
      }

      if (smallSize !== false && smallSize > 0) {
        const smallMark = svg(store, { framed: true, size: smallSize, zoom: 0, backdrop: bd });
        parts.push(`<div class="kp-pv-small" style="width:${smallSize}px;height:${smallSize}px">${smallMark}</div>`);
      }

      return `<div class="kp-pv-specimen">${parts.join('')}</div>`;
    },
  };
}

// 2. Flush color / surface / gradient swatch with legibility sample.
export function swatchPreview(options) {
  const {
    value,
    badge = 'Surface',
    ink = 'light',
    height = 'compact',
  } = options;

  return {
    flush: true,
    height,
    zoom: false,
    render(store) {
      const bg = esc(value(store));
      const inkMode = resolve(ink, store) === 'dark' ? 'dark' : 'light';
      const badgeText = badge === false ? '' : esc(resolve(badge, store));
      return `<div class="kp-pv-swatch" data-ink="${inkMode}" style="background:${bg}">`
        + `<div class="kp-pv-swatch-type">`
        + `<span class="kp-pv-swatch-aa">Aa</span>`
        + `<span class="kp-pv-swatch-body">Body</span>`
        + `<span class="kp-pv-swatch-muted">Muted</span>`
        + `</div>`
        + (badgeText ? `<span class="kp-pv-swatch-badge">${badgeText}</span>` : '')
        + `</div>`;
    },
  };
}

// 3. Interactive cubic-bezier curve (draggable P1/P2 handles + click-to-replay motion pulse).
export function curvePreview(options) {
  const {
    bezier,
    onChange,
    duration,
    height = 'medium',
    backdrop = 'auto',
  } = options;

  const W = 260;
  const H = 84;
  const padX = 20;
  const padY = 16;
  const gw = W - padX * 2;
  const gh = H - padY * 2;
  const px = t => padX + t * gw;
  const py = t => padY + (1 - t) * gh;

  function curveSvgMarkup(pts) {
    const [x1, y1, x2, y2] = pts;
    const d = `M ${n(px(0))} ${n(py(0))} C ${n(px(x1))} ${n(py(y1))} ${n(px(x2))} ${n(py(y2))} ${n(px(1))} ${n(py(1))}`;
    return `<svg class="kp-pv-curve-svg" viewBox="0 0 ${W} ${H}">`
      + `<line class="kp-pv-guide" x1="${n(px(0))}" y1="${n(py(0))}" x2="${n(px(1))}" y2="${n(py(0))}"/>`
      + `<line class="kp-pv-guide kp-pv-guide-top" x1="${n(px(0))}" y1="${n(py(1))}" x2="${n(px(1))}" y2="${n(py(1))}"/>`
      + `<line class="kp-pv-handle" x1="${n(px(0))}" y1="${n(py(0))}" x2="${n(px(x1))}" y2="${n(py(y1))}"/>`
      + `<line class="kp-pv-handle" x1="${n(px(1))}" y1="${n(py(1))}" x2="${n(px(x2))}" y2="${n(py(y2))}"/>`
      + `<path class="kp-pv-curve-path" d="${d}"/>`
      + `<circle class="kp-pv-dot" data-handle="p1" cx="${n(px(x1))}" cy="${n(py(y1))}" r="3.5"/>`
      + `<circle class="kp-pv-dot" data-handle="p2" cx="${n(px(x2))}" cy="${n(py(y2))}" r="3.5"/>`
      + `</svg>`;
  }

  return {
    height,
    backdrop,
    zoom: false,
    render(store) {
      return `<div class="kp-pv-curve">${curveSvgMarkup(bezier(store))}</div>`;
    },
    mount(container, store) {
      const interactive = typeof onChange === 'function';
      const wrap = document.createElement('div');
      wrap.className = `kp-pv-curve${interactive ? ' is-interactive' : ''}`;
      wrap.title = interactive
        ? 'Drag handles to shape curve · Click to replay'
        : 'Click to replay';

      const svg = document.createElementNS(SVG_NS, 'svg');
      svg.setAttribute('class', 'kp-pv-curve-svg');
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);

      const mk = (tag, attrs) => {
        const node = document.createElementNS(SVG_NS, tag);
        for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
        return node;
      };

      const guide0 = mk('line', { class: 'kp-pv-guide', x1: n(px(0)), y1: n(py(0)), x2: n(px(1)), y2: n(py(0)) });
      const guide1 = mk('line', { class: 'kp-pv-guide kp-pv-guide-top', x1: n(px(0)), y1: n(py(1)), x2: n(px(1)), y2: n(py(1)) });
      const arm1 = mk('line', { class: 'kp-pv-handle', x1: n(px(0)), y1: n(py(0)), x2: 0, y2: 0 });
      const arm2 = mk('line', { class: 'kp-pv-handle', x1: n(px(1)), y1: n(py(1)), x2: 0, y2: 0 });
      const path = mk('path', { class: 'kp-pv-curve-path', d: '' });
      const anchor0 = mk('circle', { class: 'kp-pv-anchor', cx: n(px(0)), cy: n(py(0)), r: '2' });
      const anchor1 = mk('circle', { class: 'kp-pv-anchor', cx: n(px(1)), cy: n(py(1)), r: '2' });

      const makeHandle = (which, label) => {
        const g = mk('g', {
          class: `kp-pv-knob${interactive ? ' is-draggable' : ''}`,
          'data-handle': which,
          'data-interactive': 'true',
        });
        const hit = mk('circle', { class: 'kp-pv-hit', cx: 0, cy: 0, r: '12' });
        const dot = mk('circle', { class: 'kp-pv-dot', cx: 0, cy: 0, r: interactive ? '3.8' : '2.8' });
        if (interactive) {
          g.setAttribute('tabindex', '0');
          g.setAttribute('role', 'slider');
          g.setAttribute('aria-label', label);
        }
        g.append(hit, dot);
        return { g, hit, dot };
      };

      const h1 = makeHandle('p1', 'Easing control point 1');
      const h2 = makeHandle('p2', 'Easing control point 2');

      svg.append(guide0, guide1, arm1, arm2, path, anchor0, anchor1, h1.g, h2.g);

      const pulseTrack = document.createElement('div');
      pulseTrack.className = 'kp-pv-pulse-track';
      const pulseDot = document.createElement('span');
      pulseDot.className = 'kp-pv-pulse-dot';
      pulseTrack.append(pulseDot);

      wrap.append(svg, pulseTrack);
      container.replaceChildren(wrap);

      let currentPts = bezier(store);
      let dragging = null;

      function applyGeometry(pts) {
        currentPts = pts;
        const [x1, y1, x2, y2] = pts;
        const p1x = n(px(x1));
        const p1y = n(py(y1));
        const p2x = n(px(x2));
        const p2y = n(py(y2));
        arm1.setAttribute('x2', p1x);
        arm1.setAttribute('y2', p1y);
        arm2.setAttribute('x2', p2x);
        arm2.setAttribute('y2', p2y);
        path.setAttribute('d', `M ${n(px(0))} ${n(py(0))} C ${p1x} ${p1y} ${p2x} ${p2y} ${n(px(1))} ${n(py(1))}`);
        h1.hit.setAttribute('cx', p1x);
        h1.hit.setAttribute('cy', p1y);
        h1.dot.setAttribute('cx', p1x);
        h1.dot.setAttribute('cy', p1y);
        h2.hit.setAttribute('cx', p2x);
        h2.hit.setAttribute('cy', p2y);
        h2.dot.setAttribute('cx', p2x);
        h2.dot.setAttribute('cy', p2y);
        if (interactive) {
          h1.g.setAttribute('aria-valuetext', `${x1}, ${y1}`);
          h2.g.setAttribute('aria-valuetext', `${x2}, ${y2}`);
        }
      }

      function playPulse() {
        const [x1, y1, x2, y2] = currentPts;
        const ms = duration ? Math.max(120, Number(duration(store)) || 340) : 340;
        pulseDot.style.setProperty('--kp-dur', `${ms}ms`);
        pulseDot.style.setProperty('--kp-ease', `cubic-bezier(${x1}, ${y1}, ${x2}, ${y2})`);
        pulseDot.classList.remove('is-playing');
        void pulseDot.offsetWidth;
        pulseDot.classList.add('is-playing');
      }

      function clientToCurve(event) {
        const rect = svg.getBoundingClientRect();
        if (!rect.width || !rect.height) return null;
        const sx = ((event.clientX - rect.left) / rect.width) * W;
        const sy = ((event.clientY - rect.top) / rect.height) * H;
        const x = round2(clamp((sx - padX) / gw, 0, 1));
        const y = round2(clamp(1 - (sy - padY) / gh, -0.4, 1.4));
        return [x, y];
      }

      function commitHandle(which, x, y) {
        const next = which === 'p1'
          ? [x, y, currentPts[2], currentPts[3]]
          : [currentPts[0], currentPts[1], x, y];
        applyGeometry(next);
        onChange?.(next, store);
      }

      if (interactive) {
        const bindHandle = (handle, which) => {
          handle.g.addEventListener('pointerdown', event => {
            event.preventDefault();
            event.stopPropagation();
            dragging = which;
            handle.g.classList.add('is-dragging');
            handle.g.setPointerCapture(event.pointerId);
            const pt = clientToCurve(event);
            if (pt) commitHandle(which, pt[0], pt[1]);
          });
          handle.g.addEventListener('pointermove', event => {
            if (dragging !== which) return;
            const pt = clientToCurve(event);
            if (pt) commitHandle(which, pt[0], pt[1]);
          });
          const endDrag = event => {
            if (dragging !== which) return;
            dragging = null;
            handle.g.classList.remove('is-dragging');
            try { handle.g.releasePointerCapture(event.pointerId); } catch {}
            playPulse();
          };
          handle.g.addEventListener('pointerup', endDrag);
          handle.g.addEventListener('pointercancel', endDrag);
          handle.g.addEventListener('keydown', event => {
            const delta = event.shiftKey ? 0.1 : 0.02;
            const dx = event.key === 'ArrowRight' ? delta : event.key === 'ArrowLeft' ? -delta : 0;
            const dy = event.key === 'ArrowUp' ? delta : event.key === 'ArrowDown' ? -delta : 0;
            if (!dx && !dy) return;
            event.preventDefault();
            const curX = which === 'p1' ? currentPts[0] : currentPts[2];
            const curY = which === 'p1' ? currentPts[1] : currentPts[3];
            commitHandle(which, round2(clamp(curX + dx, 0, 1)), round2(clamp(curY + dy, -0.4, 1.4)));
          });
        };
        bindHandle(h1, 'p1');
        bindHandle(h2, 'p2');
      }

      wrap.addEventListener('click', event => {
        if (event.target.closest('.kp-pv-knob')) return;
        playPulse();
      });

      applyGeometry(currentPts);
      playPulse();

      return {
        update(s) {
          if (dragging) return;
          applyGeometry(bezier(s));
        },
      };
    },
  };
}

// 4. Typography specimen with click-to-zoom line expansion.
export function typePreview(options) {
  const {
    text,
    heading,
    size,
    leading,
    tracking,
    weight,
    font,
    zoom = true,
    height = 'medium',
    backdrop = 'auto',
  } = options;

  return {
    zoom,
    height,
    backdrop,
    render(store, state) {
      const z = state?.zoom ?? 0;
      const clampLines = z === 0 ? 2 : z === 1 ? 4 : z === 2 ? 8 : 0;

      const styles = [];
      const s = resolve(size, store);
      const l = resolve(leading, store);
      const t = resolve(tracking, store);
      const w = resolve(weight, store);
      const f = resolve(font, store);
      if (f) styles.push(`font-family:${esc(f)}`);
      if (s != null) styles.push(`font-size:${esc(formatCssSize(s, 'px'))}`);
      if (l != null) styles.push(`line-height:${esc(l)}`);
      if (t != null) styles.push(`letter-spacing:${esc(formatCssSize(t, 'em'))}`);
      if (w != null) styles.push(`font-weight:${esc(w)}`);
      if (clampLines > 0) styles.push(`-webkit-line-clamp:${clampLines}`);

      const parts = [];
      if (heading != null) {
        const hText = esc(resolve(heading, store));
        if (hText) parts.push(`<div class="kp-pv-type-head">${hText}</div>`);
      }
      const bodyText = esc(resolve(text, store));
      parts.push(`<div class="kp-pv-type-body${clampLines > 0 ? ' is-clamped' : ''}" style="${styles.join(';')}">${bodyText}</div>`);
      return `<div class="kp-pv-type">${parts.join('')}</div>`;
    },
  };
}
