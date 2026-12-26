import test from 'node:test';
import assert from 'node:assert/strict';
import { defineControls, specimenPreview, swatchPreview, curvePreview, typePreview } from '../../src/index.js';

function makeStore() {
  return defineControls([
    {
      name: 'demo',
      controls: [
        { key: 'angle', type: 'number', value: 0, min: -180, max: 180, step: 15 },
        { key: 'color', type: 'color', value: '#222222' },
        { key: 'dur', type: 'number', value: 320, min: 100, max: 900, step: 20 },
        { key: 'size', type: 'number', value: 14, min: 10, max: 24, step: 1 },
        { key: 'text', type: 'text', value: 'Hello <world> & "friends"' },
      ],
    },
  ]);
}

test('specimenPreview renders multi-context view at zoom 0, zoomed view at zoom 1..3, and escapes lockup label', () => {
  const store = makeStore();
  const calls = [];
  const spec = specimenPreview({
    svg: (s, opts) => {
      calls.push(opts);
      return `<svg data-angle="${s.control('demo.angle')}" data-framed="${opts.framed}"></svg>`;
    },
    lockup: { label: () => 'Brand <A&B>', iconSize: 16 },
    smallSize: 16,
  });

  assert.equal(spec.zoom, true);
  assert.equal(spec.backdrop, 'auto');
  assert.equal(spec.height, 'compact');
  assert.equal(spec.actions, undefined);
  assert.equal(spec.readout, undefined);

  const html0 = spec.render(store, { zoom: 0, backdrop: 'dark' });
  assert.match(html0, /class="kp-pv-specimen"/);
  assert.match(html0, /class="kp-pv-tile"/);
  assert.match(html0, /class="kp-pv-lockup"/);
  assert.match(html0, /Brand &lt;A&amp;B&gt;/);
  assert.match(html0, /class="kp-pv-small"/);
  assert.deepEqual(calls.map(c => [c.framed, c.size]), [[true, 44], [false, 16], [true, 16]]);

  const html1 = spec.render(store, { zoom: 1, backdrop: 'light' });
  assert.match(html1, /class="kp-pv-zoomed" style="width:92px;height:92px"/);
  const html2 = spec.render(store, { zoom: 2, backdrop: 'light' });
  assert.match(html2, /width:156px;height:156px/);
  const html3 = spec.render(store, { zoom: 3, backdrop: 'checker' });
  assert.match(html3, /width:212px;height:212px/);
});

test('specimenPreview supports omitting lockup and smallSize: false', () => {
  const store = makeStore();
  const spec = specimenPreview({
    svg: () => '<svg/>',
    smallSize: false,
  });
  const html = spec.render(store, { zoom: 0, backdrop: 'dark' });
  assert.match(html, /class="kp-pv-tile"/);
  assert.doesNotMatch(html, /kp-pv-lockup/);
  assert.doesNotMatch(html, /kp-pv-small/);
});

test('swatchPreview renders flush swatch with ink mode and escaped badge without utility chrome', t => {
  globalThis.window = {};
  t.after(() => { delete globalThis.window; });
  const store = makeStore();
  const spec = swatchPreview({
    value: s => s.control('demo.color'),
    badge: () => 'Card <1>',
    ink: s => (s.control('demo.color') === '#ffffff' ? 'dark' : 'light'),
  });

  assert.equal(spec.flush, true);
  assert.equal(spec.zoom, false);
  assert.equal(spec.actions, undefined);
  assert.equal(spec.readout, undefined);

  const htmlDark = spec.render(store, { zoom: 0, backdrop: 'dark' });
  assert.match(htmlDark, /data-ink="light"/);
  assert.match(htmlDark, /style="background:#222222"/);
  assert.match(htmlDark, /Card &lt;1&gt;/);

  store.set('demo.color', '#ffffff');
  const htmlLight = spec.render(store, { zoom: 0, backdrop: 'dark' });
  assert.match(htmlLight, /data-ink="dark"/);
});

test('curvePreview provides chromeless SVG render snapshot and interactive mount lifecycle', () => {
  const store = makeStore();
  const spec = curvePreview({
    bezier: () => [0.16, 1, 0.3, 1],
    duration: s => Number(s.control('demo.dur')),
    onChange: () => {},
  });

  assert.equal(spec.height, 'medium');
  assert.equal(spec.backdrop, 'auto');
  assert.equal(typeof spec.mount, 'function');
  assert.equal(spec.actions, undefined);
  assert.equal(spec.readout, undefined);

  const html = spec.render(store, { zoom: 0, backdrop: 'dark' });
  assert.match(html, /kp-pv-curve-svg/);
  assert.match(html, /data-handle="p1"/);
  assert.match(html, /data-handle="p2"/);
});

test('typePreview renders escaped heading/body and expands line clamp with zoom', () => {
  const store = makeStore();
  const spec = typePreview({
    heading: () => 'Specimen <H1>',
    text: s => String(s.control('demo.text')),
    size: s => Number(s.control('demo.size')),
    leading: 1.5,
    tracking: 0.02,
    weight: 500,
  });

  assert.equal(spec.zoom, true);
  assert.equal(spec.backdrop, 'auto');
  assert.equal(spec.actions, undefined);
  assert.equal(spec.readout, undefined);

  const html0 = spec.render(store, { zoom: 0, backdrop: 'dark' });
  assert.match(html0, /Specimen &lt;H1&gt;/);
  assert.match(html0, /Hello &lt;world&gt; &amp; &quot;friends&quot;/);
  assert.match(html0, /font-size:14px/);
  assert.match(html0, /-webkit-line-clamp:2/);

  const html3 = spec.render(store, { zoom: 3, backdrop: 'dark' });
  assert.doesNotMatch(html3, /is-clamped/);
  assert.doesNotMatch(html3, /-webkit-line-clamp/);
});
