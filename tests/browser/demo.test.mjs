import test from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { createServer } from 'vite';
import { collectErrors, launch, newPage, repo } from './lib/harness.mjs';

test('demo recipes render, tune the host, switch presets and export decisions', async t => {
  const server = await createServer({ root: join(repo, 'site'), server: { host: '127.0.0.1', port: 0 } });
  t.after(() => server.close());
  await server.listen();
  const browser = await launch();
  t.after(() => browser.close());
  const page = await newPage(browser, { viewport: { width: 1360, height: 840 } });
  const errors = collectErrors(page);
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: async text => { window.copied = text; } },
  }));
  await page.goto(server.resolvedUrls.local[0]);
  await page.locator('#art svg').waitFor();
  const shot = async label => {
    if (process.env.KNOBS_DEMO_SHOTS) await page.screenshot({ path: join(process.env.KNOBS_DEMO_SHOTS, label + '.png'), fullPage: true });
  };
  await shot('desktop');
  await page.click('#open');
  await page.locator('.term-preview .kp-pv-tile svg').waitFor();
  await page.waitForTimeout(200);
  await shot('open');
  const tab = name => page.locator('.term-tab[data-tab="' + name + '"]').click();
  await tab('palette');
  await page.locator('.term-preview .kp-pv-swatch').waitFor();
  await tab('motion');
  await page.locator('.term-preview .kp-pv-knob').first().press('ArrowRight');
  await tab('type');
  await page.locator('input[aria-label="type.headline"]').fill('Another headline');
  await page.locator('h1').getByText('Another headline').waitFor();
  await page.locator('.kp-pv-type-body').getByText('Another headline').waitFor();
  await page.locator('.term-hud-close').click();
  await page.click('#notes');
  await page.getByText('Copy markdown').click();
  assert.match(await page.evaluate(() => window.copied), /Another headline.*site\/main.js/);
  await page.locator('.term-hud-close').click();
  await page.click('[data-look="After dark"]');
  await page.locator('#art ellipse:nth-child(160)').waitFor();
  await page.click('[data-look="Studio"]');
  await page.waitForTimeout(950);
  await page.setViewportSize({ width: 390, height: 844 });
  await shot('phone');
  assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
  assert.deepEqual(errors, []);
});
