import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { closeAll, collectErrors, launch, newPage, repo } from './lib/harness.mjs';
import { servePlayground } from '../../playground/server.mjs';

mkdirSync(join(repo, 'tests', '.tmp'), { recursive: true });
const drafts = mkdtempSync(join(repo, 'tests', '.tmp', 'drafts-'));
const captures = mkdtempSync(join(repo, 'tests', '.tmp', 'captures-'));

let site, browser;
before(async () => {
  site = await servePlayground({ drafts, captures, logLevel: 'error' });
  browser = await launch();
});
after(() => closeAll(
  () => browser?.close(),
  () => site?.close(),
  () => rmSync(drafts, { recursive: true, force: true }),
  () => rmSync(captures, { recursive: true, force: true }),
));

async function openShowcase(query = 'layout=hud&theme=plank') {
  const page = await newPage(browser, { viewport: { width: 1280, height: 800 } });
  const errors = collectErrors(page);
  await page.addInitScript(() => {
    window.__copied = [];
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: text => {
          window.__copied.push(text);
          return Promise.resolve();
        },
      },
    });
  });
  await page.goto(`${site.url}stage.html?s=showcase&${query}`);
  await page.locator('body[data-ready]').waitFor();
  await page.locator('.term.open .term-drawer').waitFor();
  return { page, errors };
}

test('footer copy defaults appears only when modified, copies { changed, all } JSON, and hides on reset', async () => {
  const { page, errors } = await openShowcase('layout=hud&theme=plank');
  try {
    const resetAll = page.locator('.term-reset-all');
    const footer = page.locator('.term-footer');
    const copyBtn = page.locator('.term-copy-defaults');
    assert.equal(await page.locator('.term-copy, .term-head-copy').count(), 0, 'header copy buttons removed');
    assert.equal(await resetAll.isVisible(), false);
    assert.equal(await footer.isVisible(), false, 'footer hidden before any change');

    // Change a control -> global Reset and footer "copy defaults" appear.
    await page.locator('[data-path="mark.style"] .term-pill', { hasText: 'Outline' }).click();
    assert.equal(await resetAll.isVisible(), true);
    assert.equal(await footer.isVisible(), true);
    assert.equal(await copyBtn.isVisible(), true);
    assert.match(await copyBtn.innerText(), /copy defaults/);

    await copyBtn.click();
    assert.match(await copyBtn.innerText(), /copied/);
    const payload = JSON.parse(await page.evaluate(() => window.__copied.at(-1)));
    assert.deepEqual(payload.changed, { 'mark.style': 'outline' });
    assert.equal(payload.all['mark.style'], 'outline');
    assert.equal(payload.all['mark.angle'], 0);
    assert.equal(payload.all['layout.palette'], 'obsidian');

    // Reset all restores default and hides both header reset and footer.
    await resetAll.click();
    assert.equal(await resetAll.isVisible(), false);
    assert.equal(await footer.isVisible(), false);
    const afterReset = await page.evaluate(() => window.__stage.store.control('mark.style'));
    assert.equal(afterReset, 'solid');
    assert.deepEqual(errors, []);
  } finally {
    await page.context().close();
  }
});

test('chromeless sticky preview zooms through 4 stages and action chip copies live SVG', async () => {
  const { page, errors } = await openShowcase('layout=hud&theme=plank');
  try {
    const stage = page.locator('.term-preview .term-preview-stage');
    const frame = page.locator('.term-preview .term-preview-frame');
    assert.equal(await stage.isVisible(), true);
    assert.equal(await frame.getAttribute('data-zoom'), '0');
    assert.equal(await page.locator('.term-preview-foot').count(), 0, 'preview frame has no utility footer bar');

    // Click stage cycles 0 -> 1 -> 2 -> 3 -> 0.
    await stage.click();
    assert.equal(await frame.getAttribute('data-zoom'), '1');
    await stage.click();
    assert.equal(await frame.getAttribute('data-zoom'), '2');
    await stage.click();
    assert.equal(await frame.getAttribute('data-zoom'), '3');
    await stage.click();
    assert.equal(await frame.getAttribute('data-zoom'), '0');

    // Action chip below controls copies live SVG reflecting current controls.
    await page.evaluate(() => window.__stage.store.set('mark.angle', -45));
    await page.locator('.term-action-chip', { hasText: 'Copy SVG' }).click();
    const svg = await page.evaluate(() => window.__copied.at(-1));
    assert.match(svg, /^<svg /);
    assert.match(svg, /rotate\(-45 12 12\)/);
    assert.deepEqual(errors, []);
  } finally {
    await page.context().close();
  }
});

test('interactive curvePreview drags handles live and switches easing to custom', async () => {
  const { page, errors } = await openShowcase('layout=hud&theme=plank');
  try {
    await page.locator('.term-tab[data-tab="motion"]').click();
    const p1 = page.locator('.kp-pv-knob[data-handle="p1"]');
    assert.equal(await p1.isVisible(), true);
    assert.equal(await page.locator('[data-path="motion.x1"]').isVisible(), false, 'precision handle sliders stay hidden on presets');

    // Drag P1 handle to the left/up inside the curve SVG.
    const box = await p1.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x - 60, box.y - 25, { steps: 6 });
    await page.mouse.up();

    const state = await page.evaluate(() => ({
      easing: window.__stage.store.control('motion.easing'),
      x1: window.__stage.store.control('motion.x1'),
      y1: window.__stage.store.control('motion.y1'),
    }));
    assert.equal(state.easing, 'custom');
    assert.ok(state.x1 < 0.79, `dragging P1 left lowered x1 (${state.x1})`);
    assert.ok(state.y1 > 0.14, `dragging P1 up raised y1 (${state.y1})`);
    assert.equal(await page.locator('[data-path="motion.x1"]').isVisible(), true, 'precision sliders reveal on custom curve');

    // Clicking the readout card copies the CSS transition string.
    await page.locator('.term-readout.is-copyable').click();
    const css = await page.evaluate(() => window.__copied.at(-1));
    assert.match(css, /^transition: all 340ms cubic-bezier\(/);
    assert.deepEqual(errors, []);
  } finally {
    await page.context().close();
  }
});

test('showcase single-purpose tabs exercise swatches, conditional controls, icon grid, dropdown, stops, readouts, and actions', async () => {
  const { page, errors } = await openShowcase('layout=hud&theme=plank');
  try {
    // Layout tab: swatches, when(), self-contained template icon grid preset, custom toggle labels.
    await page.locator('.term-tab[data-tab="layout"]').click();
    assert.equal(await page.locator('[data-path="layout.palette"] .term-swatch-pill').count(), 8);
    await page.locator('[data-path="layout.palette"] .term-swatch-pill', { hasText: 'Cobalt' }).click();
    assert.equal(await page.evaluate(() => window.__stage.store.control('layout.palette')), 'cobalt');

    // Conditional controls hide when sidebar is flush/off.
    assert.equal(await page.locator('[data-path="layout.sidebarWidth"]').isVisible(), true);
    assert.equal(await page.locator('[data-path="layout.sidebarInset"]').isVisible(), true);
    await page.locator('[data-path="layout.sidebar"] .term-pill', { hasText: 'Flush' }).click();
    assert.equal(await page.locator('[data-path="layout.sidebarWidth"]').isVisible(), true);
    assert.equal(await page.locator('[data-path="layout.sidebarInset"]').isVisible(), false);
    await page.locator('[data-path="layout.sidebar"] .term-pill', { hasText: 'Off' }).click();
    assert.equal(await page.locator('[data-path="layout.sidebarWidth"]').isVisible(), false);

    // Template icon grid preset updates controls within layout itself.
    await page.locator('[data-path="layout.template"] .term-grid-btn', { hasText: 'Split' }).click();
    assert.equal(await page.evaluate(() => window.__stage.store.control('layout.sidebar')), 'flush');
    assert.equal(await page.evaluate(() => window.__stage.store.control('layout.columns')), 2);
    assert.equal(await page.evaluate(() => window.__stage.store.control('layout.header')), 1);

    // Motion tab: grouped custom dropdown (Escape closes only menu, not HUD), preset strip.
    await page.locator('.term-tab[data-tab="motion"]').click();
    await page.locator('[data-path="motion.easing"] .term-dropdown-btn').click();
    assert.equal(await page.locator('[data-path="motion.easing"] .term-dropdown-menu').isVisible(), true);
    assert.equal(await page.locator('[data-path="motion.easing"] .term-dropdown-group').count(), 5);
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('[data-path="motion.easing"] .term-dropdown-menu').isVisible(), false);
    assert.equal(await page.locator('.term.open').count(), 1, 'Escape closed only dropdown, not HUD');

    await page.locator('[data-path="motion.duration"] .term-strip-btn', { hasText: '560ms' }).click();
    assert.equal(await page.evaluate(() => window.__stage.store.control('motion.duration')), 560);

    // Type tab: stepped slider stops + computed readout + Copy CSS chip.
    await page.locator('.term-tab[data-tab="type"]').click();
    await page.locator('[data-path="type.length"] .term-stop-btn', { hasText: 'Full' }).click();
    assert.match(await page.locator('[data-path="type.length"] .term-value').textContent(), /^Full · \d+w$/);
    await page.locator('.term-action-chip', { hasText: 'Copy CSS' }).click();
    assert.match(await page.evaluate(() => window.__copied.at(-1)), /font-size: 13px;.*font-weight: 400;/);

    // Surface tab: flush OKLCH swatch + click-to-copy readout + presets (with light ink flip) + conditional grain.
    await page.locator('.term-tab[data-tab="surface"]').click();
    assert.match(await page.locator('.term-readout-val').first().textContent(), /0\.215 0\.006 265°/);
    await page.locator('.term-readout.is-copyable').click();
    assert.equal(await page.evaluate(() => window.__copied.at(-1)), 'oklch(0.215 0.006 265)');
    await page.locator('[data-path="surface.grain"] .term-pill', { hasText: 'Off' }).click();
    assert.equal(await page.locator('[data-path="surface.grainAmount"]').isVisible(), false);
    await page.locator('.term-presets-row .term-pill', { hasText: 'Paper' }).click();
    assert.equal(await page.evaluate(() => window.__stage.store.control('surface.oklchL')), 0.9);
    assert.equal(await page.locator('.kp-pv-swatch').getAttribute('data-ink'), 'dark');

    // Volume tab: material presets, color control, and draggable density/softness profile.
    await page.locator('.term-tab[data-tab="volume"]').click();
    const volCanvas = page.locator('.term-preview canvas');
    assert.equal(await volCanvas.isVisible(), true);
    await page.locator('.term-presets-row .term-pill', { hasText: 'Ember' }).click();
    assert.equal(await page.evaluate(() => window.__stage.store.control('volume.tint')), '#f5a962');
    const vBox = await volCanvas.boundingBox();
    await page.mouse.move(vBox.x + vBox.width * 0.72, vBox.y + vBox.height * 0.5);
    await page.mouse.down();
    await page.mouse.move(vBox.x + vBox.width * 0.88, vBox.y + vBox.height * 0.2, { steps: 4 });
    await page.mouse.up();
    const volAfter = await page.evaluate(() => ({
      density: window.__stage.store.control('volume.density'),
      softness: window.__stage.store.control('volume.softness'),
    }));
    assert.ok(volAfter.density > 10.6, `dragging profile up increased density (${volAfter.density})`);
    assert.ok(volAfter.softness > 0.11, `dragging profile right increased softness (${volAfter.softness})`);

    // All tab titles are lowercase.
    const tabTitles = await page.locator('.term-tab').allTextContents();
    assert.ok(tabTitles.every(t => t === t.toLowerCase()), `expected all lowercase tabs: ${tabTitles.join(', ')}`);

    // Dispersal tab: actual wings-vdb dispersal controls & clicking burst curve toggles preview.
    await page.locator('.term-tab[data-tab="dispersal"]').click();
    const dispCanvas = page.locator('.term-preview canvas');
    assert.equal(await dispCanvas.isVisible(), true);
    assert.equal(await page.evaluate(() => window.__stage.store.control('dispersal.fracture')), 0.31);
    assert.equal(await page.evaluate(() => window.__stage.store.control('dispersal.preview')), 1);
    const dBox = await dispCanvas.boundingBox();
    await page.mouse.click(dBox.x + dBox.width * 0.88, dBox.y + dBox.height * 0.5);
    assert.equal(await page.evaluate(() => window.__stage.store.control('dispersal.preview')), 0);

    // Scroll tab: wings-vdb scroll track + conditional snapRange/snapDelay/snapTime controls.
    await page.locator('.term-tab[data-tab="scroll"]').click();
    assert.equal(await page.locator('.term-preview canvas').isVisible(), true);
    assert.equal(await page.locator('[data-path="scroll.snapRange"]').isVisible(), true);
    assert.equal(await page.locator('[data-path="scroll.snapDelay"]').isVisible(), true);
    assert.equal(await page.locator('[data-path="scroll.snapTime"]').isVisible(), true);
    await page.locator('[data-path="scroll.snap"] .term-pill', { hasText: 'off' }).click();
    assert.equal(await page.locator('[data-path="scroll.snapRange"]').isVisible(), false);
    assert.equal(await page.locator('[data-path="scroll.snapDelay"]').isVisible(), false);
    assert.equal(await page.locator('[data-path="scroll.snapTime"]').isVisible(), false);
    await page.locator('[data-path="scroll.snap"] .term-pill', { hasText: 'on' }).click();
    assert.equal(await page.locator('[data-path="scroll.snapRange"]').isVisible(), true);

    // Dive tab: wings-vdb 3-panel visual + dragging by-progress curves scrubs dive.hold.
    await page.locator('.term-tab[data-tab="dive"]').click();
    const diveCanvas = page.locator('.term-preview canvas');
    assert.equal(await diveCanvas.isVisible(), true);
    const diveBox = await diveCanvas.boundingBox();
    await page.mouse.move(diveBox.x + diveBox.width * 0.45, diveBox.y + diveBox.height * 0.5);
    await page.mouse.down();
    await page.mouse.move(diveBox.x + diveBox.width * 0.65, diveBox.y + diveBox.height * 0.5, { steps: 4 });
    await page.mouse.up();
    const diveHold = await page.evaluate(() => window.__stage.store.control('dive.hold'));
    assert.ok(diveHold > 0.5, `dragging dive progress panel raised hold (${diveHold})`);

    // Render tab: interactive sun dial, pending-changes counter, async render job, and Copy CLI.
    await page.locator('.term-tab[data-tab="render"]').click();
    const renderCanvas = page.locator('.term-preview canvas');
    assert.equal(await renderCanvas.isVisible(), true);
    assert.match(await page.locator('.term-readout-val').first().textContent(), /Preview · 64 spp · 1080p/);
    const rBox = await renderCanvas.boundingBox();
    await page.mouse.move(rBox.x + 54, rBox.y + 48);
    await page.mouse.down();
    await page.mouse.move(rBox.x + 76, rBox.y + 34, { steps: 4 });
    await page.mouse.up();
    assert.match(await page.locator('.term-readout-val').first().textContent(), /changes? pending/);
    await page.locator('.term-action-chip', { hasText: 'Preview' }).click();
    await page.waitForFunction(() => {
      const root = document.querySelector('[data-knobs]').shadowRoot;
      const val = root.querySelector('.term-readout-val')?.textContent ?? '';
      return val.startsWith('Preview · 64 spp');
    }, undefined, { timeout: 3000 });
    await page.locator('.term-action-chip', { hasText: 'Copy CLI' }).click();
    assert.match(await page.evaluate(() => window.__copied.at(-1)), /^blender -b scene\.blend -E CYCLES -- --samples 64/);

    // States tab: no preview header, stateless Jump-to-state action chips + live readout.
    await page.locator('.term-tab[data-tab="states"]').click();
    assert.equal(await page.locator('.term-preview').isVisible(), false);
    await page.locator('.term-action-chip', { hasText: 'Loading' }).click();
    assert.equal(await page.locator('.term-readout-val').last().textContent(), 'Loading');

    // Footer stays visible now because controls were modified.
    assert.equal(await page.locator('.term-footer').isVisible(), true);
    assert.deepEqual(errors, []);
  } finally {
    await page.context().close();
  }
});

test('plank theme matches typography, flush tabs/sliders, and dark preview well', async () => {
  const { page, errors } = await openShowcase('layout=hud&theme=plank');
  try {
    await page.evaluate(() => document.fonts.ready);
    const metrics = await page.evaluate(() => {
      const root = document.querySelector('[data-knobs]').shadowRoot;
      const title = root.querySelector('.term-title');
      const firstTab = root.querySelector('.term-tab');
      const previewStage = root.querySelector('.term-preview-stage');
      const sliderRow = root.querySelector('[data-path="mark.padding"]');
      const sliderLabel = sliderRow.querySelector('.term-key');
      const sliderBar = sliderRow.querySelector('.term-range, .term-bar');
      return {
        fontLoaded: document.fonts.check('400 12px "ABC Areal"'),
        tabLetterSpacing: parseFloat(getComputedStyle(firstTab).letterSpacing),
        tabWeight: getComputedStyle(firstTab).fontWeight,
        tabTransform: getComputedStyle(firstTab).textTransform,
        titleLeft: Math.round(title.getBoundingClientRect().left),
        tabLeft: Math.round(firstTab.getBoundingClientRect().left),
        tileBg: getComputedStyle(previewStage).backgroundColor,
        sliderLeftDelta: Math.abs(
          Math.round(sliderBar.getBoundingClientRect().left) - Math.round(sliderLabel.getBoundingClientRect().left),
        ),
      };
    });
    assert.equal(metrics.fontLoaded, true, 'ABC Areal loaded in playground');
    assert.ok(metrics.tabLetterSpacing > 0, `button inherits letter-spacing: ${metrics.tabLetterSpacing}`);
    assert.equal(metrics.tabWeight, '400');
    assert.equal(metrics.tabTransform, 'lowercase');
    assert.equal(metrics.tabLeft, metrics.titleLeft, 'first tab aligns flush with header title');
    assert.equal(metrics.tileBg, 'rgb(0, 0, 0)', 'preview tile sits in true black well');
    assert.ok(metrics.sliderLeftDelta <= 1, `slider aligns flush with label (delta ${metrics.sliderLeftDelta})`);
    assert.deepEqual(errors, []);
  } finally {
    await page.context().close();
  }
});

test('modifying controls and clicking Copy produces zero layout shift', async () => {
  const { page, errors } = await openShowcase('layout=hud&theme=plank');
  try {
    const snapRects = selectors => page.evaluate(sels => {
      const root = document.querySelector('[data-knobs]').shadowRoot;
      const vars = root.querySelector('.term-vars');
      const out = {};
      for (const [name, sel] of Object.entries(sels)) {
        const el = root.querySelector(sel);
        const r = el.getBoundingClientRect();
        const scrollY = vars?.contains(el) ? vars.scrollTop : 0;
        out[name] = { x: Math.round(r.x), y: Math.round(r.y + scrollY), w: Math.round(r.width), h: Math.round(r.height) };
      }
      return out;
    }, selectors);

    // 1. Mark tab: modifying slider & clicking footer copy defaults + Copy SVG chip.
    const markSelectors = {
      title: '.term-title',
      close: '.term-hud-close',
      svgBtn: '.term-action-chip',
      slider1: '[data-path="mark.padding"] .term-range',
      slider2: '[data-path="mark.lockupSize"] .term-range',
      slider3: '[data-path="mark.angle"] .term-range',
    };
    const beforeMark = await snapRects(markSelectors);
    await page.evaluate(() => window.__stage.store.set('mark.padding', 24));
    const beforeCopyBtn = await snapRects({ copyDefaults: '.term-copy-defaults' });
    await page.locator('.term-copy-defaults').click();
    await page.locator('.term-action-chip', { hasText: 'Copy SVG' }).click();
    const afterMark = await snapRects(markSelectors);
    const afterCopyBtn = await snapRects({ copyDefaults: '.term-copy-defaults' });
    assert.deepEqual(afterMark, beforeMark, 'Mark tab rects must not shift when reset icons or footer appear');
    assert.deepEqual(afterCopyBtn, beforeCopyBtn, 'footer copy defaults button keeps fixed width on Copied');

    // 2. Motion tab: modifying easing, duration, stagger bounds, and clicking copyable readout.
    await page.locator('.term-tab[data-tab="motion"]').click();
    const motionSelectors = {
      readout: '.term-readout.is-copyable',
      easingBtn: '[data-path="motion.easing"] .term-dropdown-btn',
      durationStrip: '[data-path="motion.duration"] .term-strip',
      gapMinRange: '[data-path="motion.gapMinMs"] .term-range',
      gapMaxRange: '[data-path="motion.gapMaxMs"] .term-range',
    };
    const beforeMotion = await snapRects(motionSelectors);
    await page.evaluate(() => {
      window.__stage.store.set('motion.easing', 'ease');
      window.__stage.store.set('motion.duration', 560);
      window.__stage.store.set('motion.gapMinMs', 80);
    });
    await page.locator('.term-readout.is-copyable').click();
    const afterMotion = await snapRects(motionSelectors);
    assert.deepEqual(afterMotion, beforeMotion, 'Motion tab rects must not shift when reset icons or Copied appear');

    // 3. Layout tab: modifying swatch & inline toggle pills.
    await page.locator('.term-tab[data-tab="layout"]').click();
    const layoutSelectors = {
      swatches: '[data-path="layout.palette"] .term-swatches',
      sidebarPills: '[data-path="layout.sidebar"] .term-pills',
      headerPills: '[data-path="layout.header"] .term-pills',
    };
    const beforeLayout = await snapRects(layoutSelectors);
    await page.locator('[data-path="layout.palette"] .term-swatch-pill', { hasText: 'Cobalt' }).click();
    await page.locator('[data-path="layout.header"] .term-pill', { hasText: 'Full' }).click();
    const afterLayout = await snapRects(layoutSelectors);
    assert.deepEqual(afterLayout, beforeLayout, 'Layout tab rects must not shift on modification');
    assert.deepEqual(errors, []);
  } finally {
    await page.context().close();
  }
});

test('phone drawers stack previews and zoom never crowds out HUD controls', async () => {
  for (const [layout, width, height] of [['drawer', 390, 844], ['drawer-top', 390, 844], ['hud', 844, 390]]) {
    const { page, errors } = await openShowcase(`layout=${layout}&theme=plank`);
    try {
      await page.setViewportSize({ width, height });
      const preview = page.locator('.term-preview .term-preview-stage');
      for (let i = 0; i < 3; i++) await preview.click();
      await page.waitForTimeout(220);
      const vars = await page.locator('.term-vars').boundingBox();
      const pane = await page.locator('.term-params').boundingBox();
      assert.ok(vars.width >= pane.width - 1);
      assert.ok(vars.height >= pane.height * 0.45);
      assert.deepEqual(errors, []);
    } finally { await page.context().close(); }
  }
});
