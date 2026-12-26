import '../../src/drawer.js';
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { closeAll, collectErrors, copyFixture, launch, newPage, openDrawer, serve } from './lib/harness.mjs';

let fixture, site, browser, page, errors;

before(async () => {
  fixture = await copyFixture('plain');
  site = await serve(fixture.root);
  browser = await launch();
});
after(() => closeAll(
  () => browser?.close(),
  () => site?.close(),
  () => fixture?.remove(),
));

async function fresh(query = '', viewport) {
  await page?.context().close();
  page = await newPage(browser, viewport ? { viewport } : undefined);
  errors = collectErrors(page);
  await page.goto(`${site.url}${query ? `?${query}` : ''}`);
  await page.locator('[data-knobs]').waitFor({ state: 'attached' });
}

const tab = name => page.locator('.term-tab', { hasText: new RegExp(`^${name}$`) });
const read = id => page.locator(`#read-${id}`).textContent();

test('hud opens on the first control group with console first and centered geometry', async () => {
  await fresh('layout=hud&theme=plank');
  await openDrawer(page);
  await page.waitForTimeout(220);
  const info = await page.evaluate(() => {
    const host = document.querySelector('[data-knobs]');
    const root = host.shadowRoot;
    const drawer = root.querySelector('.term-drawer');
    const rect = drawer.getBoundingClientRect();
    const tabs = [...root.querySelectorAll('.term-tab')].map(b => b.textContent);
    const active = root.querySelector('.term-tab.active')?.textContent;
    const title = root.querySelector('.term-title')?.textContent;
    const vizHidden = root.querySelector('.term-viz')?.hidden;
    return {
      layout: host.dataset.knobsLayout,
      theme: host.dataset.knobsTheme,
      pointerEvents: getComputedStyle(host).pointerEvents,
      title,
      tabs,
      active,
      vizHidden,
      centerDx: Math.abs((rect.left + rect.right) / 2 - window.innerWidth / 2),
      centerDy: Math.abs((rect.top + rect.bottom) / 2 - window.innerHeight / 2),
      width: Math.round(rect.width),
      height: Math.round(rect.height),
    };
  });
  assert.deepEqual(errors, []);
  assert.equal(info.layout, 'hud');
  assert.equal(info.theme, 'plank');
  assert.equal(info.pointerEvents, 'none');
  assert.equal(info.title, 'fixture');
  assert.deepEqual(info.tabs, ['console', 'performance', 'hero', 'scene']);
  assert.equal(info.active, 'hero');
  assert.equal(info.vizHidden, true);
  assert.ok(info.centerDx <= 1, `centered x delta ${info.centerDx}`);
  assert.ok(info.centerDy <= 1, `centered y delta ${info.centerDy}`);
  assert.ok(info.width >= 400 && info.width <= 440, `hud width ${info.width}`);
  assert.ok(info.height >= 480 && info.height <= 530, `hud height ${info.height}`);
});

test('hud shows a group picture vertically above controls even on narrow viewports', async () => {
  await fresh('layout=hud&theme=plank', { width: 500, height: 800 });
  await openDrawer(page);
  await tab('scene').click();
  await page.waitForFunction(() => window.__frames > 0);
  const layout = await page.evaluate(() => {
    const root = document.querySelector('[data-knobs]').shadowRoot;
    const viz = root.querySelector('.term-viz');
    const vars = root.querySelector('.term-vars');
    const body = root.querySelector('.term-body');
    const params = root.querySelector('.term-params');
    const perf = root.querySelector('.term-page-performance');
    const vizBox = viz.getBoundingClientRect();
    const varsBox = vars.getBoundingClientRect();
    return {
      vizHidden: viz.hidden,
      vizTop: vizBox.top,
      vizBottom: vizBox.bottom,
      vizHeight: vizBox.height,
      varsTop: varsBox.top,
      bodyHeight: Math.round(body.getBoundingClientRect().height),
      paramsHeight: Math.round(params.getBoundingClientRect().height),
      perfDisplay: getComputedStyle(perf).display,
      penFg: window.__pen?.fg,
    };
  });
  assert.deepEqual(errors, []);
  assert.equal(layout.vizHidden, false);
  assert.ok(layout.vizHeight >= 100, `picture height ${layout.vizHeight}`);
  assert.ok(layout.vizBottom <= layout.varsTop + 1, 'picture stacks above controls');
  assert.equal(layout.paramsHeight, layout.bodyHeight, 'params pane fills the HUD body');
  assert.equal(layout.perfDisplay, 'none', 'hidden performance pane stays hidden');
  assert.equal(layout.penFg, '#ffffff');
});

test('hud can be dragged, clamps to viewport, persists position, and resets on double-click', async () => {
  await fresh('layout=hud&theme=plank');
  await openDrawer(page);
  await page.waitForTimeout(200);
  const before = await page.locator('.term-drawer').boundingBox();
  const bar = await page.locator('.term-titlebar').boundingBox();

  await page.mouse.move(bar.x + 40, bar.y + bar.height / 2);
  await page.mouse.down();
  await page.mouse.move(bar.x - 260, bar.y - 120, { steps: 5 });
  await page.mouse.up();

  const moved = await page.locator('.term-drawer').boundingBox();
  assert.ok(moved.x < before.x - 200, `moved x ${moved.x} vs ${before.x}`);
  assert.ok(moved.y < before.y - 80, `moved y ${moved.y} vs ${before.y}`);

  // Reloading keeps the dragged position from sessionStorage.
  await page.reload();
  await page.locator('.term.open .term-drawer').waitFor();
  await page.waitForTimeout(200);
  const afterReload = await page.locator('.term-drawer').boundingBox();
  assert.ok(Math.abs(afterReload.x - moved.x) <= 2, `persisted x ${afterReload.x} vs ${moved.x}`);
  assert.ok(Math.abs(afterReload.y - moved.y) <= 2, `persisted y ${afterReload.y} vs ${moved.y}`);

  // Double-clicking the title bar resets back to the bottom-right anchor.
  const barAfter = await page.locator('.term-titlebar').boundingBox();
  await page.mouse.dblclick(barAfter.x + 40, barAfter.y + barAfter.height / 2);
  const reset = await page.locator('.term-drawer').boundingBox();
  assert.ok(Math.abs(reset.x - before.x) <= 2, `reset x ${reset.x} vs ${before.x}`);
  assert.ok(Math.abs(reset.y - before.y) <= 2, `reset y ${reset.y} vs ${before.y}`);
  assert.deepEqual(errors, []);
});

test('plank theme renders segmented pills, reset actions, and dark/light schemes', async () => {
  await fresh('layout=hud&theme=plank');
  await openDrawer(page);

  // Compact select renders as segmented pills.
  const pills = page.locator('[data-path="hero.variant"] .term-pill');
  assert.deepEqual(await pills.allTextContents(), ['split', 'full', 'stacked']);
  await pills.nth(2).click();
  assert.equal(await read('hero-variant'), 'stacked');
  assert.equal(await pills.nth(2).getAttribute('aria-pressed'), 'true');

  // Toggle renders as Off / On segmented pills.
  const togglePills = page.locator('[data-path="hero.badge"] .term-pill');
  assert.deepEqual(await togglePills.allTextContents(), ['Off', 'On']);
  await togglePills.nth(0).click();
  assert.equal(await read('hero-badge'), '0');

  // Modified rows expose a Reset button that restores the default.
  const resetBtn = page.locator('[data-path="hero.variant"] .term-reset');
  assert.equal(await resetBtn.isVisible(), true);
  await resetBtn.click();
  assert.equal(await read('hero-variant'), 'split');
  assert.equal(await resetBtn.isVisible(), false);

  const darkColors = await page.evaluate(() => {
    const root = document.querySelector('[data-knobs]').shadowRoot;
    const term = root.querySelector('.term');
    return { scheme: term.dataset.scheme, fg: getComputedStyle(term).color };
  });
  assert.deepEqual(darkColors, { scheme: 'dark', fg: 'rgb(255, 255, 255)' });

  // Light variant switches to light scheme and dark ink.
  await fresh('layout=hud&theme=plank-light');
  await openDrawer(page);
  const lightColors = await page.evaluate(() => {
    const root = document.querySelector('[data-knobs]').shadowRoot;
    const term = root.querySelector('.term');
    return { scheme: term.dataset.scheme, fg: getComputedStyle(term).color };
  });
  assert.deepEqual(lightColors, { scheme: 'light', fg: 'rgb(17, 17, 17)' });
  assert.deepEqual(errors, []);
});

test('dial theme renders DialKit full-bleed sliders, inline numeric edit, segmented pills, and dark/light schemes', async () => {
  await fresh('layout=hud&theme=dial');
  await openDrawer(page);

  const darkInfo = await page.evaluate(() => {
    const root = document.querySelector('[data-knobs]').shadowRoot;
    const term = root.querySelector('.term');
    const drawer = root.querySelector('.term-drawer');
    const slider = root.querySelector('[data-path="hero.overlay"] .term-dial-slider');
    return {
      theme: term.dataset.theme,
      scheme: term.dataset.scheme,
      bg: getComputedStyle(drawer).backgroundColor,
      radius: getComputedStyle(drawer).borderRadius,
      sliderHeight: Math.round(slider.getBoundingClientRect().height),
      hashmarks: slider.querySelectorAll('.term-dial-hashmark').length,
    };
  });
  assert.deepEqual(darkInfo, {
    theme: 'dial',
    scheme: 'dark',
    bg: 'rgb(33, 33, 33)',
    radius: '14px',
    sliderHeight: 36,
    hashmarks: 9,
  });

  // Clicking the slider value opens inline numeric edit and commits on Enter.
  const valueEl = page.locator('[data-path="hero.overlay"] .term-dial-value');
  await valueEl.click();
  const numInput = page.locator('[data-path="hero.overlay"] .term-dial-input');
  assert.equal(await numInput.isVisible(), true);
  await numInput.fill('0.75');
  await numInput.press('Enter');
  assert.equal(await read('hero-overlay'), '0.75');
  assert.equal(await numInput.isVisible(), false);

  // Compact select renders as segmented pills inside the 36px row.
  const pills = page.locator('[data-path="hero.variant"] .term-pill');
  assert.deepEqual(await pills.allTextContents(), ['split', 'full', 'stacked']);
  await pills.nth(1).click();
  assert.equal(await read('hero-variant'), 'full');
  assert.equal(await pills.nth(1).getAttribute('aria-pressed'), 'true');

  // Keyboard arrow on Dial slider updates value and Backspace resets it.
  const slider = page.locator('[data-path="hero.overlay"] .term-dial-slider');
  await slider.focus();
  await slider.press('ArrowRight');
  assert.equal(await read('hero-overlay'), '0.76');
  await slider.press('Backspace');
  assert.equal(await read('hero-overlay'), '0.4');

  // Light variant uses #fafafa surface and dark ink.
  await fresh('layout=hud&theme=dial-light');
  await openDrawer(page);
  const lightInfo = await page.evaluate(() => {
    const root = document.querySelector('[data-knobs]').shadowRoot;
    const term = root.querySelector('.term');
    const drawer = root.querySelector('.term-drawer');
    return { scheme: term.dataset.scheme, bg: getComputedStyle(drawer).backgroundColor };
  });
  assert.deepEqual(lightInfo, { scheme: 'light', bg: 'rgb(250, 250, 250)' });
  assert.deepEqual(errors, []);
});

test('drawer + plank and hud + terminal combinations mount cleanly', async () => {
  await fresh('layout=drawer&theme=plank');
  await openDrawer(page);
  const dp = await page.evaluate(() => {
    const root = document.querySelector('[data-knobs]').shadowRoot;
    const term = root.querySelector('.term');
    return { layout: term.dataset.layout, theme: term.dataset.theme, titlebar: getComputedStyle(root.querySelector('.term-titlebar')).display };
  });
  assert.deepEqual(dp, { layout: 'drawer', theme: 'plank', titlebar: 'none' });
  assert.deepEqual(errors, []);

  await fresh('layout=hud&theme=terminal');
  await openDrawer(page);
  const ht = await page.evaluate(() => {
    const root = document.querySelector('[data-knobs]').shadowRoot;
    const term = root.querySelector('.term');
    return { layout: term.dataset.layout, theme: term.dataset.theme, titlebar: getComputedStyle(root.querySelector('.term-titlebar')).display };
  });
  assert.deepEqual(ht, { layout: 'hud', theme: 'terminal', titlebar: 'flex' });
  assert.deepEqual(errors, []);
});

test('top, left, and right drawer orientations anchor to their edges and stack pictures on sides', async () => {
  await fresh('layout=drawer-top&theme=plank');
  await openDrawer(page);
  await page.waitForTimeout(260);
  const topRect = await page.evaluate(() => {
    const host = document.querySelector('[data-knobs]');
    const drawer = host.shadowRoot.querySelector('.term-drawer');
    const r = drawer.getBoundingClientRect();
    return { edge: host.dataset.knobsEdge, top: Math.round(r.top), left: Math.round(r.left), width: Math.round(r.width) };
  });
  assert.deepEqual(topRect, { edge: 'top', top: 0, left: 0, width: 1280 });

  await fresh('layout=drawer-left&theme=plank');
  await openDrawer(page);
  await page.waitForTimeout(260);
  await tab('scene').click();
  await page.waitForFunction(() => window.__frames > 0);
  const leftInfo = await page.evaluate(() => {
    const host = document.querySelector('[data-knobs]');
    const root = host.shadowRoot;
    const r = root.querySelector('.term-drawer').getBoundingClientRect();
    const viz = root.querySelector('.term-viz').getBoundingClientRect();
    const vars = root.querySelector('.term-vars').getBoundingClientRect();
    return {
      edge: host.dataset.knobsEdge,
      left: Math.round(r.left),
      top: Math.round(r.top),
      height: Math.round(r.height),
      width: Math.round(r.width),
      stacked: viz.bottom <= vars.top + 1,
    };
  });
  assert.deepEqual(leftInfo, { edge: 'left', left: 0, top: 0, height: 800, width: 380, stacked: true });

  await fresh('layout=drawer-right&theme=terminal');
  await openDrawer(page);
  await page.waitForTimeout(260);
  const rightInfo = await page.evaluate(() => {
    const host = document.querySelector('[data-knobs]');
    const r = host.shadowRoot.querySelector('.term-drawer').getBoundingClientRect();
    return {
      edge: host.dataset.knobsEdge,
      right: Math.round(r.right),
      top: Math.round(r.top),
      height: Math.round(r.height),
      width: Math.round(r.width),
    };
  });
  assert.deepEqual(rightInfo, { edge: 'right', right: 1280, top: 0, height: 800, width: 380 });
  assert.deepEqual(errors, []);
});

test('invalid layout or theme throws a clear error', async () => {
  await page?.context().close();
  page = await newPage(browser);
  errors = collectErrors(page);
  await page.goto(`${site.url}?layout=sidebar`);
  await page.waitForTimeout(150);
  assert.ok(errors.some(e => e.includes('unknown layout: sidebar')), `errors: ${errors.join('; ')}`);

  await page.context().close();
  page = await newPage(browser);
  errors = collectErrors(page);
  await page.goto(`${site.url}?theme=neon`);
  await page.waitForTimeout(150);
  assert.ok(errors.some(e => e.includes('unknown theme: neon')), `errors: ${errors.join('; ')}`);
});
