// Zero-dependency deterministic PRNG and generators for property-based
// invariant testing and fuzzing of knobs core modules.

export function makeRng(seed = 0x5eed1234) {
  let state = seed >>> 0;
  function nextU32() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (t ^ (t >>> 14)) >>> 0;
  }
  const rng = {
    u32: nextU32,
    float: () => nextU32() / 0x100000000,
    int: (min, max) => min + (nextU32() % (max - min + 1)),
    bool: (p = 0.5) => (nextU32() / 0x100000000) < p,
    pick: arr => arr[nextU32() % arr.length],
  };
  return rng;
}

const IDENT_CHARS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_';
const HEX_CHARS = '0123456789abcdefABCDEF';
const FUZZ_ALPHABET = 'abcdefghijklmnopqrstuvwxyz0123456789 _-./=+#$"\'\\`\t\r\nαβγ🚀';

export function arbIdent(rng, minLen = 1, maxLen = 8) {
  const len = rng.int(minLen, maxLen);
  let out = '';
  for (let i = 0; i < len; i++) out += IDENT_CHARS[rng.u32() % IDENT_CHARS.length];
  return out;
}

export function arbHexColor(rng, { upper = false } = {}) {
  const chars = upper ? HEX_CHARS : '0123456789abcdef';
  let out = '#';
  for (let i = 0; i < 6; i++) out += chars[rng.u32() % chars.length];
  return out;
}

export function arbFuzzString(rng, maxLen = 40) {
  const kind = rng.int(0, 7);
  if (kind === 0) return '';
  if (kind === 1) return '   ';
  if (kind === 2) return '/';
  if (kind === 3) return rng.pick(['__proto__', 'constructor', 'toString', 'valueOf', 'hasOwnProperty']);
  const len = rng.int(1, maxLen);
  let out = '';
  for (let i = 0; i < len; i++) out += FUZZ_ALPHABET[rng.u32() % FUZZ_ALPHABET.length];
  return out;
}

const EXTREME_STEPS = [1, 0.5, 0.1, 0.01, 0.001, 0.25, 2, 10, 1e-7, 2.5e-7, 1e-100, 1e-101, 1e-120];

export function arbNumberSpec(rng) {
  const mode = rng.int(0, 5);
  if (mode === 0) {
    // Normal range
    const a = rng.int(-100, 100);
    const b = a + rng.int(1, 200);
    const step = rng.pick([0.01, 0.05, 0.1, 0.5, 1, 2, 5]);
    return { min: a, max: b, step };
  }
  if (mode === 1) {
    // Degenerate range min === max
    const v = rng.pick([0, -1, 0.25, 42, -0.5]);
    return { min: v, max: v, step: rng.pick([0.01, 0.1, 1]) };
  }
  if (mode === 2) {
    // Bounds finer than step (e.g., 0.25..0.75 with step 1)
    return { min: 0.25, max: 0.75, step: rng.pick([0.5, 1, 2]) };
  }
  if (mode === 3) {
    // Very fine / scientific-notation steps including >100 decimals
    return { min: rng.pick([-1, 0]), max: 1, step: rng.pick(EXTREME_STEPS) };
  }
  if (mode === 4) {
    // Large range
    const min = -1e6;
    const max = 1e6;
    return { min, max, step: rng.pick([0.1, 1, 100, 1000]) };
  }
  // Sub-unit negative/positive range around 0 (stresses -0)
  return { min: -0.5, max: 0.5, step: rng.pick([0.1, 0.01, 1e-101]) };
}

export function arbControl(rng, key) {
  const type = rng.pick(['number', 'toggle', 'select', 'text', 'color']);
  if (type === 'number') {
    const { min, max, step } = arbNumberSpec(rng);
    const raw = min === max ? min : min + rng.float() * (max - min);
    return { key, type, min, max, step, value: raw };
  }
  if (type === 'toggle') {
    return { key, type, value: rng.pick([0, 1, true, false]) };
  }
  if (type === 'select') {
    const count = rng.int(1, 5);
    const opts = new Set();
    while (opts.size < count) opts.add(arbIdent(rng, 2, 8));
    const options = [...opts];
    return { key, type, options, value: rng.pick(options) };
  }
  if (type === 'text') {
    const value = arbFuzzString(rng, 20).replace(/[\r\n]/g, ' ');
    return { key, type, value };
  }
  return { key, type: 'color', value: arbHexColor(rng, { upper: true }) };
}

export function arbSchema(rng, { maxGroups = 4, maxControls = 5 } = {}) {
  const groupCount = rng.int(1, maxGroups);
  const groupNames = new Set();
  const groups = [];
  while (groupNames.size < groupCount) {
    const name = arbIdent(rng, 2, 7);
    if (groupNames.has(name)) continue;
    groupNames.add(name);
    const controlCount = rng.int(1, maxControls);
    const keys = new Set();
    const controls = [];
    while (keys.size < controlCount) {
      const key = arbIdent(rng, 2, 7);
      if (keys.has(key)) continue;
      keys.add(key);
      controls.push(arbControl(rng, key));
    }
    groups.push({ name, hidden: rng.bool(0.2), controls });
  }
  return groups;
}

export function arbValidValue(rng, control) {
  if (control.type === 'number') {
    const pick = rng.int(0, 5);
    if (pick === 0) return control.min;
    if (pick === 1) return control.max;
    if (pick === 2) return -0;
    if (pick === 3) return control.max + rng.float() * 100;
    if (pick === 4) return control.min - rng.float() * 100;
    return control.min + rng.float() * (control.max - control.min);
  }
  if (control.type === 'toggle') return rng.pick([0, 1, true, false]);
  if (control.type === 'select') return rng.pick(control.options);
  if (control.type === 'text') return arbFuzzString(rng, 24).replace(/[\r\n]/g, ' ');
  return arbHexColor(rng, { upper: true });
}

export function arbInvalidValue(rng, control) {
  if (control.type === 'number') {
    return rng.pick([NaN, Infinity, -Infinity, '0.5', null, undefined, {}, [], true, false]);
  }
  if (control.type === 'toggle') {
    return rng.pick([2, -1, 0.5, 'on', 'true', '1', null, undefined, {}, []]);
  }
  if (control.type === 'select') {
    return rng.pick(['__not_an_option__', '', 0, null, undefined, true, {}]);
  }
  if (control.type === 'text') {
    return rng.pick([0, 1, true, false, null, undefined, {}, []]);
  }
  return rng.pick(['#abc', '#12345', '#1234567', '#gggggg', 'red', 'rgb(0,0,0)', '', 0, null, undefined]);
}

export function arbAnyValue(rng, control) {
  return rng.bool(0.6) ? arbValidValue(rng, control) : arbInvalidValue(rng, control);
}
