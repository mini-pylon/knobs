import test from 'node:test';
import assert from 'node:assert/strict';
import { hint, nearest } from '../../src/near.js';
import { defineControls } from '../../src/store.js';
import { mountKnobs } from '../../src/drawer.js';

test('nearest finds close typos within ceil(len/3) or 2 edits', () => {
  const types = ['number', 'toggle', 'select', 'text', 'color'];
  assert.equal(nearest('numbr', types), 'number');
  assert.equal(nearest('colr', types), 'color');
  assert.equal(nearest('selct', types), 'select');
  assert.equal(nearest('togle', types), 'toggle');
  assert.equal(nearest('txt', types), 'text');
  assert.equal(nearest('plnk', ['terminal', 'plank', 'plank-light', 'auto']), 'plank');
});

test('nearest prefers prefix matches on equal edit distance', () => {
  // "pl" is distance 3 from "plank" (not <=2), use "plan" (dist 1 to "plank", dist 1 to "flan")
  assert.equal(nearest('plan', ['flan', 'plank']), 'plank');
  assert.equal(nearest('drawer-t', ['drawer-left', 'drawer-top']), 'drawer-top');
});

test('nearest returns null for distant or empty words', () => {
  assert.equal(nearest('', ['a', 'b']), null);
  assert.equal(nearest(null, ['a', 'b']), null);
  assert.equal(nearest('completely-unrelated', ['number', 'toggle', 'select', 'text', 'color']), null);
});

test('hint suggests nearest match or lists small option sets', () => {
  const types = ['number', 'toggle', 'select', 'text', 'color'];
  assert.equal(hint('numbr', types), ' — did you mean `number`?');
  assert.equal(hint('boolean', types), ' (expected one of: number, toggle, select, text, color)');
  assert.equal(hint('boolean', types, { maxList: 0 }), '');
  assert.equal(hint('x', ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'], { maxList: 4 }), '');
});

test('defineControls includes actionable hints on bad types, defaults, and paths', () => {
  assert.throws(
    () => defineControls([{ name: 'hero', controls: [{ key: 'x', type: 'numbr', value: 1 }] }]),
    /unknown type numbr — did you mean `number`\?/,
  );
  assert.throws(
    () => defineControls([{ name: 'hero', controls: [{ key: 'x', type: 'boolean', value: 1 }] }]),
    /unknown type boolean \(expected one of: number, toggle, select, text, color\)/,
  );
  assert.throws(
    () => defineControls([{ name: 'hero', controls: [{ key: 'v', type: 'select', value: 'spilt', options: ['split', 'full', 'stacked'] }] }]),
    /invalid default — did you mean `split`\?/,
  );
  const store = defineControls([{ name: 'hero', controls: [{ key: 'overlay', type: 'number', value: 0.4, min: 0, max: 1, step: 0.01 }] }]);
  assert.throws(
    () => store.control('hero.overly'),
    /unknown control: hero\.overly — did you mean `hero\.overlay`\?/,
  );
});

test('mountKnobs includes actionable hints on invalid layout, theme, anchor, persist, and trigger', t => {
  globalThis.window = {};
  t.after(() => { delete globalThis.window; });
  const store = defineControls([{ name: 'hero', controls: [{ key: 'x', type: 'toggle', value: 1 }] }]);
  assert.throws(() => mountKnobs(store, { name: 'a', layout: 'drawer-tp' }), /did you mean `drawer-top`\?/);
  assert.throws(() => mountKnobs(store, { name: 'a', layout: 'floating' }), /expected one of:/);
  assert.throws(() => mountKnobs(store, { name: 'a', theme: 'plnk' }), /did you mean `plank`\?/);
  assert.throws(() => mountKnobs(store, { name: 'a', anchor: 'top-rght' }), /did you mean `top-right`\?/);
  assert.throws(() => mountKnobs(store, { name: 'a', persist: 'sesh' }), /expected one of:/);
  assert.throws(() => mountKnobs(store, { name: 'a', trigger: 'pillz' }), /did you mean `pill`\?/);
});
