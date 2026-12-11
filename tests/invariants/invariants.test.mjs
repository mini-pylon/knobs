import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { defineControls, normalize } from '../../src/store.js';
import { coerce, parseLine } from '../../src/console.js';
import { hint, nearest } from '../../src/near.js';
import { createSaveHandler, resolveValuesFile } from '../../src/save-endpoint.js';
import {
  arbAnyValue,
  arbFuzzString,
  arbInvalidValue,
  arbSchema,
  arbValidValue,
  makeRng,
} from './arb.mjs';
import {
  checkNearestInvariants,
  checkNormalizeInvariants,
  checkResolveValuesFileInvariants,
} from './checkers.mjs';

const CASES = Math.max(100, Number(process.env.KNOBS_INVARIANT_CASES) || 1000);
const SEED = (Number(process.env.KNOBS_INVARIANT_SEED) || 0x5eed1234) >>> 0;

function makeMemoryStorage(initial = {}, { failRead = false, failWrite = false } = {}) {
  const map = new Map(Object.entries(initial));
  return {
    map,
    failRead,
    failWrite,
    getItem(key) {
      if (this.failRead) throw new Error('storage read blocked');
      return map.has(key) ? map.get(key) : null;
    },
    setItem(key, value) {
      if (this.failWrite) throw new Error('storage quota exceeded');
      map.set(key, String(value));
    },
  };
}

function invokeHandler(handler, { method = 'POST', contentType = 'application/json', origin = 'http://localhost:5173', host = 'localhost:5173', rawBody }) {
  return new Promise((resolvePromise, rejectPromise) => {
    const req = new EventEmitter();
    req.method = method;
    req.headers = {
      ...(contentType !== undefined ? { 'content-type': contentType } : {}),
      ...(origin !== undefined ? { origin } : {}),
      ...(host !== undefined ? { host } : {}),
    };
    req.resume = () => {
      queueMicrotask(() => req.emit('end'));
    };

    const res = {
      headersSent: false,
      writableEnded: false,
      status: 0,
      headers: {},
      body: '',
      writeHead(status, headers) {
        this.status = status;
        this.headers = headers;
        this.headersSent = true;
      },
      end(chunk = '') {
        this.body += chunk;
        this.writableEnded = true;
        resolvePromise({ status: this.status, body: this.body ? JSON.parse(this.body) : null });
      },
    };

    try {
      handler(req, res);
    } catch (err) {
      rejectPromise(err);
      return;
    }

    queueMicrotask(() => {
      if (rawBody !== undefined) req.emit('data', Buffer.from(rawBody));
      req.emit('end');
    });
  });
}

test(`invariant 1: normalize idempotence, finiteness, bounds, no -0 (${CASES} cases)`, () => {
  checkNormalizeInvariants(normalize, CASES, SEED);
});

test(`invariant 2: defineControls schema freeze & fileValues precedence (${Math.min(CASES, 10000)} schemas)`, () => {
  const count = Math.min(CASES, 10000);
  const rng = makeRng(SEED ^ 0x3333);
  for (let i = 0; i < count; i++) {
    const schema = arbSchema(rng);
    const fileValues = Object.create(null);
    fileValues.__proto__ = { polluted: true };
    fileValues.constructor = 'bad';
    fileValues['unknown.path'] = 123;
    for (const group of schema) {
      for (const c of group.controls) {
        if (rng.bool(0.5)) fileValues[`${group.name}.${c.key}`] = arbAnyValue(rng, c);
      }
    }
    const store = defineControls(schema, fileValues);
    assert.ok(Object.isFrozen(store.groups));
    for (const [path, control] of store.byPath) {
      assert.ok(Object.isFrozen(control));
      const fv = Object.hasOwn(fileValues, path) ? normalize(control, fileValues[path]) : { ok: false };
      const expected = fv.ok ? fv.value : control.default;
      assert.ok(Object.is(store.control(path), expected), `seed=${SEED} i=${i} path=${path}`);
      assert.ok(Object.is(store.fileValue(path), expected), `seed=${SEED} i=${i} fileValue mismatch`);
    }
  }
});

test(`invariant 3: state-machine oracle equivalence, atomic failure & storage round-trip (${CASES} ops)`, t => {
  globalThis.window = {};
  t.after(() => { delete globalThis.window; });

  const rng = makeRng(SEED ^ 0x4444);
  const opsPerRun = 50;
  const runs = Math.max(20, Math.ceil(CASES / opsPerRun));

  for (let r = 0; r < runs; r++) {
    const schema = arbSchema(rng, { maxGroups: 3, maxControls: 4 });
    const fileValues = {};
    for (const g of schema) {
      for (const c of g.controls) {
        if (rng.bool(0.3)) fileValues[`${g.name}.${c.key}`] = arbValidValue(rng, c);
      }
    }
    const store = defineControls(schema, fileValues);
    const paths = [...store.byPath.keys()];
    const storage = makeMemoryStorage();
    const key = `app${r}:values`;
    store.attach(storage, key);
    let storageSynced = true;

    const oracleLive = new Map();
    for (const p of paths) oracleLive.set(p, store.control(p));

    let notifications = [];
    store.subscribe((value, path) => notifications.push([path, value]));

    for (let step = 0; step < opsPerRun; step++) {
      const op = rng.int(0, 5);
      notifications = [];

      if (op <= 2) {
        const path = rng.pick(paths);
        const control = store.byPath.get(path);
        const value = arbAnyValue(rng, control);
        const norm = normalize(control, value);
        const beforeLive = store.control(path);
        const beforeStored = storage.map.get(key);
        const ok = store.set(path, value);

        if (!norm.ok) {
          assert.equal(ok, false);
          assert.ok(Object.is(store.control(path), beforeLive), 'invalid set mutated live');
          assert.equal(notifications.length, 0, 'invalid set notified subscriber');
          assert.equal(storage.map.get(key), beforeStored, 'invalid set mutated storage');
        } else {
          assert.equal(ok, true);
          const changed = !Object.is(beforeLive, norm.value);
          oracleLive.set(path, norm.value);
          assert.ok(Object.is(store.control(path), norm.value));
          assert.equal(notifications.length, changed ? 1 : 0);
          storageSynced = !storage.failWrite;
        }
      } else if (op === 3) {
        const subset = paths.filter(() => rng.bool(0.5));
        let expectedChanges = 0;
        for (const p of subset) {
          const def = store.byPath.get(p).default;
          if (!Object.is(oracleLive.get(p), def)) expectedChanges++;
          oracleLive.set(p, def);
        }
        store.reset(subset);
        assert.equal(notifications.length, expectedChanges);
        storageSynced = !storage.failWrite;
      } else if (op === 4) {
        let expectedChanges = 0;
        for (const p of paths) {
          const def = store.byPath.get(p).default;
          if (!Object.is(oracleLive.get(p), def)) expectedChanges++;
          oracleLive.set(p, def);
        }
        store.reset();
        assert.equal(notifications.length, expectedChanges);
        storageSynced = !storage.failWrite;
      } else {
        storage.failWrite = rng.bool(0.25);
        continue;
      }

      const changedObj = store.changed();
      for (const p of paths) {
        const liveVal = store.control(p);
        assert.ok(Object.is(liveVal, oracleLive.get(p)), `run=${r} step=${step} path=${p}`);
        const def = store.byPath.get(p).default;
        if (Object.is(liveVal, def)) {
          assert.equal(Object.hasOwn(changedObj, p), false);
        } else {
          assert.ok(Object.is(changedObj[p], liveVal));
        }
      }

      if (storageSynced) {
        const fresh = defineControls(schema, fileValues);
        fresh.attach(makeMemoryStorage({ [key]: storage.map.get(key) ?? '{}' }), key);
        for (const p of paths) {
          assert.ok(Object.is(fresh.control(p), oracleLive.get(p)), `round-trip mismatch run=${r} step=${step} path=${p}`);
        }
      }
    }
  }
});

test(`invariant 4: console parseLine & coerce fuzzing (${CASES} cases)`, () => {
  const rng = makeRng(SEED ^ 0x5555);
  const schema = [
    { name: 'hero', controls: [
      { key: 'title', type: 'text', value: 'Hello' },
      { key: 'variant', type: 'select', value: 'split', options: ['split', 'full', 'stacked'] },
      { key: 'overlay', type: 'number', value: 0.4, min: 0, max: 1, step: 0.01 },
      { key: 'badge', type: 'toggle', value: 1 },
      { key: 'accent', type: 'color', value: '#e8c547' },
    ] },
  ];
  const store = defineControls(schema);
  const builtins = new Set(['help', 'ls', 'get', 'reset', 'save', 'download', 'load', 'export', 'import', 'on', 'clear', 'close']);
  const commands = new Set(['ping']);
  const resolveControl = name => store.byPath.get(name) ?? store.byPath.get(`hero.${name}`) ?? null;

  for (let i = 0; i < CASES; i++) {
    const line = arbFuzzString(rng, 60);
    const parsed = parseLine(line, { resolve: resolveControl, builtins, commands });
    assert.ok(parsed && typeof parsed.kind === 'string', `seed=${SEED} i=${i}`);
    if (parsed.kind === 'set') {
      const coerced = coerce(parsed.control, parsed.op, parsed.raw, store.control(parsed.control.path));
      assert.equal(typeof coerced.ok, 'boolean');
      if (coerced.ok) {
        const normalized = normalize(parsed.control, coerced.value);
        assert.equal(typeof normalized.ok, 'boolean');
      }
    }

    const rawText = arbFuzzString(rng, 30);
    const textParsed = parseLine(`hero.title ${rawText}`, { resolve: resolveControl, builtins, commands });
    assert.equal(textParsed.kind, 'set');
    assert.equal(textParsed.control.path, 'hero.title');
    assert.equal(textParsed.op, '=');
    assert.equal(textParsed.raw, rawText);
  }
});

test(`invariant 5: nearest & hint total safety and tie-breaking (${CASES} cases)`, () => {
  checkNearestInvariants(nearest, CASES, SEED ^ 0x6666);
  const rng = makeRng(SEED ^ 0x7777);
  for (let i = 0; i < Math.min(CASES, 2000); i++) {
    const out = hint(arbFuzzString(rng, 16), ['number', 'toggle', 'select', 'text', 'color']);
    assert.equal(typeof out, 'string');
  }
});

test(`invariant 6: resolveValuesFile containment (${CASES} cases)`, () => {
  checkResolveValuesFileInvariants(resolveValuesFile, CASES, SEED ^ 0x8888);
});

test(`invariant 7: save-endpoint atomicity & fuzzing (${Math.min(CASES, 2000)} requests)`, async t => {
  const dir = await mkdtemp(join(tmpdir(), 'knobs-inv-save-'));
  t.after(() => rm(dir, { recursive: true, force: true }));

  const schema = [
    { name: 'hero', controls: [
      { key: 'overlay', type: 'number', value: 0.4, min: 0, max: 1, step: 0.01 },
      { key: 'title', type: 'text', value: 'Hi' },
      { key: 'badge', type: 'toggle', value: 1 },
      { key: 'variant', type: 'select', value: 'split', options: ['split', 'full'] },
      { key: 'accent', type: 'color', value: '#e8c547' },
    ] },
  ];
  const store = defineControls(schema);
  const paths = [...store.byPath.keys()];
  const file = join(dir, 'knobs.values.json');
  await writeFile(file, '{}\n');
  let expectedFileText = '{}\n';

  const handler = createSaveHandler({ root: dir, loadStore: async () => store, limit: 4096 });
  const rng = makeRng(SEED ^ 0x9999);
  const reqCount = Math.min(CASES, 2000);

  for (let i = 0; i < reqCount; i++) {
    const mode = rng.int(0, 6);
    if (mode <= 1) {
      const values = {};
      const expected = {};
      for (const p of paths) {
        if (!rng.bool(0.5)) continue;
        const c = store.byPath.get(p);
        const norm = normalize(c, arbValidValue(rng, c));
        values[p] = norm.value;
        if (!Object.is(norm.value, c.default)) expected[p] = norm.value;
      }
      const res = await invokeHandler(handler, { rawBody: JSON.stringify({ values }) });
      assert.equal(res.status, 200, `seed=${SEED} i=${i} expected 200, got ${res.status}: ${JSON.stringify(res.body)}`);
      const sorted = {};
      for (const k of Object.keys(expected).sort()) sorted[k] = expected[k];
      expectedFileText = `${JSON.stringify(sorted, null, 2)}\n`;
      assert.equal(await readFile(file, 'utf8'), expectedFileText);
    } else if (mode === 2) {
      const p = rng.pick(paths);
      const c = store.byPath.get(p);
      let badVal = arbInvalidValue(rng, c);
      // JSON.stringify omits keys whose value is undefined; swap to null (invalid for every type).
      if (badVal === undefined) badVal = null;
      const res = await invokeHandler(handler, { rawBody: JSON.stringify({ values: { [p]: badVal } }) });
      assert.equal(res.status, 422, `seed=${SEED} i=${i} p=${p} badVal=${JSON.stringify(badVal)}`);
      assert.equal(await readFile(file, 'utf8'), expectedFileText);
    } else if (mode === 3) {
      const res = await invokeHandler(handler, { rawBody: JSON.stringify({ values: { 'nope.x': 1 } }) });
      assert.equal(res.status, 422);
      assert.equal(await readFile(file, 'utf8'), expectedFileText);
    } else if (mode === 4) {
      const rawBody = rng.bool(0.5) ? '{bad json' : JSON.stringify(rng.pick([null, [], {}, { values: [] }, { values: 'x' }]));
      const res = await invokeHandler(handler, { rawBody });
      assert.equal(res.status, 400);
      assert.equal(await readFile(file, 'utf8'), expectedFileText);
    } else if (mode === 5) {
      const kind = rng.int(0, 2);
      const opts = kind === 0
        ? { method: 'GET', rawBody: '{}' }
        : kind === 1
          ? { contentType: 'text/plain', rawBody: '{}' }
          : { origin: 'http://evil.example', rawBody: '{}' };
      const res = await invokeHandler(handler, opts);
      assert.equal(res.status, kind === 0 ? 405 : kind === 1 ? 415 : 403);
      assert.equal(await readFile(file, 'utf8'), expectedFileText);
    } else {
      const res = await invokeHandler(handler, { rawBody: 'x'.repeat(5000) });
      assert.equal(res.status, 413);
      assert.equal(await readFile(file, 'utf8'), expectedFileText);
    }
  }

  const entries = await readdir(dir);
  assert.deepEqual(entries, ['knobs.values.json']);
});
