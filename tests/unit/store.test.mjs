import test from 'node:test';
import assert from 'node:assert/strict';
import { defineControls, normalize } from '../../src/store.js';

const schema = () => [
  { name: 'hero', about: 'Homepage hero', controls: [
    { key: 'variant', type: 'select', value: 'split', options: ['split', 'full', 'stacked'] },
    { key: 'title', type: 'text', value: 'The original headline' },
    { key: 'overlay', type: 'number', value: 0.4, min: 0, max: 1, step: 0.01 },
    { key: 'badge', type: 'toggle', value: 1 },
    { key: 'accent', type: 'color', value: '#e8c547' },
  ] },
  { name: 'product', hidden: true, controls: [
    { key: 'price', type: 'number', value: 10, min: 0, max: 100, step: 1 },
  ] },
];

function memoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    map,
    getItem: key => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => { map.set(key, String(value)); },
  };
}

function inBrowser(t) {
  globalThis.window = {};
  t.after(() => { delete globalThis.window; });
}

test('defineControls touches no browser API', () => {
  const trap = new Proxy({}, { get() { throw new Error('touched a browser API'); } });
  for (const name of ['document', 'localStorage', 'sessionStorage']) globalThis[name] = trap;
  try {
    const knobs = defineControls(schema(), {});
    assert.equal(knobs.control('hero.title'), 'The original headline');
  } finally {
    for (const name of ['document', 'localStorage', 'sessionStorage']) delete globalThis[name];
  }
});

test('reads work when destructured from the store', () => {
  const { control, onControl } = defineControls(schema());
  assert.equal(control('hero.variant'), 'split');
  assert.equal(typeof onControl('hero.variant', () => {}), 'function');
});

test('a read of an unknown path throws', () => {
  const knobs = defineControls(schema());
  assert.throws(() => knobs.control('hero.nope'), /unknown control: hero\.nope/);
  assert.throws(() => knobs.onControl('nope.nope', () => {}), /unknown control: nope\.nope/);
  assert.throws(() => knobs.fileValue('hero.nope'), /unknown control: hero\.nope/);
});

test('every control gets its path, group and default, and the schema is frozen', () => {
  const knobs = defineControls(schema());
  const c = knobs.byPath.get('product.price');
  assert.equal(c.path, 'product.price');
  assert.equal(c.group, 'product');
  assert.equal(c.default, 10);
  assert.ok(Object.isFrozen(c));
  assert.ok(Object.isFrozen(knobs.groups));
  assert.equal(knobs.groups[1].hidden, true);
  assert.equal(knobs.groups[0].hidden, false);
  assert.equal(knobs.groups[0].about, 'Homepage hero');
  assert.equal(knobs.groups[1].about, '');
});

for (const [name, bad, pattern] of [
  ['a duplicate control', [{ name: 'a', controls: [{ key: 'x', type: 'text', value: '' }, { key: 'x', type: 'text', value: '' }] }], /duplicate control a\.x/],
  ['an unknown type', [{ name: 'a', controls: [{ key: 'x', type: 'range', value: 1 }] }], /a\.x has unknown type range/],
  ['a number without a range', [{ name: 'a', controls: [{ key: 'x', type: 'number', value: 1 }] }], /a\.x needs min, max and step/],
  ['a number whose min is above its max', [{ name: 'a', controls: [{ key: 'x', type: 'number', value: 1, min: 5, max: 0, step: 1 }] }], /a\.x needs min at most max/],
  ['a number with a step of zero', [{ name: 'a', controls: [{ key: 'x', type: 'number', value: 1, min: 0, max: 5, step: 0 }] }], /a\.x needs a positive step/],
  ['a number with a negative step', [{ name: 'a', controls: [{ key: 'x', type: 'number', value: 1, min: 0, max: 5, step: -1 }] }], /a\.x needs a positive step/],
  ['a select without options', [{ name: 'a', controls: [{ key: 'x', type: 'select', value: 'y' }] }], /a\.x needs options/],
  ['a default that does not validate', [{ name: 'a', controls: [{ key: 'x', type: 'select', value: 'y', options: ['z'] }] }], /a\.x has an invalid default/],
  ['a group name with a space', [{ name: 'a b', controls: [] }], /bad group name: a b/],
  ['a key with a dot', [{ name: 'a', controls: [{ key: 'x.y', type: 'text', value: '' }] }], /bad control key in a: x\.y/],
]) test(`defineControls refuses ${name}`, () => assert.throws(() => defineControls(bad), pattern));

const number = { type: 'number', min: 0, max: 1, step: 0.01 };
for (const [name, control, input, expected] of [
  ['a number in range', number, 0.5, { ok: true, value: 0.5 }],
  ['a number above its range clamps', number, 3, { ok: true, value: 1 }],
  ['a number below its range clamps', number, -3, { ok: true, value: 0 }],
  ['a number rounds to its step\'s decimals', number, 0.123, { ok: true, value: 0.12 }],
  ['a step sets decimals, not a grid', { type: 'number', min: 0.25, max: 5, step: 0.5 }, 1.23, { ok: true, value: 1.2 }],
  ['a step written with an exponent keeps its decimals', { type: 'number', min: 0, max: 1, step: 1e-7 }, 0.1234567, { ok: true, value: 0.1234567 }],
  ['a step with digits and an exponent keeps its decimals', { type: 'number', min: 0, max: 1, step: 2.5e-7 }, 0.123456789, { ok: true, value: 0.12345679 }],
  ['a step finer than toFixed can round keeps the value', { type: 'number', min: 0, max: 1, step: 1e-101 }, 3e-101, { ok: true, value: 3e-101 }],
  ['a step finer than toFixed can round still rounds to its decimals', { type: 'number', min: 0, max: 1, step: 1e-101 }, 1.234e-101, { ok: true, value: 1e-101 }],
  ['a value under half the finest decimal rounds to zero', { type: 'number', min: 0, max: 1, step: 1e-101 }, 4e-102, { ok: true, value: 0 }],
  ['a value over half the finest decimal rounds up to it', { type: 'number', min: 0, max: 1, step: 1e-101 }, 6e-102, { ok: true, value: 1e-101 }],
  ['a fine step keeps a value with fewer digits than its decimals', { type: 'number', min: 0, max: 1, step: 1e-101 }, 0.123456789, { ok: true, value: 0.123456789 }],
  ['a fine step clamps above max', { type: 'number', min: 0, max: 1, step: 1e-101 }, 3, { ok: true, value: 1 }],
  ['a fine step clamps below min', { type: 'number', min: 0, max: 1, step: 1e-101 }, -3, { ok: true, value: 0 }],
  ['a step of exactly 100 decimals rounds through toFixed', { type: 'number', min: 0, max: 1, step: 1e-100 }, 1.234e-100, { ok: true, value: 1e-100 }],
  ['a negative value that rounds to zero gives zero, not minus zero', { type: 'number', min: -1, max: 1, step: 0.1 }, -0.001, { ok: true, value: 0 }],
  ['minus zero gives zero', { type: 'number', min: -1, max: 1, step: 0.1 }, -0, { ok: true, value: 0 }],
  ['minus zero gives zero with a step finer than toFixed can round', { type: 'number', min: -1, max: 1, step: 1e-101 }, -0, { ok: true, value: 0 }],
  ['rounding up never passes max',{ type: 'number', min: 0.25, max: 0.75, step: 1 }, 0.75, { ok: true, value: 0.75 }],
  ['rounding down never passes min', { type: 'number', min: 0.25, max: 0.75, step: 1 }, 0.3, { ok: true, value: 0.25 }],
  ['NaN', number, NaN, { ok: false }],
  ['Infinity', number, Infinity, { ok: false }],
  ['a numeric string', number, '0.5', { ok: false }],
  ['toggle 1', { type: 'toggle' }, 1, { ok: true, value: 1 }],
  ['toggle true', { type: 'toggle' }, true, { ok: true, value: 1 }],
  ['toggle false', { type: 'toggle' }, false, { ok: true, value: 0 }],
  ['toggle 2', { type: 'toggle' }, 2, { ok: false }],
  ['an option', { type: 'select', options: ['a', 'b'] }, 'b', { ok: true, value: 'b' }],
  ['a value not in the options', { type: 'select', options: ['a', 'b'] }, 'c', { ok: false }],
  ['text', { type: 'text' }, 'a b = 2', { ok: true, value: 'a b = 2' }],
  ['empty text', { type: 'text' }, '', { ok: true, value: '' }],
  ['a number for text', { type: 'text' }, 2, { ok: false }],
  ['a colour', { type: 'color' }, '#a1b2c3', { ok: true, value: '#a1b2c3' }],
  ['an upper-case colour lowers', { type: 'color' }, '#A1B2C3', { ok: true, value: '#a1b2c3' }],
  ['a short colour', { type: 'color' }, '#abc', { ok: false }],
  ['a named colour', { type: 'color' }, 'red', { ok: false }],
]) test(`normalize: ${name}`, () => assert.deepEqual(normalize(control, input), expected));

test('a file value beats the default, and an invalid one is ignored', () => {
  const knobs = defineControls(schema(), { 'hero.title': 'From the file', 'hero.variant': 'gone', 'hero.overlay': 9, 'no.such': 1 });
  assert.equal(knobs.control('hero.title'), 'From the file');
  assert.equal(knobs.control('hero.variant'), 'split');
  assert.equal(knobs.control('hero.overlay'), 1);
});

test('a saved value beats the file value, which beats the default', t => {
  inBrowser(t);
  const knobs = defineControls(schema(), { 'hero.title': 'File', 'hero.accent': '#111111' });
  knobs.attach(memoryStorage({ k: JSON.stringify({ 'hero.title': 'Saved' }) }), 'k');
  assert.equal(knobs.control('hero.title'), 'Saved');
  assert.equal(knobs.control('hero.accent'), '#111111');
  assert.equal(knobs.control('hero.variant'), 'split');
  assert.equal(knobs.fileValue('hero.title'), 'File');
});

for (const [name, saved] of [
  ['a select value not in its options', { 'hero.variant': 'gone' }],
  ['a number that is not finite', { 'hero.overlay': null }],
  ['a color that is not #rrggbb', { 'hero.accent': 'red' }],
  ['a path not in the schema', { 'hero.gone': 'x' }],
]) test(`a saved value is ignored: ${name}`, t => {
  inBrowser(t);
  const knobs = defineControls(schema());
  let calls = 0;
  knobs.subscribe(() => calls++);
  knobs.attach(memoryStorage({ k: JSON.stringify(saved) }), 'k');
  assert.deepEqual(knobs.changed(), {});
  assert.equal(calls, 0);
});

test('a saved number clamps to its range', t => {
  inBrowser(t);
  const knobs = defineControls(schema());
  knobs.attach(memoryStorage({ k: JSON.stringify({ 'hero.overlay': 7 }) }), 'k');
  assert.equal(knobs.control('hero.overlay'), 1);
});

test('corrupt storage is treated as empty', t => {
  inBrowser(t);
  const knobs = defineControls(schema());
  knobs.attach(memoryStorage({ k: '{not json' }), 'k');
  assert.deepEqual(knobs.changed(), {});
});

test('attach notifies once per value that changed', t => {
  inBrowser(t);
  const knobs = defineControls(schema());
  const seen = [];
  knobs.onControl('hero.title', value => seen.push(['one', value]));
  knobs.subscribe((value, path) => seen.push(['all', path, value]));
  knobs.attach(memoryStorage({ k: JSON.stringify({ 'hero.title': 'New', 'hero.variant': 'split' }) }), 'k');
  assert.deepEqual(seen, [['one', 'New'], ['all', 'hero.title', 'New']]);
});

test('a set notifies with the value and path, and a stopped listener hears nothing', t => {
  inBrowser(t);
  const knobs = defineControls(schema());
  const seen = [];
  const stop = knobs.onControl('hero.badge', (value, path) => seen.push([path, value]));
  assert.equal(knobs.set('hero.badge', 0), true);
  stop();
  knobs.set('hero.badge', 1);
  assert.deepEqual(seen, [['hero.badge', 0]]);
});

test('a set to the same value does not notify', t => {
  inBrowser(t);
  const knobs = defineControls(schema());
  let calls = 0;
  knobs.onControl('hero.overlay', () => calls++);
  knobs.set('hero.overlay', 0.4);
  assert.equal(calls, 0);
});

test('a listener that stops itself does not break the others', t => {
  inBrowser(t);
  const knobs = defineControls(schema());
  const seen = [];
  const stop = knobs.onControl('hero.badge', () => { seen.push('first'); stop(); });
  knobs.onControl('hero.badge', () => seen.push('second'));
  knobs.set('hero.badge', 0);
  assert.deepEqual(seen, ['first', 'second']);
});

test('an invalid set returns false and changes nothing', t => {
  inBrowser(t);
  const knobs = defineControls(schema());
  assert.equal(knobs.set('hero.variant', 'gone'), false);
  assert.equal(knobs.control('hero.variant'), 'split');
});

test('a set of an unknown path throws', t => {
  inBrowser(t);
  assert.throws(() => defineControls(schema()).set('hero.nope', 1), /unknown control: hero\.nope/);
});

test('setting, resetting or attaching with no window throws', () => {
  const knobs = defineControls(schema());
  assert.throws(() => knobs.set('hero.badge', 0), /only change in a browser/);
  assert.throws(() => knobs.reset(), /only change in a browser/);
  assert.throws(() => knobs.attach(memoryStorage(), 'k'), /only change in a browser/);
  assert.equal(knobs.control('hero.badge'), 1);
});

test('reset restores the default in the controls file, even over a file value', t => {
  inBrowser(t);
  const storage = memoryStorage();
  const knobs = defineControls(schema(), { 'hero.title': 'File' });
  knobs.attach(storage, 'k');
  knobs.reset(['hero.title']);
  assert.equal(knobs.control('hero.title'), 'The original headline');
  const again = defineControls(schema(), { 'hero.title': 'File' });
  again.attach(storage, 'k');
  assert.equal(again.control('hero.title'), 'The original headline');
});

test('reset with no argument restores everything', t => {
  inBrowser(t);
  const knobs = defineControls(schema());
  knobs.set('hero.overlay', 0.9);
  knobs.set('product.price', 50);
  knobs.reset();
  assert.deepEqual(knobs.changed(), {});
});

test('changed lists only values that differ from the defaults', t => {
  inBrowser(t);
  const knobs = defineControls(schema(), { 'hero.title': 'File' });
  knobs.set('hero.overlay', 0.9);
  knobs.set('hero.badge', 1);
  assert.deepEqual(knobs.changed(), { 'hero.title': 'File', 'hero.overlay': 0.9 });
});

test('storage holds only what differs from the file, so a later file edit shows', t => {
  inBrowser(t);
  const storage = memoryStorage();
  const knobs = defineControls(schema(), { 'hero.title': 'File' });
  knobs.attach(storage, 'k');
  knobs.set('hero.overlay', 0.9);
  knobs.set('hero.title', 'File');
  assert.deepEqual(JSON.parse(storage.map.get('k')), { 'hero.overlay': 0.9 });
  const edited = defineControls(schema(), { 'hero.title': 'Edited file' });
  edited.attach(storage, 'k');
  assert.equal(edited.control('hero.title'), 'Edited file');
});

test('a saved value equal to the file value is pruned on attach', t => {
  inBrowser(t);
  const storage = memoryStorage({ k: JSON.stringify({ 'hero.title': 'File' }) });
  defineControls(schema(), { 'hero.title': 'File' }).attach(storage, 'k');
  assert.deepEqual(JSON.parse(storage.map.get('k')), {});
});

// A full quota throws from setItem. The first write is the one attach makes.
function fullAfter(writes) {
  let count = 0;
  const map = new Map();
  return {
    map,
    getItem: key => (map.has(key) ? map.get(key) : null),
    setItem(key, value) {
      count += 1;
      if (count > writes) throw new Error('full');
      map.set(key, String(value));
    },
    removeItem() { throw new Error('full'); },
  };
}

test('a set still changes the live value when storage is full', t => {
  inBrowser(t);
  const storage = fullAfter(1);
  const knobs = defineControls(schema());
  const seen = [];
  knobs.subscribe((value, path) => seen.push([path, value]));
  knobs.attach(storage, 'k');
  assert.equal(knobs.set('hero.title', 'Live'), true);
  assert.equal(knobs.control('hero.title'), 'Live');
  assert.deepEqual(seen, [['hero.title', 'Live']]);
  assert.deepEqual(JSON.parse(storage.map.get('k')), {});
});

test('a reset still changes the live value when storage is full', t => {
  inBrowser(t);
  const storage = fullAfter(2);
  const knobs = defineControls(schema());
  const seen = [];
  knobs.subscribe((value, path) => seen.push([path, value]));
  knobs.attach(storage, 'k');
  knobs.set('hero.title', 'Live');
  knobs.reset(['hero.title']);
  assert.equal(knobs.control('hero.title'), 'The original headline');
  assert.deepEqual(seen, [['hero.title', 'Live'], ['hero.title', 'The original headline']]);
});

test('attach ignores storage that throws on every read and write', t => {
  inBrowser(t);
  const storage = {
    getItem() { throw new Error('blocked'); },
    setItem() { throw new Error('blocked'); },
    removeItem() { throw new Error('blocked'); },
  };
  const knobs = defineControls(schema());
  const seen = [];
  knobs.subscribe((value, path) => seen.push([path, value]));
  knobs.attach(storage, 'k');
  assert.equal(knobs.control('hero.title'), 'The original headline');
  assert.deepEqual(seen, []);
  assert.equal(knobs.set('hero.title', 'Live'), true);
  assert.equal(knobs.control('hero.title'), 'Live');
  assert.deepEqual(seen, [['hero.title', 'Live']]);
});

// Storage that can be switched to throw on reads, writes, or both.
function switchable(initial = {}) {
  const map = new Map(Object.entries(initial));
  const fail = { read: false, write: false };
  return {
    map,
    fail,
    getItem(key) {
      if (fail.read) throw new Error('blocked');
      return map.has(key) ? map.get(key) : null;
    },
    setItem(key, value) {
      if (fail.write) throw new Error('blocked');
      map.set(key, String(value));
    },
  };
}

test('a failed read on reattach keeps the values set in memory', t => {
  inBrowser(t);
  const storage = switchable();
  const knobs = defineControls(schema());
  knobs.attach(storage, 'k');
  knobs.set('hero.title', 'Saved');
  storage.fail.read = true;
  storage.fail.write = true;
  knobs.set('hero.overlay', 0.7);
  knobs.detach();
  const seen = [];
  knobs.subscribe((value, path) => seen.push([path, value]));
  knobs.attach(storage, 'k');
  assert.equal(knobs.control('hero.title'), 'Saved');
  assert.equal(knobs.control('hero.overlay'), 0.7);
  assert.deepEqual(seen, []);
});

test('a failed read never writes over what storage holds', t => {
  inBrowser(t);
  const storage = switchable({ k: JSON.stringify({ 'hero.title': 'Stored' }) });
  storage.fail.read = true;
  defineControls(schema()).attach(storage, 'k');
  assert.deepEqual(JSON.parse(storage.map.get('k')), { 'hero.title': 'Stored' });
});

test('a write that failed is not undone by an older stored copy on reattach', t => {
  inBrowser(t);
  const storage = switchable();
  const knobs = defineControls(schema());
  knobs.attach(storage, 'k');
  knobs.set('hero.title', 'Older');
  storage.fail.write = true;
  knobs.set('hero.title', 'Newer');
  knobs.detach();
  storage.fail.write = false;
  knobs.attach(storage, 'k');
  assert.equal(knobs.control('hero.title'), 'Newer');
  assert.deepEqual(JSON.parse(storage.map.get('k')), { 'hero.title': 'Newer' });
});

test('a write that failed under one key is never written under another', t => {
  inBrowser(t);
  const storage = switchable({ b: JSON.stringify({ 'hero.title': 'B value' }) });
  const knobs = defineControls(schema());
  knobs.attach(storage, 'a');
  storage.fail.write = true;
  knobs.set('hero.title', 'A value');
  knobs.detach();
  storage.fail.write = false;
  knobs.attach(storage, 'b');
  assert.equal(knobs.control('hero.title'), 'B value');
  assert.deepEqual(JSON.parse(storage.map.get('b')), { 'hero.title': 'B value' });
});

test('a write that failed in one storage area is never written to another', t => {
  inBrowser(t);
  const first = switchable();
  const second = switchable({ k: JSON.stringify({ 'hero.title': 'Second' }) });
  const knobs = defineControls(schema());
  knobs.attach(first, 'k');
  first.fail.write = true;
  knobs.set('hero.title', 'First');
  knobs.detach();
  knobs.attach(second, 'k');
  assert.equal(knobs.control('hero.title'), 'Second');
  assert.deepEqual(JSON.parse(second.map.get('k')), { 'hero.title': 'Second' });
});

test('values() returns every control value while changed() returns only diffs', t => {
  inBrowser(t);
  const knobs = defineControls(schema());
  assert.deepEqual(knobs.values(), {
    'hero.variant': 'split',
    'hero.title': 'The original headline',
    'hero.overlay': 0.4,
    'hero.badge': 1,
    'hero.accent': '#e8c547',
    'product.price': 10,
  });
  assert.deepEqual(knobs.changed(), {});
  knobs.set('hero.variant', 'full');
  assert.equal(knobs.values()['hero.variant'], 'full');
  assert.deepEqual(knobs.changed(), { 'hero.variant': 'full' });
});

test('rich select options keep options as string values and expose optionItems', () => {
  const knobs = defineControls([
    {
      name: 'ui',
      controls: [
        { type: 'section', label: 'Look' },
        {
          key: 'theme',
          type: 'select',
          value: 'obsidian',
          options: [
            { value: 'obsidian', label: 'Obsidian', swatch: ['#000', '#0f0'] },
            { value: 'cobalt', label: 'Cobalt', swatch: ['#002', '#0af'] },
          ],
        },
        { type: 'readout', label: 'Summary', value: get => String(get('ui.theme')) },
      ],
    },
  ]);
  const ctrl = knobs.byPath.get('ui.theme');
  assert.deepEqual(ctrl.options, ['obsidian', 'cobalt']);
  assert.equal(ctrl.optionItems.length, 2);
  assert.equal(ctrl.optionItems[0].label, 'Obsidian');
  // Non-stateful UI items stay in group.items without polluting group.controls or byPath.
  assert.equal(knobs.groups[0].controls.length, 1);
  assert.equal(knobs.groups[0].items.length, 3);
  assert.equal(knobs.byPath.size, 1);
});

test('linked minWith / maxWith number controls keep min <= max', t => {
  inBrowser(t);
  const knobs = defineControls([
    {
      name: 'fade',
      controls: [
        { key: 'minGap', type: 'number', value: 50, min: 0, max: 300, step: 5, maxWith: 'fade.maxGap' },
        { key: 'maxGap', type: 'number', value: 150, min: 0, max: 300, step: 5, minWith: 'fade.minGap' },
      ],
    },
  ]);
  knobs.set('fade.minGap', 220);
  assert.equal(knobs.control('fade.minGap'), 220);
  assert.equal(knobs.control('fade.maxGap'), 220);

  knobs.set('fade.maxGap', 80);
  assert.equal(knobs.control('fade.maxGap'), 80);
  assert.equal(knobs.control('fade.minGap'), 80);
});

test('batch notifies with a complete design, writes once and rejects partial failure', t => {
  inBrowser(t);
  const store = defineControls(schema());
  let writes = 0;
  store.attach({ getItem: () => null, setItem: () => writes++ }, 's');
  writes = 0;
  const seen = [];
  store.subscribe(() => seen.push(store.changed()));
  const next = { 'hero.title': 'New', 'hero.badge': 0 };
  assert.equal(store.batch(next), true);
  assert.deepEqual(seen, [next, next]);
  assert.equal(store.batch({ 'hero.title': 'Lost', 'hero.accent': 'bad' }), false);
  assert.throws(() => store.batch({ 'hero.title': 'Lost', missing: 12 }), /unknown control/);
  assert.deepEqual(store.changed(), next);
  assert.equal(writes, 1);
});

test('original comparison affects reads only, including scoped changes made during the hold', t => {
  inBrowser(t);
  const store = defineControls(schema(), { 'hero.title': 'Saved' });
  const storage = memoryStorage();
  store.attach(storage, 'test');
  store.set('hero.badge', 0);
  const before = storage.map.get('test');
  store.compareOriginal(['hero.title']);
  assert.equal(store.control('hero.title'), 'The original headline');
  assert.equal(store.control('hero.badge'), 0);
  assert.equal(store.values()['hero.title'], 'Saved');
  assert.equal(storage.map.get('test'), before);
  store.set('hero.title', 'New');
  store.compareOriginal();
  assert.equal(store.control('hero.title'), 'New');
});

test('linked ranges survive reset, rejected batches and stale persisted values', t => {
  inBrowser(t);
  const groups = [{ name: 'r', controls: [
    { type: 'number', key: 'low', value: 5, min: 0, max: 30, step: 1, maxWith: 'r.high' },
    { type: 'number', key: 'high', value: 15, min: 0, max: 30, step: 1 },
  ] }];
  const store = defineControls(groups, { 'r.low': 25 });
  assert.deepEqual(store.changed(), {});
  store.attach(memoryStorage({ s: '{"r.high":1}' }), 's');
  assert.deepEqual(store.changed(), {});
  store.set('r.low', 25);
  store.reset(['r.high']);
  assert.deepEqual(store.values(), { 'r.low': 15, 'r.high': 15 });
  assert.equal(store.batch({ 'r.high': 10, 'r.low': 12 }), false);
  assert.equal(store.batch({ 'r.low': 21, 'r.high': 24 }), true);
  assert.deepEqual(store.values(), { 'r.low': 21, 'r.high': 24 });
});

test('range repairs and edits propagate through a chain in either direction', t => {
  inBrowser(t);
  const groups = [{ name: 'r', controls: [
    { type: 'number', key: 'a', value: 5, min: 0, max: 30, step: 1, maxWith: 'r.b' },
    { type: 'number', key: 'b', value: 10, min: 0, max: 30, step: 1, maxWith: 'r.c' },
    { type: 'number', key: 'c', value: 15, min: 0, max: 30, step: 1 },
  ] }];
  const store = defineControls(groups, { 'r.a': 18, 'r.b': 20 });
  assert.deepEqual(store.changed(), {});
  assert.equal(store.batch(null), false);
  assert.equal(store.set('r.c', 2), true);
  assert.deepEqual(Object.values(store.values()), [2, 2, 2]);
  assert.equal(store.set('r.a', 22), true);
  assert.deepEqual(Object.values(store.values()), [22, 22, 22]);
});
