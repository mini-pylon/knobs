import assert from 'node:assert/strict';
import { relative, resolve } from 'node:path';
import { formatNumber } from '../../src/store.js';
import { arbAnyValue, arbControl, arbFuzzString, arbIdent, makeRng } from './arb.mjs';

export function checkNormalizeInvariants(normFn, cases, seed) {
  const rng = makeRng(seed);
  for (let i = 0; i < cases; i++) {
    const control = arbControl(rng, 'k');
    const input = arbAnyValue(rng, control);
    const r1 = normFn(control, input);
    assert.equal(typeof r1.ok, 'boolean', `seed=${seed} i=${i} ok must be boolean`);
    if (!r1.ok) continue;

    // Idempotence: normalizing a normalized value returns the exact same value (Object.is).
    const r2 = normFn(control, r1.value);
    assert.equal(r2.ok, true, `seed=${seed} i=${i} second pass must succeed for ${JSON.stringify(r1.value)}`);
    assert.ok(
      Object.is(r2.value, r1.value),
      `seed=${seed} i=${i} normalize not idempotent: ${String(r1.value)} -> ${String(r2.value)} (control=${JSON.stringify(control)})`,
    );

    if (control.type === 'number') {
      assert.equal(typeof r1.value, 'number', `seed=${seed} i=${i}`);
      assert.ok(Number.isFinite(r1.value), `seed=${seed} i=${i} non-finite output`);
      assert.ok(!Object.is(r1.value, -0), `seed=${seed} i=${i} produced -0`);
      assert.ok(r1.value >= control.min && r1.value <= control.max, `seed=${seed} i=${i} out of bounds: ${r1.value} not in [${control.min}, ${control.max}]`);
      const formatted = formatNumber(control.step, r1.value);
      assert.equal(typeof formatted, 'string');
      assert.ok(Number(formatted) === r1.value, `seed=${seed} i=${i} formatNumber mismatch: ${formatted} vs ${r1.value}`);
    } else if (control.type === 'toggle') {
      assert.ok(r1.value === 0 || r1.value === 1, `seed=${seed} i=${i} toggle must normalize to 0|1`);
    } else if (control.type === 'select') {
      assert.ok(control.options.includes(r1.value), `seed=${seed} i=${i} select value not in options`);
    } else if (control.type === 'text') {
      assert.equal(typeof r1.value, 'string', `seed=${seed} i=${i}`);
    } else if (control.type === 'color') {
      assert.match(r1.value, /^#[0-9a-f]{6}$/, `seed=${seed} i=${i} color must be lowercase #rrggbb`);
    }
  }
}

export function checkNearestInvariants(nearFn, cases, seed) {
  const rng = makeRng(seed);
  for (let i = 0; i < cases; i++) {
    const count = rng.int(1, 10);
    const pool = [];
    for (let j = 0; j < count; j++) pool.push(arbIdent(rng, 2, 10));
    const target = rng.pick(pool);
    const exact = nearFn(target.toUpperCase(), pool);
    assert.ok(exact !== null && exact.toLowerCase() === target.toLowerCase(), `seed=${seed} i=${i} exact match failed for ${target}`);

    const query = arbFuzzString(rng, 14);
    const found = nearFn(query, pool);
    assert.ok(found === null || pool.includes(found), `seed=${seed} i=${i} returned non-candidate ${found}`);
  }
  assert.equal(nearFn('plan', ['flan', 'plank']), 'plank');
  assert.equal(nearFn('x', ['a', 'b', 'c']), null);
}

export function checkResolveValuesFileInvariants(resolveFn, cases, seed) {
  const rng = makeRng(seed);
  const root = resolve('/tmp/knobs-root-project');
  const hostile = [
    '', '   ', '.', './', '..', '../outside.json', '../../etc/passwd',
    '/etc/passwd', 'a/../../outside.json', 'a/b/../../../x.json',
    '../knobs-root-project-evil/x.json',
  ];
  for (const bad of hostile) {
    assert.throws(() => resolveFn(root, bad), `expected rejection for ${JSON.stringify(bad)}`);
  }
  for (let i = 0; i < cases; i++) {
    const segments = rng.int(1, 4);
    const parts = [];
    for (let s = 0; s < segments; s++) {
      parts.push(rng.bool(0.35) ? '..' : arbIdent(rng, 1, 6));
    }
    const candidate = (rng.bool(0.1) ? '/' : '') + parts.join('/') + '.json';
    try {
      const out = resolveFn(root, candidate);
      const rel = relative(root, out);
      assert.ok(rel !== '' && !rel.startsWith('..') && !resolve(out).startsWith(root + '-'), `escaped root: ${candidate} -> ${out}`);
    } catch {
      // Throwing on traversal is expected.
    }
  }
}
