// Built-in optional pages for the knobs drawer / HUD:
// changes, presets, settings, notes, and debug.
import { formatNumber, storageCall } from './store.js';

const el = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
};

function fmt(control, value) {
  if (control.type === 'toggle') return value ? 'on' : 'off';
  if (typeof value !== 'number') return String(value);
  return formatNumber(control.step, value);
}

function flashButton(btn, label, ms = 1200) {
  const orig = btn.textContent;
  btn.textContent = label;
  setTimeout(() => { if (btn.textContent === label) btn.textContent = orig; }, ms);
}

// --- 1. Changes tab --------------------------------------------------------
export function changesPage({ store, saveValues, buildShareUrl, print }) {
  let stop = null;
  let listEl = null;
  let countEl = null;
  let resetAllBtn = null;
  let visible = false;

  function render() {
    if (!listEl) return;
    const changed = [];
    for (const [, control] of store.byPath) {
      const value = store.control(control.path);
      if (!Object.is(value, control.default)) changed.push({ control, value });
    }
    countEl.textContent = changed.length ? `${changed.length} changed` : 'No changes';
    resetAllBtn.disabled = changed.length === 0;
    if (!changed.length) {
      listEl.replaceChildren(el('div', 'kp-empty', 'Controls match their defaults.'));
      return;
    }
    listEl.replaceChildren(...changed.map(({ control, value }) => {
      const row = el('div', 'kp-diff-row');
      const left = el('div', 'kp-diff-main');
      left.append(
        el('span', 'kp-diff-path', control.path),
        el('span', 'kp-diff-vals', `${fmt(control, control.default)} → ${fmt(control, value)}`),
      );
      const reset = el('button', 'kp-link', 'Reset');
      reset.type = 'button';
      reset.setAttribute('aria-label', `Reset ${control.path}`);
      reset.onclick = () => {
        store.reset([control.path]);
        print(`reset ${control.path}`, 'dim');
      };
      row.append(left, reset);
      return row;
    }));
  }

  return {
    name: 'changes',
    label: 'changes',
    about: 'changed controls, save and share',
    show() { visible = true; render(); },
    hide() { visible = false; },
    destroy() { stop?.(); stop = null; },
    mount(host) {
      const head = el('div', 'kp-head');
      countEl = el('span', 'kp-count', 'No changes');
      const actions = el('div', 'kp-actions');
      const saveBtn = el('button', 'kp-btn kp-btn-primary', 'Save');
      saveBtn.type = 'button';
      saveBtn.onclick = async () => {
        const ok = await saveValues();
        flashButton(saveBtn, ok ? 'Saved' : 'Failed');
      };
      const copyJsonBtn = el('button', 'kp-btn', 'Copy JSON');
      copyJsonBtn.type = 'button';
      copyJsonBtn.onclick = () => {
        const json = JSON.stringify(store.changed(), null, 2);
        navigator.clipboard?.writeText(json).then(
          () => flashButton(copyJsonBtn, 'Copied'),
          () => flashButton(copyJsonBtn, 'Copied'),
        );
      };
      const copyLinkBtn = el('button', 'kp-btn', 'Copy Link');
      copyLinkBtn.type = 'button';
      copyLinkBtn.onclick = () => {
        const url = buildShareUrl();
        navigator.clipboard?.writeText(url).then(
          () => flashButton(copyLinkBtn, 'Copied'),
          () => flashButton(copyLinkBtn, 'Copied'),
        );
      };
      resetAllBtn = el('button', 'kp-btn', 'Reset all');
      resetAllBtn.type = 'button';
      resetAllBtn.onclick = () => {
        store.reset();
        print('reset every control to its default', 'dim');
      };
      actions.append(saveBtn, copyJsonBtn, copyLinkBtn, resetAllBtn);
      head.append(countEl, actions);
      listEl = el('div', 'kp-list');
      host.append(head, listEl);
      stop = store.subscribe(() => { if (visible) render(); });
      render();
      return { update() { if (visible) render(); } };
    },
  };
}

// --- 2. Presets tab & command ----------------------------------------------
export function applyPreset(store, preset) {
  let count = 0;
  for (const [path, value] of Object.entries(preset.values ?? {})) {
    if (!store.byPath.has(path)) continue;
    if (store.set(path, value)) count++;
  }
  return count;
}

function presetMatches(store, preset) {
  const entries = Object.entries(preset.values ?? {}).filter(([p]) => store.byPath.has(p));
  if (!entries.length) return false;
  return entries.every(([path, value]) => Object.is(store.control(path), value));
}

export function presetsPage({ store, name, presets = {}, storageArea, print }) {
  const key = `${name}:presets`;
  let local = {};
  if (storageArea) {
    try {
      const parsed = JSON.parse(storageCall(storageArea, 'getItem', key));
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) local = parsed;
    } catch { /* ignore bad saved presets */ }
  }

  function saveLocal() {
    if (!storageArea) return;
    storageCall(storageArea, 'setItem', key, JSON.stringify(local));
  }

  function allPresets() {
    const out = [];
    for (const [id, spec] of Object.entries(presets)) {
      out.push({ id, about: spec.about ?? '', values: spec.values ?? {}, local: false });
    }
    for (const [id, spec] of Object.entries(local)) {
      if (Object.hasOwn(presets, id)) continue;
      out.push({ id, about: spec.about ?? 'saved snapshot', values: spec.values ?? {}, local: true });
    }
    return out;
  }

  let listEl = null;
  let stop = null;
  let visible = false;

  function render() {
    if (!listEl) return;
    const items = allPresets();
    if (!items.length) {
      listEl.replaceChildren(el('div', 'kp-empty', 'No presets yet. Save your current values below.'));
      return;
    }
    listEl.replaceChildren(...items.map(item => {
      const card = el('div', `kp-preset${presetMatches(store, item) ? ' active' : ''}`);
      const main = el('button', 'kp-preset-btn');
      main.type = 'button';
      main.setAttribute('aria-pressed', String(presetMatches(store, item)));
      main.append(el('span', 'kp-preset-name', item.id));
      if (item.about) main.append(el('span', 'kp-preset-about', item.about));
      main.onclick = () => {
        const count = applyPreset(store, item);
        print(`preset ${item.id} (${count} values)`, 'dim');
        render();
      };
      card.append(main);
      if (item.local) {
        const del = el('button', 'kp-preset-del', '×');
        del.type = 'button';
        del.setAttribute('aria-label', `Delete preset ${item.id}`);
        del.onclick = () => {
          delete local[item.id];
          saveLocal();
          render();
        };
        card.append(del);
      }
      return card;
    }));
  }

  const command = {
    usage: '[name]',
    about: 'list or apply a named preset',
    run([target]) {
      const items = allPresets();
      if (!target) {
        if (!items.length) return 'no presets';
        const width = Math.max(...items.map(i => i.id.length));
        return items.map(i => `${i.id.padEnd(width)}  ${i.about}`).join('\n');
      }
      const found = items.find(i => i.id === target);
      if (!found) return `unknown preset: ${target}`;
      const count = applyPreset(store, found);
      render();
      return `applied ${found.id} (${count} values)`;
    },
  };

  return {
    command,
    page: {
      name: 'presets',
      label: 'presets',
      about: 'named presets and local snapshots',
      show() { visible = true; render(); },
      hide() { visible = false; },
      destroy() { stop?.(); stop = null; },
      mount(host) {
        listEl = el('div', 'kp-list kp-presets');
        const form = el('form', 'kp-snapshot');
        const input = el('input', 'kp-input');
        input.type = 'text';
        input.placeholder = 'Snapshot name…';
        input.setAttribute('aria-label', 'Snapshot name');
        const addBtn = el('button', 'kp-btn', 'Save snapshot');
        addBtn.type = 'submit';
        form.append(input, addBtn);
        form.addEventListener('submit', event => {
          event.preventDefault();
          const label = input.value.trim();
          if (!label) return;
          local[label] = { about: 'saved snapshot', values: store.changed() };
          saveLocal();
          input.value = '';
          render();
          print(`saved preset ${label}`, 'dim');
        });
        host.append(listEl, form);
        stop = store.subscribe(() => { if (visible) render(); });
        render();
      },
    },
  };
}

// --- 3. Settings tab (runtime layout, theme & actions) ---------------------
export function settingsPage({ getState, setLayout, setTheme, actions }) {
  const layoutChoices = [
    { id: 'drawer', label: 'bottom' },
    { id: 'drawer-top', label: 'top' },
    { id: 'drawer-left', label: 'left' },
    { id: 'drawer-right', label: 'right' },
    { id: 'hud', label: 'hud' },
  ];
  const themeChoices = [
    { id: 'terminal', label: 'terminal' },
    { id: 'plank', label: 'plank' },
    { id: 'plank-light', label: 'light' },
    { id: 'auto', label: 'auto' },
  ];

  let layoutBtns = [];
  let themeBtns = [];

  function sync() {
    const state = getState();
    for (const { btn, id } of layoutBtns) {
      const active = state.layout === id;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    }
    for (const { btn, id } of themeBtns) {
      const active = state.theme === id;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    }
  }

  return {
    name: 'settings',
    label: 'settings',
    about: 'panel layout, theme and file actions',
    show() { sync(); },
    mount(host) {
      const wrap = el('div', 'kp-list kp-settings');

      const layoutSec = el('div', 'kp-section');
      layoutSec.append(el('span', 'kp-label', 'Layout'));
      const layoutGroup = el('div', 'kp-group');
      layoutGroup.setAttribute('role', 'group');
      layoutGroup.setAttribute('aria-label', 'Panel layout');
      layoutBtns = layoutChoices.map(choice => {
        const btn = el('button', 'kp-chip', choice.label);
        btn.type = 'button';
        btn.onclick = () => { setLayout(choice.id); sync(); };
        layoutGroup.append(btn);
        return { btn, id: choice.id };
      });
      layoutSec.append(layoutGroup);

      const themeSec = el('div', 'kp-section');
      themeSec.append(el('span', 'kp-label', 'Theme'));
      const themeGroup = el('div', 'kp-group');
      themeGroup.setAttribute('role', 'group');
      themeGroup.setAttribute('aria-label', 'Panel theme');
      themeBtns = themeChoices.map(choice => {
        const btn = el('button', 'kp-chip', choice.label);
        btn.type = 'button';
        btn.onclick = () => { setTheme(choice.id); sync(); };
        themeGroup.append(btn);
        return { btn, id: choice.id };
      });
      themeSec.append(themeGroup);

      const actionSec = el('div', 'kp-section');
      actionSec.append(el('span', 'kp-label', 'Values'));
      const actionGroup = el('div', 'kp-actions');
      const saveBtn = el('button', 'kp-btn kp-btn-primary', 'Save');
      saveBtn.type = 'button';
      saveBtn.onclick = async () => {
        const ok = await actions.save();
        flashButton(saveBtn, ok ? 'Saved' : 'Failed');
      };
      const dlBtn = el('button', 'kp-btn', 'Download');
      dlBtn.type = 'button';
      dlBtn.onclick = () => actions.download();
      const loadBtn = el('button', 'kp-btn', 'Load');
      loadBtn.type = 'button';
      loadBtn.onclick = () => actions.load();
      const resetBtn = el('button', 'kp-btn', 'Reset all');
      resetBtn.type = 'button';
      resetBtn.onclick = () => actions.resetAll();
      actionGroup.append(saveBtn, dlBtn, loadBtn, resetBtn);
      actionSec.append(actionGroup);

      wrap.append(layoutSec, themeSec, actionSec);
      host.append(wrap);
      sync();
      return { update() { sync(); } };
    },
  };
}

// --- 4. Notes tab (decision scratchpad) ------------------------------------
export function notesPage({ store, name, storageArea }) {
  const key = `${name}:notes`;
  let text = storageArea ? (storageCall(storageArea, 'getItem', key) ?? '') : '';

  function buildMarkdown() {
    const rows = [];
    for (const [, control] of store.byPath) {
      const value = store.control(control.path);
      if (!Object.is(value, control.default)) {
        rows.push(`| \`${control.path}\` | \`${fmt(control, control.default)}\` | \`${fmt(control, value)}\` |`);
      }
    }
    const parts = [];
    if (rows.length) {
      parts.push('| Control | Default | Chosen |\n|---|---|---|\n' + rows.join('\n'));
    }
    if (text.trim()) parts.push(text.trim());
    return parts.join('\n\n') || 'No changes or notes yet.';
  }

  return {
    getText: () => text,
    setText(next) {
      text = String(next ?? '');
      if (storageArea) storageCall(storageArea, 'setItem', key, text);
    },
    page: {
      name: 'notes',
      label: 'notes',
      about: 'decision notes for prototype wrap-up',
      mount(host) {
        const head = el('div', 'kp-head');
        head.append(el('span', 'kp-count', 'Decision notes'));
        const copyBtn = el('button', 'kp-btn', 'Copy markdown');
        copyBtn.type = 'button';
        copyBtn.onclick = () => {
          navigator.clipboard?.writeText(buildMarkdown()).then(
            () => flashButton(copyBtn, 'Copied'),
            () => flashButton(copyBtn, 'Copied'),
          );
        };
        head.append(copyBtn);
        const area = el('textarea', 'kp-textarea');
        area.placeholder = 'Jot why you picked these values (saved locally and included in downloads)…';
        area.setAttribute('aria-label', 'Decision notes');
        area.value = text;
        area.addEventListener('input', () => {
          text = area.value;
          if (storageArea) storageCall(storageArea, 'setItem', key, text);
        });
        host.append(head, area);
      },
    },
  };
}

// --- 5. Debug tab (zero-wiring page inspection tools) ----------------------
export function debugPage() {
  let outlines = false;
  let grid = false;
  let reduceMotion = false;
  let speed = 1;
  let styleEl = null;
  let gridEl = null;

  function apply() {
    const rules = [];
    if (outlines) {
      rules.push('*:not([data-knobs]) { outline: 1px solid rgba(77, 141, 255, 0.35) !important; }');
    }
    if (reduceMotion) {
      rules.push('*, *::before, *::after { animation-duration: 0.001ms !important; animation-iteration-count: 1 !important; transition-duration: 0.001ms !important; scroll-behavior: auto !important; }');
    }
    if (rules.length) {
      if (!styleEl) {
        styleEl = document.createElement('style');
        styleEl.dataset.knobsDebug = '1';
        document.head.append(styleEl);
      }
      styleEl.textContent = rules.join('\n');
    } else if (styleEl) {
      styleEl.remove();
      styleEl = null;
    }

    if (grid) {
      if (!gridEl) {
        gridEl = document.createElement('div');
        gridEl.dataset.knobsDebugGrid = '1';
        Object.assign(gridEl.style, {
          position: 'fixed',
          inset: '0',
          pointerEvents: 'none',
          zIndex: '2147483646',
          backgroundImage:
            'linear-gradient(to right, rgba(77, 141, 255, 0.14) 1px, transparent 1px), '
            + 'linear-gradient(to bottom, rgba(77, 141, 255, 0.14) 1px, transparent 1px), '
            + 'linear-gradient(to right, rgba(77, 141, 255, 0.06) 1px, transparent 1px), '
            + 'linear-gradient(to bottom, rgba(77, 141, 255, 0.06) 1px, transparent 1px)',
          backgroundSize: '64px 64px, 64px 64px, 8px 8px, 8px 8px',
        });
        document.body.append(gridEl);
      }
    } else if (gridEl) {
      gridEl.remove();
      gridEl = null;
    }

    if (typeof document.getAnimations === 'function') {
      try {
        for (const anim of document.getAnimations()) anim.playbackRate = speed;
      } catch { /* ignore animations that disallow playbackRate */ }
    }
  }

  function cleanup() {
    outlines = false;
    grid = false;
    reduceMotion = false;
    speed = 1;
    apply();
  }

  return {
    name: 'debug',
    label: 'debug',
    about: 'layout outlines, grid overlay and motion tools',
    destroy() { cleanup(); },
    mount(host) {
      const wrap = el('div', 'kp-list kp-debug');

      function makeToggleRow(label, get, set) {
        const row = el('div', 'kp-toggle-row');
        row.append(el('span', 'kp-label', label));
        const group = el('div', 'kp-group');
        group.setAttribute('role', 'group');
        group.setAttribute('aria-label', label);
        const btns = [
          { val: false, text: 'Off' },
          { val: true, text: 'On' },
        ].map(opt => {
          const btn = el('button', 'kp-chip', opt.text);
          btn.type = 'button';
          btn.onclick = () => { set(opt.val); apply(); syncRow(); };
          group.append(btn);
          return { btn, val: opt.val };
        });
        function syncRow() {
          const cur = get();
          for (const item of btns) {
            const on = cur === item.val;
            item.btn.classList.toggle('active', on);
            item.btn.setAttribute('aria-pressed', String(on));
          }
        }
        syncRow();
        row.append(group);
        return row;
      }

      wrap.append(
        makeToggleRow('Element outlines', () => outlines, v => { outlines = v; }),
        makeToggleRow('8 / 64 px grid', () => grid, v => { grid = v; }),
        makeToggleRow('Reduce motion', () => reduceMotion, v => { reduceMotion = v; }),
      );

      const speedSec = el('div', 'kp-section');
      speedSec.append(el('span', 'kp-label', 'Animation speed'));
      const speedGroup = el('div', 'kp-group');
      speedGroup.setAttribute('role', 'group');
      speedGroup.setAttribute('aria-label', 'Animation speed');
      const speeds = [1, 0.5, 0.25, 0.1];
      const speedBtns = speeds.map(rate => {
        const btn = el('button', 'kp-chip', `${rate}×`);
        btn.type = 'button';
        btn.onclick = () => { speed = rate; apply(); syncSpeed(); };
        speedGroup.append(btn);
        return { btn, rate };
      });
      function syncSpeed() {
        for (const item of speedBtns) {
          const on = speed === item.rate;
          item.btn.classList.toggle('active', on);
          item.btn.setAttribute('aria-pressed', String(on));
        }
      }
      syncSpeed();
      speedSec.append(speedGroup);
      wrap.append(speedSec);

      host.append(wrap);
    },
  };
}
