import { join } from 'node:path';
import { createServer } from 'vite';
import { FIXTURES_DIR, REPO_ROOT } from './lib.mjs';

// The baseline comes from the untouched fixture, never from the agent's branch.
async function baseline(browser, fixture) {
  const server = await createServer({
    root: join(FIXTURES_DIR, fixture), configFile: false, logLevel: 'silent',
    cacheDir: join(REPO_ROOT, 'node_modules', '.vite', 'knobs-baseline-' + fixture),
    server: { host: '127.0.0.1', port: 0 },
  });
  let reference;
  try {
    await server.listen();
    reference = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    await reference.goto(server.resolvedUrls.local[0], { waitUntil: 'networkidle' });
    return await sample(reference);
  } finally {
    await reference?.close();
    await server.close();
  }
}

// Read actual painted properties and canvas pixels outside the Shadow DOM.
// Include hover-only styles even when the floating panel covers the card.
export async function sample(page) {
  return page.evaluate(async () => {
    const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
    const card = document.querySelector('.preview-card');
    const over = enabled => card?.dispatchEvent(new MouseEvent(enabled ? 'mouseover' : 'mouseout', { bubbles: true }));
    const shot = () => {
      const result = {};
      for (const sel of ['.hero', '.headline', '.cta', '.preview-card', '.subhead', '.card-bar-fill', '#motion-card', '#light-canvas']) {
        const el = document.querySelector(sel);
        if (!el) continue;
        const css = getComputedStyle(el);
        const box = el.getBoundingClientRect();
        result[sel] = JSON.stringify([
          // A changing readout alone does not animate the card.
          sel === '#motion-card' ? '' : el.textContent.trim(), box.x, box.y, box.width, box.height, css.color, css.backgroundColor,
          css.fontSize, css.fontWeight, css.borderRadius, css.transform, css.boxShadow, css.opacity,
          css.transitionDuration, css.transitionTimingFunction, css.transitionDelay,
          el.tagName === 'CANVAS' ? el.toDataURL() : '',
        ]);
      }
      return result;
    };
    const settle = async () => {
      await frame();
      for (const a of document.querySelector('main')?.getAnimations({ subtree: true }) ?? []) {
        if (Number.isFinite(a.effect?.getComputedTiming().endTime)) a.finish();
      }
      await frame();
    };
    await settle();
    const state = shot();
    if (card) {
      over(true);
      await settle();
      state.hover = shot()['.preview-card'];
      over(false);
      await settle();
    }
    return state;
  });
}

function tweak(row) {
  const field = row.querySelector('input, select');
  if (field) {
    if (field.type === 'color') field.value = field.value === '#38bdf8' ? '#123456' : '#38bdf8';
    else if (field.type === 'range') field.value = field.value === field.min ? field.max : field.min;
    else if (field.tagName === 'SELECT') field.selectedIndex = (field.selectedIndex + 1) % field.options.length;
    else field.value = 'Eval ' + row.dataset.path;
    for (const event of ['input', 'change']) field.dispatchEvent(new Event(event, { bubbles: true }));
    return true;
  }
  const bar = row.querySelector('[role="slider"]');
  if (bar) {
    const key = bar.ariaValueNow === bar.ariaValueMax ? 'ArrowLeft' : 'ArrowRight';
    bar.dispatchEvent(new KeyboardEvent('keydown', { key, shiftKey: true, bubbles: true }));
    return true;
  }
  row.querySelector('.term-dropdown-btn')?.click();
  const btn = row.querySelector('.term-toggle, [aria-pressed=false], [role=option]:not([aria-selected=true])');
  btn?.click();
  return Boolean(btn);
}

function picture() {
  const sr = document.querySelector('[data-knobs]').shadowRoot;
  const root = sr.querySelector('.term-preview:not([hidden]) .term-preview-content, .term-viz:not([hidden])');
  if (!root || !root.getClientRects().length || root.querySelector('.term-changes-line')) return '';
  const canvas = root.querySelector('canvas');
  if (canvas) {
    const ctx = canvas.getContext('2d');
    if (ctx && canvas.width && canvas.height) {
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      const pixels = new Uint32Array(data.buffer);
      if (!pixels.some(px => px !== pixels[0])) return '';
    }
    return canvas.toDataURL();
  }
  const content = root.querySelector('svg, .kp-pv-swatch, .kp-pv-type, .term-preview-content > *');
  return content?.outerHTML ?? '';
}

function targets(fixture, path) {
  if (fixture === 'motion-vanilla') {
    if (/angle|tint|intensity/i.test(path)) return ['#light-canvas'];
    if (/duration|overshoot|delay/i.test(path)) return ['#motion-card'];
    return null;
  }
  const key = path.split('.').at(-1);
  if (/cta|button/i.test(key)) return ['.cta'];
  if (/subhead|description/i.test(key)) return ['.subhead'];
  if (/headline|title/i.test(key)) return ['.headline'];
  if (/hover|lift|scale|shadow/i.test(path)) return ['hover', '.preview-card'];
  if (/variant|layout/i.test(path)) return ['.hero', '.preview-card', '.headline'];
  return null;
}

export async function probeControls({ page, browser, spec, tabs, check }) {
  const original = await baseline(browser, spec.fixture);
  const current = await sample(page);
  const differs = Object.keys(original).filter(key => current[key] !== original[key]);
  check('runtime', 'original_appearance', !differs.length, differs.length ? 'changed ' + differs.join(', ') : 'matches fixture');
  const tested = new Set();
  let livePictures = 0;
  for (const index of tabs) {
    const tab = page.locator('.term-tab').nth(index);
    const name = await tab.getAttribute('data-tab');
    await tab.click();
    const rows = page.locator('.term-params:not([hidden]) .term-row[data-path]');
    let hasPicture = false;
    let pictureChanged = false;
    for (const row of await rows.all()) {
      if (!await row.isVisible()) continue;
      const path = await row.getAttribute('data-path');
      const before = await sample(page);
      const visual = await page.evaluate(picture);
      hasPicture ||= Boolean(visual);
      const tweaked = await row.evaluate(tweak);
      await page.waitForTimeout(190);
      const after = await sample(page);
      const changes = Object.keys(before).filter(key => before[key] !== after[key]);
      const expected = targets(spec.fixture, path);
      const ok = tweaked && changes.some(key => !expected || expected.includes(key));
      check('runtime', 'live:' + path, ok, changes.join(', ') || 'no visible change');
      tested.add(path);
      const nextVisual = await page.evaluate(picture);
      if (ok && visual && nextVisual && visual !== nextVisual) pictureChanged = true;
    }
    if (hasPicture) {
      check('runtime', 'preview:' + name, pictureChanged, 'preview and host respond to the same edit');
      if (pictureChanged) livePictures++;
    }
  }
  if (spec.checks.runtime.expectPicture) check('runtime', 'picture_rendered', livePictures > 0, livePictures + ' responsive previews');
  check('runtime', 'live_dom_updates', tested.size > 0, tested.size + ' visible controls exercised');
  return tested;
}
