import '../../src/drawer.js';
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { closeAll, collectErrors, copyFixture, launch, newPage, openDrawer, serve, type } from './lib/harness.mjs';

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

async function fresh(query = '', contextOpts = {}) {
  await page?.context().close();
  page = await newPage(browser, contextOpts);
  errors = collectErrors(page);
  await page.goto(`${site.url}${query ? `?${query}` : ''}`);
  await page.locator('[data-knobs]').waitFor({ state: 'attached' });
}

const tab = name => page.locator('.term-tab', { hasText: new RegExp(`^${name}$`) });
const read = id => page.locator(`#read-${id}`).textContent();

test('defaultOpen opens immediately and trigger chip re-opens after close', async () => {
  await fresh('layout=hud&theme=plank&defaultOpen=1&trigger=pill');
  await page.locator('.term.open .term-drawer').waitFor();
  assert.equal(await page.locator('.term-trigger').isVisible(), false);

  await page.locator('.term-hud-close').click();
  assert.equal(await page.locator('.term.open').count(), 0);
  assert.equal(await page.locator('.term-trigger').isVisible(), true);

  await page.locator('.term-trigger').click();
  await page.locator('.term.open .term-drawer').waitFor();
  assert.deepEqual(errors, []);
});

test('custom shortcut toggles panel and shortcut=false disables it', async () => {
  await fresh('shortcut=k');
  await page.keyboard.press('Backquote');
  assert.equal(await page.locator('.term.open').count(), 0);
  await page.keyboard.press('k');
  await page.locator('.term.open .term-drawer').waitFor();

  await fresh('shortcut=false');
  await page.keyboard.press('Backquote');
  assert.equal(await page.locator('.term.open').count(), 0);
  assert.deepEqual(errors, []);
});

test('hud anchor positions panel at requested corner and auto theme follows color scheme', async () => {
  await fresh('layout=hud&theme=auto&anchor=bottom-right&defaultOpen=1', { colorScheme: 'light' });
  await page.waitForTimeout(220);
  const light = await page.evaluate(() => {
    const root = document.querySelector('[data-knobs]').shadowRoot;
    const r = root.querySelector('.term-drawer').getBoundingClientRect();
    return {
      scheme: root.querySelector('.term').dataset.scheme,
      rightGap: Math.round(window.innerWidth - r.right),
      bottomGap: Math.round(window.innerHeight - r.bottom),
    };
  });
  assert.deepEqual(light, { scheme: 'light', rightGap: 16, bottomGap: 16 });

  await fresh('layout=hud&theme=auto&anchor=top-left&defaultOpen=1', { colorScheme: 'dark' });
  await page.waitForTimeout(220);
  const dark = await page.evaluate(() => {
    const root = document.querySelector('[data-knobs]').shadowRoot;
    const r = root.querySelector('.term-drawer').getBoundingClientRect();
    return {
      scheme: root.querySelector('.term').dataset.scheme,
      leftGap: Math.round(r.left),
      topGap: Math.round(r.top),
    };
  });
  assert.deepEqual(dark, { scheme: 'dark', leftGap: 16, topGap: 16 });
  assert.deepEqual(errors, []);
});

test('persist=false avoids localStorage and urlSync hydrates and syncs URL params', async () => {
  const seed = encodeURIComponent(JSON.stringify({ 'hero.variant': 'stacked', 'hero.overlay': 0.75 }));
  await fresh(`persist=false&urlSync=1&defaultOpen=1&knobs=${seed}`);
  assert.equal(await read('hero-variant'), 'stacked');
  assert.equal(await read('hero-overlay'), '0.75');
  assert.equal(await page.evaluate(() => localStorage.getItem('fixture:values')), null);

  await tab('hero').click();
  await page.locator('button[aria-label="hero.badge"]').click();
  const synced = await page.evaluate(() => JSON.parse(new URLSearchParams(location.search).get('knobs')));
  assert.deepEqual(synced, { 'hero.variant': 'stacked', 'hero.overlay': 0.75, 'hero.badge': 0 });
  assert.deepEqual(errors, []);
});

test('tabs config hides console/performance and initialTab opens a chosen tab', async () => {
  const tabs = encodeURIComponent(JSON.stringify({ console: false, performance: false, changes: true }));
  await fresh(`layout=hud&theme=plank&defaultOpen=1&tabs=${tabs}&initialTab=changes`);
  const labels = await page.locator('.term-tab').allTextContents();
  assert.deepEqual(labels, ['changes', 'hero', 'scene']);
  assert.equal(await page.locator('.term-tab.active').textContent(), 'changes');
  assert.deepEqual(errors, []);
});

test('changes tab tracks diffs across groups and resets individually or all at once', async () => {
  const tabs = encodeURIComponent(JSON.stringify({ changes: true }));
  await fresh(`layout=hud&theme=plank&defaultOpen=1&tabs=${tabs}`);
  await page.locator('[data-path="hero.variant"] .term-pill').nth(2).click();
  await tab('changes').click();

  assert.match(await page.locator('.kp-count').textContent(), /1 changed/);
  assert.match(await page.locator('.kp-diff-path').first().textContent(), /hero\.variant/);
  await page.locator('.kp-diff-row .kp-link').first().click();
  assert.equal(await read('hero-variant'), 'split');
  assert.equal(await page.locator('.kp-count').textContent(), 'No changes');
  assert.deepEqual(errors, []);
});

test('presets tab applies configured presets, supports console command, and saves local snapshots', async () => {
  const presets = encodeURIComponent(JSON.stringify({
    bold: { about: 'heavy overlay', values: { 'hero.variant': 'full', 'hero.overlay': 0.9 } },
  }));
  await fresh(`layout=hud&theme=plank&defaultOpen=1&presets=${presets}`);
  await tab('presets').click();
  await page.locator('.kp-preset-btn', { hasText: 'bold' }).click();
  assert.equal(await read('hero-variant'), 'full');
  assert.equal(await read('hero-overlay'), '0.9');

  // Save a local snapshot and verify it appears with a delete button.
  await page.locator('.kp-input').fill('mine');
  await page.locator('.kp-snapshot button[type="submit"]').click();
  assert.equal(await page.locator('.kp-preset-btn', { hasText: 'mine' }).count(), 1);
  await page.locator('button[aria-label="Delete preset mine"]').click();
  assert.equal(await page.locator('.kp-preset-btn', { hasText: 'mine' }).count(), 0);

  // Console /preset command also works.
  await tab('console').click();
  await type(page, 'reset');
  await type(page, 'preset bold');
  assert.equal(await read('hero-variant'), 'full');
  assert.deepEqual(errors, []);
});

test('settings tab switches layout and theme live at runtime', async () => {
  const tabs = encodeURIComponent(JSON.stringify({ settings: true }));
  await fresh(`layout=hud&theme=plank&defaultOpen=1&tabs=${tabs}`);
  await tab('settings').click();

  await page.locator('[aria-label="Panel layout"] .kp-chip', { hasText: 'right' }).click();
  assert.equal(await page.evaluate(() => document.querySelector('[data-knobs]').dataset.knobsEdge), 'right');

  await page.locator('[aria-label="Panel theme"] .kp-chip', { hasText: 'terminal' }).click();
  assert.equal(await page.evaluate(() => document.querySelector('[data-knobs]').dataset.knobsTheme), 'terminal');

  await tab('hero').click();
  // Switching back to terminal renders the terminal toggle button.
  assert.equal(await page.locator('button.term-toggle[aria-label="hero.badge"]').count(), 1);
  assert.deepEqual(errors, []);
});

test('notes tab persists decision notes and debug tab cleans up page overlays on unmount', async () => {
  const tabs = encodeURIComponent(JSON.stringify({ notes: true, debug: true }));
  await fresh(`layout=hud&theme=plank&defaultOpen=1&tabs=${tabs}`);

  await tab('notes').click();
  await page.locator('.kp-textarea').fill('Chose stacked hero for mobile legibility.');
  await page.reload();
  await page.locator('.term.open .term-drawer').waitFor();
  await tab('notes').click();
  assert.equal(await page.locator('.kp-textarea').inputValue(), 'Chose stacked hero for mobile legibility.');

  await tab('debug').click();
  await page.locator('[aria-label="Element outlines"] .kp-chip', { hasText: 'On' }).click();
  await page.locator('[aria-label="8 / 64 px grid"] .kp-chip', { hasText: 'On' }).click();
  assert.equal(await page.locator('style[data-knobs-debug]').count(), 1);
  assert.equal(await page.locator('[data-knobs-debug-grid]').count(), 1);

  await page.evaluate(() => window.__unmount());
  assert.equal(await page.locator('style[data-knobs-debug]').count(), 0);
  assert.equal(await page.locator('[data-knobs-debug-grid]').count(), 0);
  assert.deepEqual(errors, []);
});

test('a snapshot restores defaults omitted by a later patch and a shared link wins over earlier local edits', async () => {
  const tabs = encodeURIComponent(JSON.stringify({ presets: true, changes: true }));
  await fresh(`tabs=${tabs}&defaultOpen=1&urlSync=1`);
  await type(page, 'hero.title Shared');
  await tab('presets').click();
  await page.locator('.kp-input').fill('First draft');
  await page.getByText('Save snapshot').click();
  await tab('fixture').click();
  await type(page, 'hero.badge off');
  await type(page, 'preset First draft');
  assert.equal(await read('hero-badge'), '1');
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: async value => { window.link = value; } },
  }));
  await tab('changes').click();
  await page.getByText('Copy Link').click();
  const url = await page.evaluate(() => window.link);
  await page.evaluate(() => localStorage.setItem('fixture:values', '{"hero.badge":0,"hero.title":"Old"}'));
  await page.goto(url);
  await page.reload();
  assert.equal(await read('hero-badge'), '1');
  assert.equal(await read('hero-title'), 'Shared');
  await fresh(`tabs=${tabs}&defaultOpen=1&initialTab=changes`);
  assert.equal(await page.getByText('Copy Link').isVisible(), false);
});

test('hold comparison works for a group or the page, blur restores the edit and links stay unchanged', async () => {
  await fresh('defaultOpen=1&urlSync=1');
  await type(page, 'hero.title New');
  await type(page, 'scene.speed 3');
  await tab('scene').click();
  const url = page.url();
  await page.keyboard.down('Shift');
  await page.keyboard.down('Backslash');
  assert.equal(await read('hero-title'), 'New');
  assert.equal(await page.locator('[aria-label="scene.speed"]').getAttribute('aria-valuenow'), '1');
  await page.keyboard.up('Backslash');
  await page.keyboard.up('Shift');
  assert.equal(await page.locator('[aria-label="scene.speed"]').getAttribute('aria-valuenow'), '3');
  await page.keyboard.down('Backslash');
  assert.equal(await read('hero-title'), 'The original headline');
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  assert.equal(await read('hero-title'), 'New');
  await page.keyboard.up('Backslash');
  await page.locator('.term-compare').hover();
  await page.mouse.down();
  assert.equal(await read('hero-title'), 'The original headline');
  await page.mouse.up();
  assert.equal(await read('hero-title'), 'New');
  assert.equal(page.url(), url);
  assert.deepEqual(errors, []);
});

test('save validates the acknowledgement and compares resets against the last save', async () => {
  await fresh('defaultOpen=1');
  await type(page, 'hero.title New');
  await page.route('**/__knobs/save', route => route.fulfill({ contentType: 'text/html', body: '<html></html>' }));
  await type(page, 'save');
  await page.getByText(/Save unconfirmed/).waitFor();
  assert.equal(await page.locator('.term-save-state').textContent(), 'Unsaved');
  await page.route('**/__knobs/save', route => route.fulfill({ json: { saved: 1 } }));
  await type(page, 'save');
  await page.locator('.term[data-save-state="saved"]').waitFor({ state: 'attached' });
  await type(page, 'reset');
  assert.equal(await page.locator('.term-save-state').textContent(), 'Unsaved');
});

test('scoped rationale survives download and load, rejected clipboard writes do not claim success', async () => {
  const tabs = encodeURIComponent(JSON.stringify({ notes: true }));
  await fresh(`tabs=${tabs}&defaultOpen=1`);
  await type(page, 'hero.title Chosen');
  await tab('notes').click();
  const area = page.locator('.kp-textarea');
  await area.fill('General');
  await page.locator('.kp-note-scope').selectOption('hero.title');
  await area.fill('Shorter on mobile');
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: () => Promise.reject(new Error('blocked')) },
  }));
  await page.getByText('Copy markdown').click();
  await page.getByText('Copy failed').waitFor();
  await tab('fixture').click();
  const [download] = await Promise.all([page.waitForEvent('download'), type(page, 'download')]);
  const { readFile } = await import('node:fs/promises');
  const file = await download.path();
  const data = JSON.parse(await readFile(file, 'utf8'));
  assert.equal(data.decisions.notes['*'], 'General');
  assert.equal(data.decisions.changes[0].rationale, 'Shorter on mobile');
  assert.equal(data.decisions.changes[0].chosen, 'Chosen');
  await tab('notes').click();
  await area.fill('Temporary');
  await page.locator('.term-file').setInputFiles(file);
  await page.waitForFunction(() => document.querySelector('[data-knobs]').shadowRoot.querySelector('textarea').value === 'Shorter on mobile');
  assert.deepEqual(errors, []);
});

test('a preset with a stale path refuses the entire patch', async () => {
  const presets = encodeURIComponent(JSON.stringify({
    Retired: { values: { 'hero.title': 'Partial', 'hero.removed': 5 } },
  }));
  await fresh('defaultOpen=1&initialTab=presets&presets=' + presets);
  await page.getByText('Retired').click();
  await page.getByText('Invalid preset', { exact: true }).first().waitFor();
  assert.equal(await read('hero-title'), 'The original headline');
  assert.deepEqual(errors, []);
});

test('comparing a local edit leaves an unshared page URL alone', async () => {
  await fresh('urlSync=1&defaultOpen=1');
  const url = page.url();
  await type(page, 'hero.title Local');
  await page.goto(url);
  await tab('hero').click();
  await page.keyboard.down('Backslash');
  assert.equal(await read('hero-title'), 'The original headline');
  await page.keyboard.up('Backslash');
  assert.equal(await read('hero-title'), 'Local');
  assert.equal(page.url(), url);
});
