// Frame rate, frame time, optional GPU time, and memory for the drawer's
// performance tab, matching the wings-vdb performance visual design.
// The frame loop runs only while the tab is showing (and not paused);
// destroy cancels it.
const SAMPLES = 120; // 30 s at 250 ms

function blank(value) {
  return value == null ? '—' : String(value);
}

function parseGpuMs(rows) {
  for (const [key, value] of rows) {
    if (String(key).toLowerCase() !== 'gpu') continue;
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    const match = String(value ?? '').match(/(\d+(?:\.\d+)?)\s*ms/i);
    if (match) return Number(match[1]);
  }
  return null;
}

export function performancePage({ stats } = {}) {
  let visible = false;
  let paused = false;
  let running = false;
  let rafId = 0;
  let frames = 0;
  let windowStart = 0;
  let lastFrameAt = 0;
  let fps = null;
  let frameMs = null;
  const history = []; // { fps: number, gpuMs: number | null }

  function extraRows() {
    if (typeof stats !== 'function') return [];
    let data;
    try { data = stats(); } catch { return []; }
    if (!data || typeof data !== 'object' || Array.isArray(data)) return [];
    return Object.entries(data);
  }

  function startLoop() {
    if (running || !visible || paused) return;
    running = true;
    frames = 0;
    windowStart = 0;
    lastFrameAt = 0;
    rafId = requestAnimationFrame(tick);
  }

  function stopLoop() {
    running = false;
    cancelAnimationFrame(rafId);
    rafId = 0;
    lastFrameAt = 0;
  }

  function tick(now) {
    if (!running) return;
    if (!windowStart) windowStart = now;
    if (lastFrameAt > 0) {
      const dt = now - lastFrameAt;
      if (dt > 0 && dt < 5000) frameMs = dt;
    }
    lastFrameAt = now;
    frames += 1;
    const span = now - windowStart;
    if (span >= 250) {
      fps = frames * 1000 / span;
      const gpuMs = parseGpuMs(extraRows());
      history.push({ fps, gpuMs });
      if (history.length > SAMPLES) history.shift();
      frames = 0;
      windowStart = now;
    }
    if (running) rafId = requestAnimationFrame(tick);
  }

  function fpsText() {
    if (fps == null) return null;
    const recent = history.map(h => h.fps).filter(v => v > 0);
    if (recent.length === 0) return fps.toFixed(1);
    const avg = recent.reduce((a, b) => a + b, 0) / recent.length;
    const low = Math.min(...recent);
    return `${fps.toFixed(1)}   avg ${avg.toFixed(1)}   low ${low.toFixed(1)}   (30 s)`;
  }

  function frameText() {
    if (frameMs == null) return null;
    return `${frameMs.toFixed(1)} ms between drawn frames`;
  }

  function memoryText() {
    try {
      const heap = performance.memory?.usedJSHeapSize;
      if (heap == null) return null;
      return `${Math.round(heap / 1048576)} MB JS heap`;
    } catch {
      return null;
    }
  }

  return {
    name: 'performance',
    label: 'performance',
    about: 'live performance metrics and renderer information',
    show() {
      visible = true;
      startLoop();
    },
    hide() {
      visible = false;
      stopLoop();
    },
    destroy() {
      visible = false;
      stopLoop();
    },
    mount(el) {
      el.innerHTML =
        '<div class="perf-body">' +
          '<div class="perf-stats"></div>' +
          '<div class="term-action-chips perf-actions" role="group" aria-label="Performance actions">' +
            '<button type="button" class="term-action-chip term-copy-stable perf-pause" aria-pressed="false">' +
              '<span class="term-copy-idle">Pause</span>' +
              '<span class="term-copy-done" aria-hidden="true">Resume</span>' +
            '</button>' +
            '<button type="button" class="term-action-chip perf-clear">Clear</button>' +
          '</div>' +
        '</div>' +
        '<div class="perf-preview">' +
          '<div class="term-preview-frame">' +
            '<div class="term-preview-stage is-flush perf-stage" data-backdrop="auto" data-height="medium" role="button" tabindex="0" aria-pressed="false" title="Click to pause or resume sampling">' +
              '<canvas class="perf-chart" aria-label="Frame rate and GPU time over the last 30 seconds"></canvas>' +
            '</div>' +
          '</div>' +
        '</div>';

      const list = el.querySelector('.perf-stats');
      const stage = el.querySelector('.perf-stage');
      const chart = el.querySelector('.perf-chart');
      const pauseBtn = el.querySelector('.perf-pause');
      const clearBtn = el.querySelector('.perf-clear');

      function drawChart() {
        const ratio = devicePixelRatio || 1;
        const w = chart.clientWidth;
        const h = chart.clientHeight;
        if (!w || !h) return;
        const width = Math.round(w * ratio);
        const height = Math.round(h * ratio);
        if (chart.width !== width || chart.height !== height) {
          chart.width = width;
          chart.height = height;
        }
        const ctx = chart.getContext('2d');
        const style = getComputedStyle(el);
        const fg = style.getPropertyValue('--term-fg').trim() || '#d8e1e8';
        const dim = style.getPropertyValue('--term-dim').trim() || '#7d8b96';
        const line = style.getPropertyValue('--term-line').trim()
          || style.getPropertyValue('--term-hairline').trim()
          || 'rgba(255,255,255,0.12)';
        const mono = style.getPropertyValue('--plank-mono').trim() || style.fontFamily;
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        ctx.clearRect(0, 0, w, h);

        const padX = 10;
        const padTop = 8;
        const padBot = 6;
        const gw = Math.max(1, w - padX * 2);
        const topOffset = padTop + 16;
        const gh = Math.max(12, h - topOffset - padBot);

        const top = Math.max(60, ...history.map(s => s.fps));
        ctx.strokeStyle = line;
        ctx.lineWidth = 1;
        for (const v of [30, 60]) {
          const y = Math.round(topOffset + gh - (v / top) * gh) + 0.5;
          ctx.beginPath();
          ctx.moveTo(padX, y);
          ctx.lineTo(padX + gw, y);
          ctx.stroke();
        }

        const hasGpu = history.some(s => s.gpuMs != null);
        const gpuTop = Math.max(50, ...history.map(s => s.gpuMs ?? 0));
        const xSpan = Math.min(SAMPLES - 1, Math.max(12, history.length - 1));

        const plot = (pick, color, scale) => {
          ctx.save();
          if (paused) ctx.globalAlpha = 0.5;
          ctx.strokeStyle = color;
          ctx.lineWidth = 1.5;
          ctx.lineJoin = 'round';
          ctx.beginPath();
          let started = false;
          history.forEach((sample, i) => {
            const v = pick(sample);
            if (v == null) return;
            const x = history.length === 1
              ? padX + gw
              : padX + gw - (history.length - 1 - i) * (gw / xSpan);
            const y = topOffset + gh - Math.min(1, v / scale) * gh;
            if (!started) {
              ctx.moveTo(x, y);
              started = true;
            } else {
              ctx.lineTo(x, y);
            }
          });
          ctx.stroke();
          ctx.restore();
        };

        if (hasGpu) plot(s => s.gpuMs, dim, gpuTop);
        if (history.length > 0) plot(s => s.fps, fg, top);

        // Top inline legend matching wings-vdb perf.js.
        ctx.font = `11px ${mono}`;
        ctx.textBaseline = 'top';
        ctx.fillStyle = fg;
        const keyItem = (text, x, color) => {
          ctx.strokeStyle = color;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(x, padTop + 6);
          ctx.lineTo(x + 10, padTop + 6);
          ctx.stroke();
          ctx.fillText(text, x + 13, padTop);
          return x + 13 + ctx.measureText(text).width + 10;
        };
        let lx = keyItem('fps', padX, fg);
        if (hasGpu) lx = keyItem(`gpu ms (0–${Math.round(gpuTop)})`, lx, dim);

        const fullNote = '30 s · lines at 30 and 60 fps';
        const shortNote = '30 s · 30/60 fps';
        const note = lx + ctx.measureText(fullNote).width <= padX + gw
          ? fullNote
          : lx + ctx.measureText(shortNote).width <= padX + gw
            ? shortNote
            : '';
        if (note) {
          ctx.fillText(note, padX + gw - ctx.measureText(note).width, padTop);
        }
      }

      function syncPaused() {
        pauseBtn.classList.toggle('copied', paused);
        pauseBtn.classList.toggle('is-paused', paused);
        pauseBtn.setAttribute('aria-pressed', String(paused));
        pauseBtn.title = paused ? 'Resume sampling' : 'Pause sampling';
        stage.classList.toggle('is-paused', paused);
        stage.setAttribute('aria-pressed', String(paused));
        stage.title = paused ? 'Click to resume sampling' : 'Click to pause sampling';
      }

      function togglePause() {
        paused = !paused;
        if (paused) stopLoop();
        else startLoop();
        syncPaused();
        drawChart();
      }

      function render() {
        const extras = extraRows();
        const extraMap = new Map(extras);
        const rows = [
          ['fps', extraMap.has('fps') ? extraMap.get('fps') : fpsText()],
          ['frame', extraMap.has('frame') ? extraMap.get('frame') : frameText()],
          ...extras.filter(([k]) => k !== 'fps' && k !== 'frame' && k !== 'memory'),
          ['memory', extraMap.has('memory') ? extraMap.get('memory') : memoryText()],
        ];
        list.replaceChildren(...rows.map(([key, value]) => {
          const row = document.createElement('div');
          row.className = 'perf-row';
          const label = document.createElement('span');
          label.className = 'perf-key';
          label.textContent = key;
          const cell = document.createElement('span');
          cell.className = 'perf-value';
          cell.textContent = blank(value);
          cell.title = cell.textContent;
          row.append(label, cell);
          return row;
        }));
        drawChart();
      }

      pauseBtn.addEventListener('click', togglePause);
      stage.addEventListener('click', togglePause);
      stage.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          togglePause();
        }
      });

      clearBtn.addEventListener('click', () => {
        history.length = 0;
        fps = null;
        frameMs = null;
        frames = 0;
        windowStart = 0;
        lastFrameAt = 0;
        render();
      });

      syncPaused();

      return {
        update: render,
      };
    },
  };
}
