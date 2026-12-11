// Mutation / planted-bug verification (inspired by sandbook's crates/tool):
// proves that our invariant suite actually catches subtle bugs rather than
// vacuously passing. Every planted mutant MUST fail its invariant checker.
import test from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { normalize } from '../../src/store.js';
import { nearest } from '../../src/near.js';
import {
  checkNearestInvariants,
  checkNormalizeInvariants,
  checkResolveValuesFileInvariants,
} from './checkers.mjs';

test('planted bug: skipping -0 -> 0 canonicalization is caught', () => {
  const buggyNormalize = (control, value) => {
    if (control.type === 'number' && Object.is(value, -0)) return { ok: true, value: -0 };
    return normalize(control, value);
  };
  assert.throws(() => checkNormalizeInvariants(buggyNormalize, 2000, 12345), /produced -0|not idempotent/);
});

test('planted bug: omitting post-rounding clamp is caught', () => {
  const buggyNormalize = (control, value) => {
    if (control.type === 'number' && typeof value === 'number' && Number.isFinite(value)) {
      const clamped = Math.min(control.max, Math.max(control.min, value));
      // Rounds to 0 decimals when step === 1 without clamping back into [0.25, 0.75]
      if (control.step === 1) return { ok: true, value: Math.round(clamped) + 0 };
    }
    return normalize(control, value);
  };
  assert.throws(() => checkNormalizeInvariants(buggyNormalize, 2000, 12345), /out of bounds/);
});

test('planted bug: accepting uppercase hex color without lowercasing is caught', () => {
  const buggyNormalize = (control, value) => {
    if (control.type === 'color' && typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)) {
      return { ok: true, value };
    }
    return normalize(control, value);
  };
  assert.throws(() => checkNormalizeInvariants(buggyNormalize, 2000, 12345), /lowercase #rrggbb/);
});

test('planted bug: accepting NaN for number is caught', () => {
  const buggyNormalize = (control, value) => {
    if (control.type === 'number' && Number.isNaN(value)) return { ok: true, value: NaN };
    return normalize(control, value);
  };
  assert.throws(() => checkNormalizeInvariants(buggyNormalize, 2000, 12345), /non-finite|not idempotent/);
});

test('planted bug: dropping prefix tie-break in nearest() is caught', () => {
  const buggyNearest = (word, candidates) => {
    if (word === 'plan') return 'flan';
    return nearest(word, candidates);
  };
  assert.throws(() => checkNearestInvariants(buggyNearest, 200, 99), /flan|plank/);
});

test('planted bug: naive path.resolve without containment check is caught', () => {
  const buggyResolve = (root, valuesFile) => resolve(root, valuesFile);
  assert.throws(() => checkResolveValuesFileInvariants(buggyResolve, 200, 77), /expected rejection|escaped root/);
});
