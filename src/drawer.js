// The control drawer / floating HUD: a shadow host, one tab per group, a
// console, optional built-in pages, and the instrument side (changed values,
// pictures, performance).
import { formatNumber, storageCall } from './store.js';
import { coerce, parseLine } from './console.js';
import { hint } from './near.js';
import { performancePage } from './performance.js';
import { changesPage, debugPage, notesPage, presetsPage, settingsPage } from './pages.js';
import { applyValues, copyText } from './config.js';
import { css } from './style.js';

const el = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
};

const TEXT_INPUT = new Set(['', 'text', 'search', 'url', 'tel', 'email', 'password', 'number']);
const LAYOUTS = {
  drawer: { layout: 'drawer', edge: 'bottom', canonical: 'drawer' },
  'drawer-bottom': { layout: 'drawer', edge: 'bottom', canonical: 'drawer' },
  'drawer-top': { layout: 'drawer', edge: 'top', canonical: 'drawer-top' },
  'drawer-left': { layout: 'drawer', edge: 'left', canonical: 'drawer-left' },
  'drawer-right': { layout: 'drawer', edge: 'right', canonical: 'drawer-right' },
  hud: { layout: 'hud', edge: null, canonical: 'hud' },
};
const THEMES = {
  terminal: { theme: 'terminal', scheme: 'dark', canonical: 'terminal' },
  plank: { theme: 'plank', scheme: 'dark', canonical: 'plank' },
  'plank-dark': { theme: 'plank', scheme: 'dark', canonical: 'plank' },
  'plank-light': { theme: 'plank', scheme: 'light', canonical: 'plank-light' },
  auto: { theme: 'plank', scheme: 'auto', canonical: 'auto' },
  dial: { theme: 'dial', scheme: 'dark', canonical: 'dial' },
  'dial-dark': { theme: 'dial', scheme: 'dark', canonical: 'dial' },
  'dial-light': { theme: 'dial', scheme: 'light', canonical: 'dial-light' },
  'dial-auto': { theme: 'dial', scheme: 'auto', canonical: 'dial-auto' },
};
const ANCHORS = new Set(['center', 'bottom-right', 'bottom-left', 'top-right', 'top-left']);
const PERSISTS = new Set(['local', 'session', false]);
const TRIGGERS = new Set([false, true, 'corner', 'pill']);
const PANEL_MARGIN = 8;
const CHEVRON_SVG = '<svg class="term-chevron" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg>';
const CLOSE_SVG = '<svg class="term-close-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';
const COPY_SVG = '<svg class="term-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>';
const CHECK_SVG = '<svg class="term-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
const RESET_SVG = '<svg class="term-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>';
const REPLAY_SVG = '<svg class="term-icon term-icon-play" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg>';

function setNodeContent(container, content) {
  if (content instanceof Node) {
    container.replaceChildren(content);
  } else {
    container.innerHTML = String(content ?? '');
  }
}

// Strings stay as typed. Numbers take their decimals from the step,
// unless that would show a different number than the one stored.
function fmt(control, value) {
  if (control.type === 'toggle') return value ? 'on' : 'off';
  if (typeof value !== 'number') return String(value);
  return formatNumber(control.step, value);
}

// Short, few-option selects render as segmented pills in the plank theme.
function usePills(options) {
  return options.length >= 2 && options.length <= 4
    && options.every(opt => opt.length <= 14)
    && options.reduce((sum, opt) => sum + opt.length, 0) <= 32;
}

function clampPanelPos(x, y, width, height) {
  const maxX = Math.max(PANEL_MARGIN, window.innerWidth - width - PANEL_MARGIN);
  const maxY = Math.max(PANEL_MARGIN, window.innerHeight - height - PANEL_MARGIN);
  return {
    x: Math.min(maxX, Math.max(PANEL_MARGIN, Math.round(x))),
    y: Math.min(maxY, Math.max(PANEL_MARGIN, Math.round(y))),
  };
}

// event.target is the host once a key leaves the shadow tree.
function isEditable(event) {
  let node = event.composedPath()[0];
  if (node && node.nodeType === 3) node = node.parentElement;
  if (!node || node.nodeType !== 1) return false;
  if (node.isContentEditable) return true;
  if (node.tagName === 'TEXTAREA') return true;
  if (node.tagName === 'INPUT') return TEXT_INPUT.has(String(node.type || '').toLowerCase());
  return false;
}

export function mountKnobs(store, options = {}) {
  if (typeof window === 'undefined') throw new Error('knobs: mountKnobs needs a browser');
  const {
    name,
    layout = 'drawer',
    theme = 'terminal',
    anchor = 'center',
    defaultOpen = false,
    trigger = false,
    shortcut = '`',
    persist = 'local',
    urlSync = false,
    initialTab,
    font,
    accent,
    copy = true,
    footer,
    presets,
    tabs: tabsConfig = {},
    commands = {},
    status = () => '',
    onFocus = () => {},
    extras = { get: () => ({}), set: () => {} },
    pages = [],
    previews = {},
    visuals = {},
    stats,
  } = options;
  if (!name) throw new Error('knobs: mountKnobs needs a name');
  if (!Object.hasOwn(LAYOUTS, layout)) throw new Error(`knobs: unknown layout: ${layout}${hint(layout, Object.keys(LAYOUTS))}`);
  if (!Object.hasOwn(THEMES, theme)) throw new Error(`knobs: unknown theme: ${theme}${hint(theme, Object.keys(THEMES))}`);
  if (!ANCHORS.has(anchor)) throw new Error(`knobs: unknown anchor: ${anchor}${hint(anchor, ANCHORS)}`);
  if (!PERSISTS.has(persist)) throw new Error(`knobs: unknown persist: ${persist}${hint(String(persist), ['local', 'session', 'false'])}`);
  if (!TRIGGERS.has(trigger)) throw new Error(`knobs: unknown trigger: ${trigger}${hint(String(trigger), ['false', 'true', 'pill', 'corner'])}`);
  if (shortcut !== false && (typeof shortcut !== 'string' || shortcut === '')) {
    throw new Error(`knobs: invalid shortcut: ${shortcut}`);
  }

  const lightMedia = matchMedia('(prefers-color-scheme: light)');
  let activeLayoutName = LAYOUTS[layout].canonical;
  let layoutSpec = LAYOUTS[layout];
  let activeThemeName = THEMES[theme].canonical;
  const resolveTheme = id => {
    const spec = THEMES[id];
    if (spec.scheme === 'auto') return { theme: spec.theme, scheme: lightMedia.matches ? 'light' : 'dark' };
    return { theme: spec.theme, scheme: spec.scheme };
  };
  let themeSpec = resolveTheme(theme);
  let isHud = layoutSpec.layout === 'hud';
  let isSide = layoutSpec.edge === 'left' || layoutSpec.edge === 'right';
  let isPlank = themeSpec.theme === 'plank';
  let isDial = themeSpec.theme === 'dial';

  const showConsole = tabsConfig.console !== false;
  const showPerformance = tabsConfig.performance !== false;
  const showChanges = tabsConfig.changes === true;
  const showPresets = tabsConfig.presets ?? Boolean(presets && Object.keys(presets).length > 0);
  const showSettings = tabsConfig.settings === true;
  const showNotes = tabsConfig.notes === true;
  const showDebug = tabsConfig.debug === true;

  const storageAreaName = persist === 'local' ? 'localStorage' : persist === 'session' ? 'sessionStorage' : null;

  const host = document.createElement('div');
  host.dataset.knobs = name;
  const shadow = host.attachShadow({ mode: 'open' });
  const style = document.createElement('style');
  style.textContent = css;
  const root = el('div', 'term');
  root.dataset.anchor = anchor;
  if (font) root.style.setProperty('--knobs-font', font);
  if (accent) root.style.setProperty('--knobs-accent', accent);
  root.innerHTML = `
    <button class="term-trigger" type="button" aria-label="Open controls" hidden></button>
    <section class="term-drawer" aria-label="Controls">
      <div class="term-titlebar" title="Drag to move · Double-click to reset position">
        <div class="term-title-group">
          <span class="term-title"></span>
          <button class="term-reset-all" type="button" aria-label="Reset all controls" title="Reset all controls" aria-hidden="true" tabindex="-1">${RESET_SVG}</button>
        </div>
        <span class="term-hud-status"></span>
        <div class="term-titlebar-actions">
          <button class="term-hud-close" type="button" aria-label="Close controls">${CLOSE_SVG}</button>
        </div>
      </div>
      <header class="term-head">
        <nav class="term-tabs"></nav>
        <span class="term-status"></span>
        <div class="term-head-actions">
          <button class="term-head-reset-all" type="button" aria-label="Reset all controls" title="Reset all controls" aria-hidden="true" tabindex="-1">${RESET_SVG}</button>
          <button class="term-close" type="button" aria-label="Close controls">×</button>
        </div>
      </header>
      <div class="term-body">
        <div class="term-params"><div class="term-preview" hidden></div><div class="term-vars" role="list"></div><div class="term-viz"></div></div>
        <div class="term-console">
          <div class="term-log" aria-live="polite"></div>
          <div class="term-slash" role="listbox" aria-label="Actions" hidden></div>
          <input class="term-file" type="file" accept="application/json,.json" hidden>
          <label class="term-prompt"><span></span><input spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Command"></label>
        </div>
      </div>
      <footer class="term-footer" hidden></footer>
    </section>`;
  shadow.append(style, root);
  document.body.append(host);

  function syncAttributes() {
    host.dataset.knobsLayout = layoutSpec.layout;
    if (layoutSpec.edge) host.dataset.knobsEdge = layoutSpec.edge;
    else delete host.dataset.knobsEdge;
    host.dataset.knobsTheme = themeSpec.theme;
    root.dataset.layout = layoutSpec.layout;
    if (layoutSpec.edge) root.dataset.edge = layoutSpec.edge;
    else delete root.dataset.edge;
    root.dataset.theme = themeSpec.theme;
    root.dataset.scheme = themeSpec.scheme;
  }
  syncAttributes();

  // Each resource adds its release as soon as it is acquired, so unmount and
  // a mount that fails partway release exactly what exists, newest first.
  const release = [() => host.remove()];
  function releaseAll() {
    let first;
    while (release.length) {
      try { release.pop()(); }
      catch (error) { first ??= error; }
    }
    return first;
  }
  try {
    const triggerBtn = root.querySelector('.term-trigger');
    const drawerEl = root.querySelector('.term-drawer');
    const titlebar = root.querySelector('.term-titlebar');
    const titleEl = root.querySelector('.term-title');
    const resetAllBtn = root.querySelector('.term-reset-all');
    const hudStatusEl = root.querySelector('.term-hud-status');
    const hudCloseEl = root.querySelector('.term-hud-close');
    const headResetAllBtn = root.querySelector('.term-head-reset-all');
    const tabs = root.querySelector('.term-tabs');
    const previewBox = root.querySelector('.term-preview');
    const varsBox = root.querySelector('.term-vars');
    const log = root.querySelector('.term-log');
    const input = root.querySelector('.term-prompt input');
    const statusEl = root.querySelector('.term-status');
    const fileInput = root.querySelector('.term-file');
    const slash = root.querySelector('.term-slash');
    const body = root.querySelector('.term-body');
    const vizBox = root.querySelector('.term-viz');
    const footerEl = root.querySelector('.term-footer');
    const panes = { console: root.querySelector('.term-console'), params: root.querySelector('.term-params') };
    titleEl.textContent = name;
    root.querySelector('.term-prompt span').textContent = `${name} $`;

    let copyTimers = [];
    release.push(() => {
      for (const t of copyTimers) clearTimeout(t);
      copyTimers = [];
    });

    async function copyFeedback(btn, payload) {
      if (await copyText(payload)) return true;
      print('Copy failed. Check clipboard access.', 'err');
      btn.classList.remove('copied');
      btn.classList.add('copy-failed');
      copyTimers.push(setTimeout(() => btn.classList.remove('copy-failed'), 1800));
      return false;
    }

    function buildCopyPayload() {
      if (typeof copy === 'function') return String(copy(store));
      return JSON.stringify({
        changed: store.changed(),
        all: store.values(),
      }, null, 2);
    }

    async function handleCopyClick(btn) {
      const payload = buildCopyPayload();
      if (!await copyFeedback(btn, payload)) return;
      btn.classList.add('copied');
      btn.title = 'Copied defaults JSON';
      const timer = setTimeout(() => {
        btn.classList.remove('copied');
        btn.title = 'Copy current defaults as JSON';
      }, 1500);
      copyTimers.push(timer);
      print('copied config JSON to clipboard', 'dim');
    }

    const copyDefaultsBtn = el('button', 'term-copy-defaults term-copy-stable');
    copyDefaultsBtn.type = 'button';
    copyDefaultsBtn.setAttribute('aria-label', 'Copy current defaults as JSON');
    copyDefaultsBtn.title = 'Copy current defaults as JSON';
    copyDefaultsBtn.innerHTML = `<span class="term-copy-idle">${COPY_SVG}<span>copy defaults</span></span><span class="term-copy-done" aria-hidden="true">${CHECK_SVG}<span>copied</span></span>`;
    copyDefaultsBtn.addEventListener('click', () => { void handleCopyClick(copyDefaultsBtn); });

    function setSlotVisible(btn, visible) {
      btn.classList.toggle('is-visible', visible);
      btn.setAttribute('aria-hidden', String(!visible));
      btn.tabIndex = visible ? 0 : -1;
    }

    let savedDesign = Object.fromEntries([...store.byPath.keys()].map(p => [p, store.fileValue(p)]));
    let comparing = false;
    const stateEl = el('span', 'term-save-state');
    stateEl.setAttribute('role', 'status');
    const compareBtn = el('button', 'term-compare', 'Hold original');
    compareBtn.type = 'button';
    compareBtn.title = 'Hold to compare all (\\) · Shift for this group (Shift + \\)';
    function startCompare(groupOnly) {
      if (comparing || !root.classList.contains('open')) return;
      const paths = [...store.byPath].filter(([, c]) =>
        !groupOnly || (view === 'params' && active.has(c.group))).map(([path]) => path);
      if (!paths.length) return;
      comparing = true;
      store.compareOriginal(paths);
      syncGlobalModified();
    }
    function endCompare() {
      if (!comparing) return;
      store.compareOriginal();
      comparing = false;
      syncGlobalModified();
    }
    compareBtn.onpointerdown = e => {
      if (e.button !== 0) return;
      compareBtn.setPointerCapture(e.pointerId);
      startCompare(e.shiftKey);
    };
    compareBtn.onlostpointercapture = compareBtn.onpointercancel = compareBtn.onpointerup = endCompare;
    compareBtn.onkeydown = e => {
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); startCompare(e.shiftKey); }
    };
    compareBtn.onkeyup = compareBtn.onblur = endCompare;
    window.addEventListener('blur', endCompare);
    const keyUp = e => { if (e.code === 'Backslash' || e.key === '\\' || e.key === '|') endCompare(); };
    window.addEventListener('keyup', keyUp);
    release.push(() => {
      window.removeEventListener('blur', endCompare);
      window.removeEventListener('keyup', keyUp);
      endCompare();
    });

    footerEl.append(stateEl, compareBtn);
    if (typeof footer === 'string') footerEl.append(el('span', '', footer));
    else if (copy !== false) footerEl.append(copyDefaultsBtn);

    function syncGlobalModified() {
      const modified = Object.keys(store.changed()).length > 0;
      const values = store.values();
      const dirty = Object.keys(values).some(p => values[p] !== savedDesign[p]);
      const state = comparing ? 'Original' : dirty ? 'Unsaved' : modified ? 'Saved' : 'Original';
      if (stateEl.textContent !== state) stateEl.textContent = state;
      root.dataset.saveState = state.toLowerCase();
      setSlotVisible(resetAllBtn, modified);
      setSlotVisible(headResetAllBtn, modified);
      compareBtn.hidden = !modified;
      footerEl.hidden = footer === false || (!dirty && !modified && typeof footer !== 'string');
    }
    const handleResetAll = () => {
      store.reset();
      print('reset every control to its default', 'dim');
    };
    resetAllBtn.addEventListener('click', handleResetAll);
    headResetAllBtn.addEventListener('click', handleResetAll);

    if (trigger) {
      triggerBtn.hidden = false;
      triggerBtn.dataset.variant = trigger === 'corner' ? 'corner' : 'pill';
      triggerBtn.append(el('span', 'term-trigger-dot'), el('span', 'term-trigger-label', name));
      triggerBtn.addEventListener('click', () => toggle(true));
    }

    // Released after the pages, so a page can still save a value as it goes,
    // and registered before attach, which can throw from a listener.
    release.push(() => store.detach());

    function print(text, cls = '') {
      for (const line of String(text).split('\n')) log.append(el('div', `term-line ${cls}`, line || ' '));
      while (log.childElementCount > 400) log.firstChild.remove();
      log.scrollTop = log.scrollHeight;
    }

    function buildShareUrl() {
      const url = new URL(location.href);
      url.searchParams.set('knobs', JSON.stringify(store.changed()));
      return url.toString();
    }

    async function saveValues() {
      const values = store.changed();
      const sent = store.values();
      let response;
      try {
        response = await fetch('/__knobs/save', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ values }),
        });
      } catch (error) {
        print(String(error.message || error), 'err');
        return false;
      }
      if (response.status === 404) {
        print('save needs the knobs Vite plugin; use export', 'err');
        return false;
      }
      if (!response.ok) {
        let message = 'save failed';
        try {
          const body = await response.json();
          if (body && body.error) message = String(body.error);
        } catch { /* the failure was not JSON */ }
        print(message, 'err');
        return false;
      }
      const body = await response.json().catch(() => null);
      if (!/^application\/json\b/i.test(response.headers.get('content-type') || '')
          || body?.saved !== Object.keys(values).length) {
        print('Save unconfirmed. Check the knobs Vite plugin or use export.', 'err');
        return false;
      }
      savedDesign = sent;
      syncGlobalModified();
      print(`saved ${body.saved} values to ${body.file ?? 'knobs.values.json'}`);
      return true;
    }

    const pendingDownloads = new Map();
    const notesHandle = showNotes ? notesPage({ store, name, storageArea: storageAreaName }) : null;
    const presetsHandle = (showPresets || (presets && Object.keys(presets).length > 0))
      ? presetsPage({ store, name, presets: presets ?? {}, storageArea: storageAreaName, print })
      : null;

    function downloadFile(fileName) {
      const data = {
        app: name,
        version: 2,
        saved: new Date().toISOString(),
        values: store.changed(),
        all: store.values(),
        ...(notesHandle ? { decisions: notesHandle.record() } : {}),
        ...extras.get(),
      };
      const stamp = data.saved.slice(0, 16).replace(/[-:]/g, '').replace('T', '-');
      const safe = fileName ? String(fileName).replace(/[^\w.-]+/g, '-') : name;
      const file = `${safe}-${stamp}.json`;
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
      const link = el('a');
      link.href = url;
      link.download = file;
      shadow.append(link);
      link.click();
      link.remove();
      const timer = setTimeout(() => {
        pendingDownloads.delete(url);
        URL.revokeObjectURL(url);
      }, 1000);
      pendingDownloads.set(url, timer);
      print(`saved ${file}`);
    }

    // Build page list: performance (if enabled), custom project pages, then optional built-in pages.
    const allPages = [
      ...(showPerformance ? [performancePage({ stats })] : []),
      ...pages,
      ...(showChanges ? [changesPage({ store, saveValues, buildShareUrl: urlSync ? buildShareUrl : null, print })] : []),
      ...(showPresets && presetsHandle ? [presetsHandle.page] : []),
      ...(notesHandle ? [notesHandle.page] : []),
      ...(showDebug ? [debugPage()] : []),
      ...(showSettings ? [settingsPage({
        getState: () => ({ layout: activeLayoutName, theme: activeThemeName }),
        setLayout: next => setLayout(next),
        setTheme: next => setTheme(next),
        actions: {
          save: () => saveValues(),
          download: () => downloadFile(),
          load: () => fileInput.click(),
          resetAll: () => { store.reset(); print('reset every control to its default', 'dim'); },
        },
      })] : []),
    ];

    const mounted = [];
    for (const page of allPages) {
      const node = document.createElement('div');
      node.className = `term-page term-page-${page.name}`;
      body.append(node);
      panes[page.name] = node;
      const entry = { ...page, node, panel: page.mount(node) };
      mounted.push(entry);
      release.push(() => {
        try { entry.hide?.(); }
        finally { entry.destroy?.(); }
      });
    }

    if (storageAreaName) {
      store.attach(storageCall(storageAreaName), `${name}:values`);
    }

    if (urlSync) {
      try {
        const raw = new URLSearchParams(location.search).get('knobs');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
            if (!applyValues(store, parsed, { replace: true })) print('Invalid shared values', 'err');
          }
        }
      } catch { /* ignore malformed knobs query param */ }
      // Compare the actual design, so temporary reads during a hold never
      // add a query string to an unshared page with local edits.
      let lastUrl = buildShareUrl();
      release.push(store.subscribe(() => {
        const nextUrl = buildShareUrl();
        if (nextUrl === lastUrl) return;
        try { window.history.replaceState(window.history.state, '', nextUrl); lastUrl = nextUrl; } catch { /* ignore history errors */ }
      }));
    }

    const visibleGroups = () => store.groups.filter(group => !group.hidden);
    let active = new Set(visibleGroups()[0] ? [visibleGroups()[0].name] : []);
    if (storageAreaName) {
      try {
        const saved = JSON.parse(storageCall(storageAreaName, 'getItem', `${name}:groups`));
        const found = Array.isArray(saved) && saved.find(groupName => store.groups.some(group => group.name === groupName && !group.hidden));
        if (found) active = new Set([found]);
      } catch { /* a bad saved group is the same as none */ }
    }

    let view = (isHud || !showConsole)
      ? (visibleGroups().length ? 'params' : (mounted[0]?.name ?? (showConsole ? 'console' : 'params')))
      : 'console';
    if (initialTab) {
      if (initialTab === 'console' && showConsole) {
        view = 'console';
      } else if (mounted.some(p => p.name === initialTab)) {
        view = initialTab;
      } else if (visibleGroups().some(g => g.name === initialTab)) {
        view = 'params';
        active = new Set([initialTab]);
      }
    }

    const rows = new Map();
    const history = [];
    let historyIndex = 0;
    let focusTimer = 0;
    release.push(() => {
      clearTimeout(focusTimer);
      for (const [url, timer] of pendingDownloads) {
        clearTimeout(timer);
        URL.revokeObjectURL(url);
      }
      pendingDownloads.clear();
    });

    // --- HUD floating drag & position persistence --------------------------
    let pos = null;
    let drag = null;
    try {
      const savedPos = JSON.parse(storageCall('sessionStorage', 'getItem', `${name}:pos`));
      if (savedPos && typeof savedPos.x === 'number' && Number.isFinite(savedPos.x)
        && typeof savedPos.y === 'number' && Number.isFinite(savedPos.y)) {
        pos = { x: savedPos.x, y: savedPos.y };
      }
    } catch { /* ignore invalid saved position */ }

    function applyPos() {
      if (isHud && pos) {
        drawerEl.style.left = `${pos.x}px`;
        drawerEl.style.top = `${pos.y}px`;
        drawerEl.style.right = 'auto';
        drawerEl.style.bottom = 'auto';
        drawerEl.style.margin = '0';
      } else {
        drawerEl.style.left = '';
        drawerEl.style.top = '';
        drawerEl.style.right = '';
        drawerEl.style.bottom = '';
        drawerEl.style.margin = '';
      }
    }

    function clampCurrent() {
      if (!isHud || !pos || !root.classList.contains('open')) return;
      const rect = drawerEl.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const clamped = clampPanelPos(pos.x, pos.y, rect.width, rect.height);
      if (clamped.x !== pos.x || clamped.y !== pos.y) {
        pos = clamped;
        applyPos();
      }
    }

    titlebar.addEventListener('pointerdown', event => {
      if (!isHud || event.button !== 0) return;
      if (event.target.closest('button, input, select, option, label, a, textarea')) return;
      const rect = drawerEl.getBoundingClientRect();
      drag = {
        dx: event.clientX - rect.left,
        dy: event.clientY - rect.top,
        width: rect.width,
        height: rect.height,
      };
      pos = { x: Math.round(rect.left), y: Math.round(rect.top) };
      applyPos();
      drawerEl.classList.add('dragging');
      titlebar.setPointerCapture(event.pointerId);
    });
    titlebar.addEventListener('pointermove', event => {
      if (!drag) return;
      pos = clampPanelPos(event.clientX - drag.dx, event.clientY - drag.dy, drag.width, drag.height);
      applyPos();
    });
    const endDrag = event => {
      if (!drag) return;
      pos = clampPanelPos(event.clientX - drag.dx, event.clientY - drag.dy, drag.width, drag.height);
      drag = null;
      drawerEl.classList.remove('dragging');
      applyPos();
      storageCall('sessionStorage', 'setItem', `${name}:pos`, JSON.stringify(pos));
      if (titlebar.hasPointerCapture?.(event.pointerId)) {
        titlebar.releasePointerCapture(event.pointerId);
      }
    };
    titlebar.addEventListener('pointerup', endDrag);
    titlebar.addEventListener('pointercancel', endDrag);
    titlebar.addEventListener('dblclick', event => {
      if (!isHud || event.target.closest('button, input, select, option, label, a, textarea')) return;
      pos = null;
      applyPos();
      storageCall('sessionStorage', 'removeItem', `${name}:pos`);
    });
    window.addEventListener('resize', clampCurrent);
    release.push(() => window.removeEventListener('resize', clampCurrent));
    applyPos();

    // --- Live theme / layout switching -------------------------------------
    function onSchemeChange() {
      if (THEMES[activeThemeName]?.scheme !== 'auto') return;
      themeSpec = resolveTheme(activeThemeName);
      syncAttributes();
      restartViz();
    }
    lightMedia.addEventListener('change', onSchemeChange);
    release.push(() => lightMedia.removeEventListener('change', onSchemeChange));

    function setLayout(next) {
      if (!Object.hasOwn(LAYOUTS, next)) return;
      drawerEl.classList.add('no-anim');
      layoutSpec = LAYOUTS[next];
      activeLayoutName = layoutSpec.canonical;
      isHud = layoutSpec.layout === 'hud';
      isSide = layoutSpec.edge === 'left' || layoutSpec.edge === 'right';
      syncAttributes();
      syncGlobalModified();
      applyPos();
      if (isHud) clampCurrent();
      renderTabs();
      syncPreview();
      syncViz();
      void drawerEl.offsetHeight;
      drawerEl.classList.remove('no-anim');
    }

    function setTheme(next) {
      if (!Object.hasOwn(THEMES, next)) return;
      const prevTheme = themeSpec.theme;
      activeThemeName = THEMES[next].canonical;
      themeSpec = resolveTheme(next);
      isPlank = themeSpec.theme === 'plank';
      isDial = themeSpec.theme === 'dial';
      syncAttributes();
      if (prevTheme !== themeSpec.theme) renderVars();
      previewRefresh();
      restartViz();
    }

    function notify() {
      onFocus({ open: root.classList.contains('open'), groups: view === 'params' ? [...active] : [] });
    }

    function currentPage() {
      return mounted.find(page => page.name === view);
    }

    function showPane() {
      root.dataset.view = view;
      for (const [pane, node] of Object.entries(panes)) node.hidden = pane !== view;
      if (root.classList.contains('open')) currentPage()?.panel?.update?.();
    }

    function setView(next) {
      if (next !== view && root.classList.contains('open')) currentPage()?.hide?.();
      view = next;
      showPane();
      renderTabs();
      notify();
      if (root.classList.contains('open')) currentPage()?.show?.();
      if (view === 'console' && root.classList.contains('open')) input.focus({ preventScroll: true });
      syncPreview();
      syncViz();
    }

    function renderTabs() {
      const items = [];
      if (showConsole) {
        const consoleTab = el('button', `term-tab${view === 'console' ? ' active' : ''}`, isHud ? 'console' : name);
        consoleTab.type = 'button';
        consoleTab.dataset.tab = 'console';
        consoleTab.setAttribute('aria-pressed', String(view === 'console'));
        consoleTab.title = 'console: type help, or / for actions';
        consoleTab.onclick = () => setView('console');
        items.push(consoleTab);
      }
      for (const page of mounted) {
        const button = el('button', `term-tab${view === page.name ? ' active' : ''}`, page.label ?? page.name);
        button.type = 'button';
        button.dataset.tab = page.name;
        button.setAttribute('aria-pressed', String(view === page.name));
        button.title = page.about;
        button.onclick = () => setView(page.name);
        items.push(button);
      }
      for (const group of visibleGroups()) {
        const on = view === 'params' && active.has(group.name);
        const button = el('button', `term-tab${on ? ' active' : ''}`, group.label ?? group.name);
        button.type = 'button';
        button.dataset.tab = group.name;
        button.setAttribute('aria-pressed', String(on));
        button.title = group.about;
        button.onclick = () => {
          if (view !== 'params') {
            if (root.classList.contains('open')) currentPage()?.hide?.();
            view = 'params';
            showPane();
          }
          setActive(new Set([group.name]));
        };
        items.push(button);
      }
      tabs.replaceChildren(...items);
    }

    function setActive(next) {
      active = next;
      if (storageAreaName) {
        storageCall(storageAreaName, 'setItem', `${name}:groups`, JSON.stringify([...active]));
      }
      renderTabs();
      renderVars();
      notify();
      syncPreview();
      syncViz();
    }

    // --- Sticky per-tab preview header (pure, chromeless interactive stage) ---
    let previewKey = null;
    let previewZoom = 0;
    let previewCleanup = () => {};
    let previewRefresh = () => {};

    function getPreviewSpec(group) {
      if (!group) return null;
      return previews[group.name] ?? group.preview ?? null;
    }

    function destroyPreview() {
      previewCleanup();
      previewCleanup = () => {};
      previewRefresh = () => {};
      previewBox.replaceChildren();
      previewBox.hidden = true;
      panes.params.classList.remove('has-preview');
      previewKey = null;
    }

    function mountPreview(group, spec) {
      const zoomable = spec.zoom === true;
      const heightMode = spec.height ?? 'compact';

      previewBox.hidden = false;
      panes.params.classList.add('has-preview');

      const frame = el('div', 'term-preview-frame');
      const stage = el('div', `term-preview-stage${zoomable ? ' is-zoomable' : ''}${spec.flush ? ' is-flush' : ''}`);
      stage.dataset.height = heightMode;
      const stageContent = el('div', 'term-preview-content');
      stage.append(stageContent);

      function currentBackdrop() {
        const raw = typeof spec.backdrop === 'function' ? spec.backdrop(store) : spec.backdrop;
        return typeof raw === 'string' && raw ? raw : 'auto';
      }

      function resolvedBackdrop() {
        const bd = currentBackdrop();
        if (bd === 'auto') return root.dataset.scheme === 'light' ? 'light' : 'dark';
        return bd;
      }

      function syncFrameState() {
        const bd = currentBackdrop();
        frame.dataset.zoom = String(previewZoom);
        stage.dataset.zoom = String(previewZoom);
        stage.dataset.backdrop = bd;
        if (zoomable) {
          stage.title = previewZoom === 3 ? 'Click to reset preview size' : 'Click to zoom preview';
        }
      }

      let mountedHandle = null;

      function refreshContent() {
        syncFrameState();
        const state = { zoom: previewZoom, backdrop: resolvedBackdrop() };
        if (mountedHandle) {
          mountedHandle.update?.(store, state);
        } else if (typeof spec.render === 'function') {
          setNodeContent(stageContent, spec.render(store, state));
        }
      }

      function cycleZoom() {
        previewZoom = (previewZoom + 1) % 4;
        refreshContent();
      }

      if (zoomable) {
        stage.tabIndex = 0;
        stage.setAttribute('role', 'button');
        stage.setAttribute('aria-label', 'Zoom preview');
        stage.addEventListener('click', event => {
          if (event.target.closest('button, a, input, select, [data-interactive]')) return;
          cycleZoom();
        });
        stage.addEventListener('keydown', event => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            cycleZoom();
          }
        });
      }

      frame.append(stage);
      previewBox.replaceChildren(frame);
      syncFrameState();

      if (typeof spec.mount === 'function') {
        const initial = { zoom: previewZoom, backdrop: resolvedBackdrop() };
        const result = spec.mount(stageContent, store, initial);
        mountedHandle = typeof result === 'function' ? { update: result } : (result ?? {});
      }
      refreshContent();

      const stop = store.subscribe(refreshContent);
      previewRefresh = refreshContent;
      previewCleanup = () => {
        stop();
        mountedHandle?.destroy?.();
        mountedHandle = null;
      };
    }

    function syncPreview() {
      const group = view === 'params' ? store.groups.find(item => active.has(item.name)) : null;
      const open = root.classList.contains('open');
      const spec = open ? getPreviewSpec(group) : null;
      const next = spec ? group.name : null;
      if (next === previewKey) {
        if (next) previewRefresh();
        return;
      }
      destroyPreview();
      previewZoom = 0;
      if (!next) return;
      previewKey = next;
      mountPreview(group, spec);
    }
    release.push(() => destroyPreview());

    // The instrument side of a params tab: the project's picture, or what changed.
    // In HUD and side drawer modes, pictures stack vertically above controls and
    // the empty "nothing changed" panel is omitted.
    const wide = matchMedia('(min-width: 761px)');
    let vizKey = null;
    let vizRaf = 0;
    let stopViz = () => {};
    function destroyViz() {
      cancelAnimationFrame(vizRaf);
      vizRaf = 0;
      stopViz();
      stopViz = () => {};
      vizBox.replaceChildren();
      vizKey = null;
    }
    function restartViz() {
      if (!vizKey) return;
      destroyViz();
      syncViz();
    }
    function mountChanges(group) {
      const stop = store.subscribe((value, path) => {
        if (!path.startsWith(`${group.name}.`)) return;
        render();
      });
      function render() {
        const changed = group.controls.filter(control => !Object.is(store.control(control.path), control.default));
        if (!changed.length) {
          vizBox.textContent = 'nothing changed';
          return;
        }
        vizBox.replaceChildren(...changed.map(control => el(
          'div',
          'term-changes-line',
          `${control.key}  ${fmt(control, control.default)} → ${fmt(control, store.control(control.path))}`,
        )));
      }
      render();
      stopViz = () => stop();
    }
    function mountPicture(group) {
      const visual = visuals[group.name](vizBox);
      let last = 0;
      const loop = now => {
        vizRaf = requestAnimationFrame(loop);
        if (now - last < 66) return;
        last = now;
        visual.frame(now / 1000);
      };
      vizRaf = requestAnimationFrame(loop);
      stopViz = () => { visual.destroy?.(); };
    }
    function syncViz() {
      const group = view === 'params' ? store.groups.find(item => active.has(item.name)) : null;
      const open = root.classList.contains('open');
      const hasPreview = Boolean(open && getPreviewSpec(group));
      let next = null;
      if (isHud || isSide) {
        const showing = Boolean(open && group && visuals[group.name]);
        vizBox.hidden = !showing;
        panes.params.classList.toggle('has-viz', showing);
        next = showing ? `visual:${group.name}` : null;
      } else {
        if (hasPreview && !visuals[group.name]) {
          vizBox.hidden = true;
          next = null;
        } else {
          vizBox.hidden = false;
          const showing = Boolean(open && group && wide.matches);
          next = !showing ? null : visuals[group.name] ? `visual:${group.name}` : `panel:${group.name}`;
        }
      }
      if (next === vizKey) return;
      destroyViz();
      if (!next) return;
      vizKey = next;
      if (next.startsWith('visual:')) mountPicture(group);
      else mountChanges(group);
    }
    wide.addEventListener('change', syncViz);
    release.push(() => {
      wide.removeEventListener('change', syncViz);
      destroyViz();
    });

    const rowCleanups = [];
    let dynamicSyncers = [];
    function clearRowCleanups() {
      while (rowCleanups.length) {
        try { rowCleanups.pop()(); } catch { /* ignore */ }
      }
      dynamicSyncers = [];
    }
    release.push(() => clearRowCleanups());

    function fmtDisplay(control, value) {
      if (typeof control.format === 'function') return String(control.format(value, store));
      if (control.type === 'toggle') {
        const labels = control.labels;
        if (Array.isArray(labels) && labels.length === 2) return value ? labels[1] : labels[0];
        return value ? 'on' : 'off';
      }
      if (typeof value !== 'number') return String(value);
      const base = formatNumber(control.step, value);
      return control.unit ? `${base}${control.unit}` : base;
    }

    function syncDynamics() {
      for (const fn of dynamicSyncers) fn();
    }

    function renderVars() {
      clearRowCleanups();
      rows.clear();
      const groups = store.groups.filter(group => active.has(group.name));
      if (!groups.length) { varsBox.replaceChildren(el('div', 'term-empty', 'click a tab above')); return; }
      varsBox.replaceChildren(...groups.flatMap(group => (group.items ?? group.controls).map(makeItem)));
      syncDynamics();
    }

    function makeReset(control) {
      const btn = el('button', 'term-reset');
      btn.type = 'button';
      btn.setAttribute('aria-label', `Reset ${control.path}`);
      btn.title = 'Reset';
      btn.setAttribute('aria-hidden', 'true');
      btn.tabIndex = -1;
      if (isPlank || isDial) btn.innerHTML = RESET_SVG;
      else btn.textContent = 'Reset';
      btn.onclick = () => {
        store.reset([control.path]);
        print(`reset ${control.path}`, 'dim');
      };
      return btn;
    }

    function makeActionIconBtn(action, fallbackLabel = 'Run action') {
      const btn = el('button', 'term-action-icon');
      btn.type = 'button';
      const label = action.label ?? fallbackLabel;
      btn.setAttribute('aria-label', label);
      btn.title = label;
      if (!action.icon || action.icon === 'replay') btn.innerHTML = REPLAY_SVG;
      else if (action.icon === 'reset') btn.innerHTML = RESET_SVG;
      else btn.innerHTML = action.icon;
      btn.onclick = () => action.run?.(store);
      return btn;
    }

    function makeGroupResetBtn(paths, label = 'Reset section') {
      const btn = el('button', 'term-action-icon term-sub-reset');
      btn.type = 'button';
      btn.setAttribute('aria-label', label);
      btn.title = label;
      btn.setAttribute('aria-hidden', 'true');
      btn.tabIndex = -1;
      btn.innerHTML = RESET_SVG;
      btn.onclick = () => {
        const valid = paths.filter(p => store.byPath.has(p));
        if (valid.length) {
          store.reset(valid);
          print(`reset ${valid.join(', ')}`, 'dim');
        }
      };
      return btn;
    }

    function bindWhen(node, item) {
      if (typeof item.when !== 'function') return;
      const sync = () => {
        node.hidden = !item.when(path => store.control(path));
      };
      dynamicSyncers.push(sync);
    }

    function makeItem(item) {
      if (item.type === 'section') {
        const node = el('div', 'term-section-head');
        const left = el('div', 'term-meta');
        left.append(el('span', 'term-section-label', item.label));
        if (item.action) left.append(makeActionIconBtn(item.action, `Replay ${item.label}`));
        if (Array.isArray(item.resetPaths) && item.resetPaths.length) {
          const resetBtn = makeGroupResetBtn(item.resetPaths, `Reset ${item.label}`);
          left.append(resetBtn);
          dynamicSyncers.push(() => {
            const mod = item.resetPaths.some(p => store.byPath.has(p) && !Object.is(store.control(p), store.byPath.get(p).default));
            setSlotVisible(resetBtn, mod);
          });
        }
        node.append(left);
        bindWhen(node, item);
        return node;
      }

      if (item.type === 'readout') {
        const copyable = Boolean(item.copy);
        const node = el(copyable ? 'button' : 'div', `term-readout${copyable ? ' is-copyable' : ''}`);
        if (copyable) {
          node.type = 'button';
          node.title = `Copy ${item.label}`;
        }
        const left = el('div', 'term-readout-left');
        let swatchEl = null;
        if (typeof item.swatch === 'function') {
          swatchEl = el('span', 'term-readout-swatch');
          swatchEl.setAttribute('aria-hidden', 'true');
          left.append(swatchEl);
        }
        left.append(el('span', 'term-readout-label', item.label));
        const right = el('div', 'term-readout-right');
        const valEl = el('span', 'term-readout-val');
        right.append(valEl);
        let copyIcon = null;
        if (copyable) {
          copyIcon = el('span', 'term-readout-copy term-copy-stable');
          copyIcon.innerHTML = `<span class="term-copy-idle">${COPY_SVG}</span><span class="term-copy-done" aria-hidden="true">${CHECK_SVG}</span>`;
          right.append(copyIcon);
        }
        node.append(left, right);
        const get = path => store.control(path);
        if (copyable) {
          node.onclick = async () => {
            const payload = typeof item.copy === 'function' ? String(item.copy(get)) : String(item.value(get));
            if (!await copyFeedback(node, payload)) return;
            copyIcon.classList.add('copied');
            node.classList.add('copied');
            const t = setTimeout(() => {
              copyIcon.classList.remove('copied');
              node.classList.remove('copied');
            }, 1500);
            copyTimers.push(t);
          };
        }
        const sync = () => {
          if (swatchEl) swatchEl.style.backgroundColor = String(item.swatch(get));
          valEl.textContent = String(item.value(get));
        };
        dynamicSyncers.push(sync);
        bindWhen(node, item);
        return node;
      }

      if (item.type === 'actions') {
        const node = el('div', 'term-row term-row-stack term-actions-row');
        node.setAttribute('role', 'listitem');
        if (item.label) {
          const head = el('div', 'term-meta');
          head.append(el('span', 'term-key', item.label));
          if (typeof item.reset === 'function') {
            head.append(makeActionIconBtn({ icon: 'reset', label: item.resetLabel ?? `Reset ${item.label}`, run: item.reset }));
          }
          node.append(head);
        }
        const group = el('div', 'term-action-chips');
        group.setAttribute('role', 'group');
        group.setAttribute('aria-label', item.label || 'Actions');
        for (const spec of item.buttons ?? []) {
          const btn = el('button', 'term-action-chip');
          btn.type = 'button';
          if (spec.about) btn.title = spec.about;
          if (typeof spec.copy === 'function') {
            const copiedLabel = spec.copiedLabel ?? 'Copied';
            btn.classList.add('term-copy-stable');
            btn.innerHTML = `<span class="term-copy-idle">${COPY_SVG}<span>${spec.label}</span></span><span class="term-copy-done" aria-hidden="true">${CHECK_SVG}<span>${copiedLabel}</span></span>`;
            if (!spec.about) btn.title = `Copy ${spec.label}`;
            btn.onclick = async () => {
              if (!await copyFeedback(btn, String(spec.copy(store)))) return;
              btn.classList.add('copied');
              const t = setTimeout(() => {
                btn.classList.remove('copied');
              }, 1500);
              copyTimers.push(t);
            };
          } else {
            btn.textContent = spec.label;
            btn.onclick = () => spec.run?.(store);
          }
          group.append(btn);
        }
        node.append(group);
        bindWhen(node, item);
        return node;
      }

      if (item.type === 'presets') {
        const node = el('div', 'term-row term-row-inline term-presets-row');
        node.setAttribute('role', 'listitem');
        const meta = el('div', 'term-meta');
        meta.append(el('span', 'term-key', item.label));
        const resetPaths = item.resetPaths ?? [...new Set((item.options ?? []).flatMap(o => Object.keys(o.values ?? {})))];
        const resetBtn = resetPaths.length ? makeGroupResetBtn(resetPaths, `Reset ${item.label}`) : null;
        if (resetBtn) meta.append(resetBtn);
        const group = el('div', 'term-pills');
        group.setAttribute('role', 'group');
        group.setAttribute('aria-label', item.label);
        const btns = (item.options ?? []).map(opt => {
          const btn = el('button', 'term-pill', opt.label);
          btn.type = 'button';
          btn.onclick = () => {
            if (!applyValues(store, opt.values ?? {})) return print('Invalid preset', 'err');
            print(`preset ${opt.id}`, 'dim');
          };
          group.append(btn);
          return { btn, opt };
        });
        node.append(meta, group);
        dynamicSyncers.push(() => {
          for (const { btn, opt } of btns) {
            const entries = Object.entries(opt.values ?? {}).filter(([p]) => store.byPath.has(p));
            const activeOpt = entries.length > 0 && entries.every(([p, v]) => Object.is(store.control(p), v));
            btn.classList.toggle('active', activeOpt);
            btn.setAttribute('aria-pressed', String(activeOpt));
          }
          if (resetBtn) {
            const mod = resetPaths.some(p => store.byPath.has(p) && !Object.is(store.control(p), store.byPath.get(p).default));
            setSlotVisible(resetBtn, mod);
          }
        });
        bindWhen(node, item);
        return node;
      }

      return makeRow(item);
    }

    function applySelectOption(control, opt) {
      if (!applyValues(store, { ...opt.preset, [control.path]: opt.value })) {
        update(control.path);
        return print('Invalid option preset', 'err');
      }
      print(`${control.path} = ${opt.value}`, 'dim');
    }

    function makeRow(control) {
      const row = el('div', 'term-row');
      row.dataset.path = control.path;
      row.dataset.type = control.type;
      row.setAttribute('role', 'listitem');
      if (control.about) row.title = control.about;
      const label = el('span', 'term-key', control.label ?? control.key);
      label.addEventListener('dblclick', () => { store.reset([control.path]); print(`reset ${control.path}`, 'dim'); });
      bindWhen(row, control);

      const actionBtn = control.action ? makeActionIconBtn(control.action, `Replay ${control.label ?? control.key}`) : null;

      if (control.type === 'toggle') {
        const [offLabel, onLabel] = Array.isArray(control.labels) && control.labels.length === 2
          ? control.labels
          : ['Off', 'On'];
        if (isPlank || isDial) {
          row.classList.add('term-row-inline');
          const group = el('div', 'term-pills');
          group.setAttribute('role', 'group');
          group.setAttribute('aria-label', control.path);
          const pills = [
            { value: 0, label: offLabel },
            { value: 1, label: onLabel },
          ].map(opt => {
            const btn = el('button', 'term-pill', opt.label);
            btn.type = 'button';
            btn.dataset.value = String(opt.value);
            btn.onclick = () => {
              store.set(control.path, opt.value);
              print(`${control.path} = ${fmt(control, store.control(control.path))}`, 'dim');
            };
            group.append(btn);
            return { btn, value: opt.value };
          });
          const meta = el('div', 'term-meta');
          meta.append(label, ...(actionBtn ? [actionBtn] : []), makeReset(control));
          row.append(meta, group, el('span', 'term-about', control.about));
          rows.set(control.path, { row, pills, control });
          update(control.path);
          return row;
        }
        const button = el('button', 'term-toggle');
        button.type = 'button';
        button.setAttribute('aria-label', control.path);
        button.onclick = () => {
          store.set(control.path, store.control(control.path) ? 0 : 1);
          print(`${control.path} = ${fmt(control, store.control(control.path))}`, 'dim');
        };
        row.append(label, button, el('span', 'term-value'), el('span', 'term-about', control.about));
        rows.set(control.path, { row, toggle: button, control });
        update(control.path);
        return row;
      }

      if (control.type === 'select') {
        const optionItems = control.optionItems ?? control.options.map(v => ({ value: v, label: v }));
        const hasGroups = optionItems.some(o => o.group);
        const hasSwatches = optionItems.some(o => o.swatch);
        const hasIcons = optionItems.some(o => o.icon);
        const mode = control.display && control.display !== 'auto'
          ? control.display
          : hasSwatches ? 'swatches'
          : hasIcons ? 'grid'
          : hasGroups ? 'dropdown'
          : ((isPlank || isDial) && usePills(optionItems.map(o => o.label))) ? 'pills'
          : 'native';

        if (mode === 'swatches') {
          row.classList.add('term-row-stack');
          const head = el('div', 'term-meta');
          head.append(label, ...(actionBtn ? [actionBtn] : []), makeReset(control));
          const group = el('div', 'term-swatches');
          group.setAttribute('role', 'group');
          group.setAttribute('aria-label', control.path);
          const pills = optionItems.map(opt => {
            const btn = el('button', 'term-swatch-pill');
            btn.type = 'button';
            btn.dataset.value = opt.value;
            const dot = el('span', 'term-swatch-dot');
            dot.setAttribute('aria-hidden', 'true');
            if (Array.isArray(opt.swatch)) {
              dot.style.backgroundColor = opt.swatch[0];
              dot.style.boxShadow = `inset 0 0 0 1.5px ${opt.swatch[1]}`;
            } else if (typeof opt.swatch === 'string') {
              dot.style.backgroundColor = opt.swatch;
            }
            btn.append(dot, el('span', '', opt.label));
            btn.onclick = () => applySelectOption(control, opt);
            group.append(btn);
            return { btn, value: opt.value };
          });
          row.append(head, group, el('span', 'term-about', control.about));
          rows.set(control.path, { row, pills, control });
          update(control.path);
          return row;
        }

        if (mode === 'grid') {
          row.classList.add('term-row-stack');
          const head = el('div', 'term-row-head');
          const meta = el('div', 'term-meta');
          meta.append(label, ...(actionBtn ? [actionBtn] : []), makeReset(control));
          const activeVal = el('span', 'term-value');
          head.append(meta, activeVal);
          const grid = el('div', 'term-grid');
          grid.setAttribute('role', 'group');
          grid.setAttribute('aria-label', control.path);
          if (control.columns) grid.style.setProperty('--grid-cols', String(control.columns));
          const pills = optionItems.map(opt => {
            const btn = el('button', 'term-grid-btn');
            btn.type = 'button';
            btn.dataset.value = opt.value;
            if (opt.icon) {
              const iconWrap = el('span', 'term-grid-icon');
              iconWrap.setAttribute('aria-hidden', 'true');
              iconWrap.innerHTML = opt.icon;
              btn.append(iconWrap);
            }
            btn.append(el('span', '', opt.label));
            btn.onclick = () => applySelectOption(control, opt);
            grid.append(btn);
            return { btn, value: opt.value, label: opt.label };
          });
          row.append(head, grid, el('span', 'term-about', control.about));
          rows.set(control.path, { row, pills, value: activeVal, optionItems, control });
          update(control.path);
          return row;
        }

        if (mode === 'strip') {
          row.classList.add('term-row-stack');
          const head = el('div', 'term-meta');
          head.append(label, ...(actionBtn ? [actionBtn] : []), makeReset(control));
          const strip = el('div', 'term-strip');
          strip.setAttribute('role', 'group');
          strip.setAttribute('aria-label', control.path);
          const pills = optionItems.map(opt => {
            const btn = el('button', 'term-strip-btn', opt.label);
            btn.type = 'button';
            btn.dataset.value = opt.value;
            btn.onclick = () => applySelectOption(control, opt);
            strip.append(btn);
            return { btn, value: opt.value };
          });
          row.append(head, strip, el('span', 'term-about', control.about));
          rows.set(control.path, { row, pills, control });
          update(control.path);
          return row;
        }

        if (mode === 'dropdown') {
          row.classList.add('term-row-stack');
          const head = el('div', 'term-meta');
          head.append(label, ...(actionBtn ? [actionBtn] : []), makeReset(control));
          const wrap = el('div', 'term-dropdown');
          const triggerEl = el('button', 'term-dropdown-btn');
          triggerEl.type = 'button';
          triggerEl.setAttribute('aria-haspopup', 'listbox');
          triggerEl.setAttribute('aria-expanded', 'false');
          triggerEl.setAttribute('aria-label', control.path);
          const triggerLabel = el('span', 'term-dropdown-label');
          triggerEl.append(triggerLabel);
          triggerEl.insertAdjacentHTML('beforeend', CHEVRON_SVG);

          const menu = el('div', 'term-dropdown-menu');
          menu.setAttribute('role', 'listbox');
          menu.setAttribute('aria-label', control.label ?? control.key);
          menu.hidden = true;

          const groupsOrder = [];
          const byGroup = new Map();
          for (const opt of optionItems) {
            const g = opt.group ?? '';
            if (!byGroup.has(g)) {
              groupsOrder.push(g);
              byGroup.set(g, []);
            }
            byGroup.get(g).push(opt);
          }

          const optButtons = [];
          groupsOrder.forEach((groupName, gIdx) => {
            const sec = el('div', `term-dropdown-sec${gIdx > 0 ? ' divided' : ''}`);
            if (groupName) sec.append(el('div', 'term-dropdown-group', groupName));
            const list = el('div', 'term-dropdown-list');
            for (const opt of byGroup.get(groupName)) {
              const btn = el('button', 'term-dropdown-opt');
              btn.type = 'button';
              btn.setAttribute('role', 'option');
              btn.dataset.value = opt.value;
              const txt = el('span', 'term-dropdown-opt-text', opt.label);
              const chk = el('span', 'term-dropdown-check');
              chk.innerHTML = CHECK_SVG;
              btn.append(txt, chk);
              btn.onclick = () => {
                applySelectOption(control, opt);
                setOpen(false);
                triggerEl.focus();
              };
              list.append(btn);
              optButtons.push({ btn, value: opt.value, label: opt.label });
            }
            sec.append(list);
            menu.append(sec);
          });

          let menuOpen = false;
          const onDocPointerDown = e => {
            if (!e.composedPath().includes(wrap)) setOpen(false);
          };
          const onDocKeyDown = e => {
            if (!menuOpen) return;
            if (e.key === 'Escape') {
              e.preventDefault();
              e.stopPropagation();
              setOpen(false);
              triggerEl.focus();
            } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault();
              e.stopPropagation();
              const cur = store.control(control.path);
              const idx = optionItems.findIndex(o => o.value === cur);
              const dir = e.key === 'ArrowDown' ? 1 : -1;
              const nextOpt = optionItems[(idx + dir + optionItems.length) % optionItems.length];
              applySelectOption(control, nextOpt);
              const activeEl = menu.querySelector('[aria-selected="true"]');
              activeEl?.scrollIntoView({ block: 'nearest' });
            } else if (e.key === 'Enter') {
              e.preventDefault();
              e.stopPropagation();
              setOpen(false);
              triggerEl.focus();
            }
          };
          function setOpen(next) {
            if (menuOpen === next) return;
            menuOpen = next;
            menu.hidden = !menuOpen;
            wrap.classList.toggle('open', menuOpen);
            triggerEl.setAttribute('aria-expanded', String(menuOpen));
            if (menuOpen) {
              document.addEventListener('pointerdown', onDocPointerDown, true);
              window.addEventListener('keydown', onDocKeyDown, true);
              requestAnimationFrame(() => {
                menu.scrollIntoView({ block: 'nearest' });
                menu.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
              });
            } else {
              document.removeEventListener('pointerdown', onDocPointerDown, true);
              window.removeEventListener('keydown', onDocKeyDown, true);
            }
          }
          triggerEl.onclick = () => setOpen(!menuOpen);
          rowCleanups.push(() => setOpen(false));

          wrap.append(triggerEl, menu);
          row.append(head, wrap, el('span', 'term-about', control.about));
          rows.set(control.path, { row, dropdown: { triggerLabel, optButtons }, control });
          update(control.path);
          return row;
        }

        if (mode === 'pills') {
          row.classList.add('term-row-inline');
          const group = el('div', 'term-pills');
          group.setAttribute('role', 'group');
          group.setAttribute('aria-label', control.path);
          const pills = optionItems.map(opt => {
            const btn = el('button', 'term-pill', opt.label);
            btn.type = 'button';
            btn.dataset.value = opt.value;
            btn.onclick = () => applySelectOption(control, opt);
            group.append(btn);
            return { btn, value: opt.value };
          });
          const meta = el('div', 'term-meta');
          meta.append(label, ...(actionBtn ? [actionBtn] : []), makeReset(control));
          row.append(meta, group, el('span', 'term-about', control.about));
          rows.set(control.path, { row, pills, control });
          update(control.path);
          return row;
        }
      }

      if (control.type === 'select' || control.type === 'text' || control.type === 'color') {
        const field = document.createElement(control.type === 'select' ? 'select' : 'input');
        if (control.type !== 'select') field.type = control.type === 'color' ? 'color' : 'text';
        field.setAttribute('aria-label', control.path);
        if (control.type === 'select') {
          const optionItems = control.optionItems ?? control.options.map(v => ({ value: v, label: v }));
          for (const opt of optionItems) {
            const node = el('option', '', opt.label);
            node.value = opt.value;
            field.append(node);
          }
        }
        if (control.type === 'select') {
          field.addEventListener('change', () => applySelectOption(control, control.optionItems[field.selectedIndex]));
        } else {
          field.addEventListener('input', () => store.set(control.path, field.value));
          field.addEventListener('change', () => store.set(control.path, field.value));
        }
        const value = el('span', 'term-value');
        if (isDial) {
          row.classList.add('term-row-inline', `term-row-${control.type}`);
          const meta = el('div', 'term-meta');
          meta.append(label, ...(actionBtn ? [actionBtn] : []), makeReset(control));
          if (control.type === 'color') {
            const colorControl = el('label', 'term-color-control');
            colorControl.append(field, value);
            row.append(meta, colorControl, el('span', 'term-about', control.about));
          } else if (control.type === 'select') {
            const wrap = el('div', 'term-select-wrap');
            wrap.append(field);
            wrap.insertAdjacentHTML('beforeend', CHEVRON_SVG);
            row.append(meta, wrap, value, el('span', 'term-about', control.about));
          } else {
            row.append(meta, field, value, el('span', 'term-about', control.about));
          }
        } else if (isPlank) {
          if (control.type === 'color') {
            row.classList.add('term-row-inline');
            const meta = el('div', 'term-meta');
            meta.append(label, ...(actionBtn ? [actionBtn] : []), makeReset(control));
            const colorControl = el('label', 'term-color-control');
            colorControl.append(field, value);
            row.append(meta, colorControl, el('span', 'term-about', control.about));
          } else {
            row.classList.add('term-row-stack');
            const head = el('div', 'term-meta');
            head.append(label, ...(actionBtn ? [actionBtn] : []), makeReset(control));
            if (control.type === 'select') {
              const wrap = el('div', 'term-select-wrap');
              wrap.append(field);
              wrap.insertAdjacentHTML('beforeend', CHEVRON_SVG);
              row.append(head, wrap, value, el('span', 'term-about', control.about));
            } else {
              row.append(head, field, value, el('span', 'term-about', control.about));
            }
          }
        } else {
          row.append(label, field, value, el('span', 'term-about', control.about));
        }
        rows.set(control.path, { row, field, value, control });
        update(control.path);
        return row;
      }

      if (control.type === 'number' && Array.isArray(control.presets) && control.presets.length > 0) {
        row.classList.add('term-row-stack');
        const head = el('div', 'term-meta');
        head.append(label, ...(actionBtn ? [actionBtn] : []), makeReset(control));
        const strip = el('div', 'term-strip');
        strip.setAttribute('role', 'group');
        strip.setAttribute('aria-label', control.path);
        const pills = control.presets.map(rawPreset => {
          const val = typeof rawPreset === 'number' ? rawPreset : rawPreset.value;
          const txt = typeof rawPreset === 'number' ? fmtDisplay(control, val) : (rawPreset.label ?? fmtDisplay(control, val));
          const btn = el('button', 'term-strip-btn', txt);
          btn.type = 'button';
          btn.dataset.value = String(val);
          btn.onclick = () => {
            store.set(control.path, val);
            print(`${control.path} = ${fmt(control, store.control(control.path))}`, 'dim');
          };
          strip.append(btn);
          return { btn, value: val };
        });
        row.append(head, strip, el('span', 'term-about', control.about));
        rows.set(control.path, { row, pills, control });
        update(control.path);
        return row;
      }

      if (isDial) {
        row.classList.add('term-row-stack', 'term-row-dial-slider');
        const slider = el('div', 'term-dial-slider');
        slider.tabIndex = 0;
        slider.setAttribute('role', 'slider');
        slider.setAttribute('aria-label', control.path);
        slider.setAttribute('aria-valuemin', String(control.min));
        slider.setAttribute('aria-valuemax', String(control.max));

        const hashmarks = el('div', 'term-dial-hashmarks');
        hashmarks.setAttribute('aria-hidden', 'true');
        for (let i = 1; i <= 9; i++) {
          const mark = el('span', 'term-dial-hashmark');
          mark.style.left = `${i * 10}%`;
          hashmarks.append(mark);
        }

        const fill = el('div', 'term-dial-fill');
        const handle = el('div', 'term-dial-handle');
        handle.setAttribute('aria-hidden', 'true');

        const meta = el('div', 'term-meta term-dial-meta');
        meta.append(label, ...(actionBtn ? [actionBtn] : []), makeReset(control));

        const value = el('span', 'term-value term-dial-value');
        value.title = 'Click or press Enter to edit value';
        const numInput = el('input', 'term-dial-input');
        numInput.type = 'text';
        numInput.inputMode = 'decimal';
        numInput.setAttribute('aria-label', `Edit ${control.path}`);
        numInput.hidden = true;

        slider.append(hashmarks, fill, handle, meta, value, numInput);
        row.append(slider);

        let stopBtns = null;
        if (Array.isArray(control.stops) && control.stops.length > 0) {
          const stopsEl = el('div', 'term-stops');
          stopsEl.style.setProperty('--stop-cols', String(control.stops.length));
          stopBtns = control.stops.map((rawStop, idx) => {
            const val = typeof rawStop === 'string' ? (control.min + idx * control.step) : rawStop.value;
            const txt = typeof rawStop === 'string' ? rawStop : rawStop.label;
            const btn = el('button', 'term-stop-btn', txt);
            btn.type = 'button';
            btn.onclick = () => {
              store.set(control.path, val);
              print(`set ${control.path} ${fmt(control, store.control(control.path))}`, 'dim');
            };
            stopsEl.append(btn);
            return { btn, value: val };
          });
          row.append(stopsEl);
        }
        row.append(el('span', 'term-about', control.about));

        let editing = false;
        const startEdit = () => {
          if (editing) return;
          editing = true;
          numInput.value = fmt(control, store.control(control.path));
          value.hidden = true;
          numInput.hidden = false;
          numInput.focus();
          numInput.select();
        };
        const finishEdit = commit => {
          if (!editing) return;
          editing = false;
          if (commit) {
            const parsed = Number(numInput.value.trim());
            if (numInput.value.trim() !== '' && Number.isFinite(parsed)) {
              store.set(control.path, parsed);
              print(`set ${control.path} ${fmt(control, store.control(control.path))}`, 'dim');
            }
          }
          numInput.hidden = true;
          value.hidden = false;
        };
        value.addEventListener('click', event => {
          event.stopPropagation();
          startEdit();
        });
        numInput.addEventListener('pointerdown', event => event.stopPropagation());
        numInput.addEventListener('keydown', event => {
          event.stopPropagation();
          if (event.key === 'Enter') {
            event.preventDefault();
            finishEdit(true);
            slider.focus();
          } else if (event.key === 'Escape') {
            event.preventDefault();
            finishEdit(false);
            slider.focus();
          }
        });
        numInput.addEventListener('blur', () => finishEdit(true));

        const fromPointer = event => {
          const rect = slider.getBoundingClientRect();
          if (rect.width <= 0) return;
          const t = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
          store.set(control.path, control.min + t * (control.max - control.min));
        };
        slider.addEventListener('pointerdown', event => {
          if (editing || event.button !== 0) return;
          if (event.target.closest('button, input, .term-dial-value')) return;
          slider.setPointerCapture(event.pointerId);
          slider.classList.add('is-active');
          fromPointer(event);
          slider.focus();
          const move = e => fromPointer(e);
          const up = () => {
            slider.classList.remove('is-active');
            slider.removeEventListener('pointermove', move);
            slider.removeEventListener('pointerup', up);
            slider.removeEventListener('pointercancel', up);
            print(`set ${control.path} ${fmt(control, store.control(control.path))}`, 'dim');
          };
          slider.addEventListener('pointermove', move);
          slider.addEventListener('pointerup', up);
          slider.addEventListener('pointercancel', up);
        });
        slider.addEventListener('keydown', event => {
          if (editing) return;
          if (event.key === 'Enter') {
            event.preventDefault();
            startEdit();
            return;
          }
          const big = event.shiftKey ? 10 : 1;
          const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
          if (step) {
            event.preventDefault();
            store.set(control.path, store.control(control.path) + step * control.step * big);
          } else if (event.key === 'Home') {
            event.preventDefault();
            store.set(control.path, control.min);
          } else if (event.key === 'End') {
            event.preventDefault();
            store.set(control.path, control.max);
          } else if (event.key === 'Backspace' || event.key === 'Delete') {
            event.preventDefault();
            store.reset([control.path]);
          }
        });

        rows.set(control.path, { row, dialSlider: { slider, fill, handle }, value, stopBtns, control });
        update(control.path);
        return row;
      }

      if (isPlank) {
        const range = el('input', 'term-range');
        range.type = 'range';
        range.min = String(control.min);
        range.max = String(control.max);
        range.step = String(control.step);
        range.setAttribute('aria-label', control.path);
        const value = el('span', 'term-value');
        row.classList.add('term-row-stack', 'term-row-slider');
        const head = el('div', 'term-row-head');
        const meta = el('div', 'term-meta');
        meta.append(label, ...(actionBtn ? [actionBtn] : []), makeReset(control));
        head.append(meta, value);
        row.append(head, range);

        let stopBtns = null;
        if (Array.isArray(control.stops) && control.stops.length > 0) {
          const stopsEl = el('div', 'term-stops');
          stopsEl.style.setProperty('--stop-cols', String(control.stops.length));
          stopBtns = control.stops.map((rawStop, idx) => {
            const val = typeof rawStop === 'string' ? (control.min + idx * control.step) : rawStop.value;
            const txt = typeof rawStop === 'string' ? rawStop : rawStop.label;
            const btn = el('button', 'term-stop-btn', txt);
            btn.type = 'button';
            btn.onclick = () => {
              store.set(control.path, val);
              print(`set ${control.path} ${fmt(control, store.control(control.path))}`, 'dim');
            };
            stopsEl.append(btn);
            return { btn, value: val };
          });
          row.append(stopsEl);
        }
        row.append(el('span', 'term-about', control.about));

        rows.set(control.path, { row, range, value, stopBtns, control });
        update(control.path);
        range.addEventListener('input', () => {
          store.set(control.path, Number(range.value));
        });
        range.addEventListener('change', () => {
          store.set(control.path, Number(range.value));
          print(`set ${control.path} ${fmt(control, store.control(control.path))}`, 'dim');
        });
        range.addEventListener('keydown', event => {
          if (event.key === 'Backspace' || event.key === 'Delete') {
            event.preventDefault();
            store.reset([control.path]);
          }
        });
        return row;
      }

      const slider = el('span', 'term-bar');
      const fill = el('span', 'term-fill');
      slider.append(fill);
      slider.tabIndex = 0;
      slider.setAttribute('role', 'slider');
      slider.setAttribute('aria-label', control.path);
      slider.setAttribute('aria-valuemin', String(control.min));
      slider.setAttribute('aria-valuemax', String(control.max));
      const value = el('span', 'term-value');
      row.append(label, slider, value);

      let stopBtns = null;
      if (Array.isArray(control.stops) && control.stops.length > 0) {
        const stopsEl = el('div', 'term-stops');
        stopsEl.style.setProperty('--stop-cols', String(control.stops.length));
        stopBtns = control.stops.map((rawStop, idx) => {
          const val = typeof rawStop === 'string' ? (control.min + idx * control.step) : rawStop.value;
          const txt = typeof rawStop === 'string' ? rawStop : rawStop.label;
          const btn = el('button', 'term-stop-btn', txt);
          btn.type = 'button';
          btn.onclick = () => {
            store.set(control.path, val);
            print(`set ${control.path} ${fmt(control, store.control(control.path))}`, 'dim');
          };
          stopsEl.append(btn);
          return { btn, value: val };
        });
        row.append(stopsEl);
      }
      row.append(el('span', 'term-about', control.about));

      rows.set(control.path, { row, slider, value, stopBtns, control });
      update(control.path);
      const fromPointer = event => {
        const rect = slider.getBoundingClientRect();
        const t = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
        store.set(control.path, control.min + t * (control.max - control.min));
      };
      slider.addEventListener('pointerdown', event => {
        slider.setPointerCapture(event.pointerId);
        fromPointer(event);
        slider.focus();
        const move = e => fromPointer(e);
        const up = () => {
          slider.removeEventListener('pointermove', move);
          slider.removeEventListener('pointerup', up);
          print(`set ${control.path} ${fmt(control, store.control(control.path))}`, 'dim');
        };
        slider.addEventListener('pointermove', move);
        slider.addEventListener('pointerup', up);
      });
      slider.addEventListener('keydown', event => {
        const big = event.shiftKey ? 10 : 1;
        const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
        if (step) { event.preventDefault(); store.set(control.path, store.control(control.path) + step * control.step * big); }
        if (event.key === 'Backspace' || event.key === 'Delete') { event.preventDefault(); store.reset([control.path]); }
      });
      return row;
    }

    function update(path) {
      const row = rows.get(path);
      if (!row) return;
      const value = store.control(path);
      const changed = !Object.is(value, row.control.default);
      row.row.classList.toggle('changed', changed);
      const resetEl = row.row.querySelector('.term-reset');
      if (resetEl) {
        resetEl.setAttribute('aria-hidden', String(!changed));
        resetEl.tabIndex = changed ? 0 : -1;
      }
      if (row.dropdown) {
        let activeLabel = String(value);
        for (const item of row.dropdown.optButtons) {
          const active = Object.is(value, item.value);
          item.btn.classList.toggle('active', active);
          item.btn.setAttribute('aria-selected', String(active));
          if (active) activeLabel = item.label;
        }
        row.dropdown.triggerLabel.textContent = activeLabel;
        return;
      }
      if (row.pills) {
        let activeLabel = '';
        for (const item of row.pills) {
          const active = Object.is(value, item.value);
          item.btn.classList.toggle('active', active);
          item.btn.setAttribute('aria-pressed', String(active));
          if (active && item.label) activeLabel = item.label;
        }
        if (row.value && activeLabel) row.value.textContent = activeLabel;
        return;
      }
      if (row.toggle) {
        const labels = row.control.labels;
        const text = Array.isArray(labels) && labels.length === 2
          ? (value ? labels[1] : labels[0])
          : (value ? 'on' : 'off');
        row.toggle.textContent = text;
        row.toggle.setAttribute('aria-pressed', String(Boolean(value)));
        row.toggle.classList.toggle('off', !value);
        return;
      }
      if (row.field) {
        const shown = String(value);
        if (row.field.value !== shown) row.field.value = shown;
        // A text input or a select already shows its value, which can be long:
        // only a color, whose input is a swatch, has its hex beside it.
        row.value.textContent = row.control.type === 'color' ? fmt(row.control, value) : '';
        return;
      }
      if (row.dialSlider) {
        const range = row.control.max - row.control.min;
        const span = range === 0 ? 0 : (value - row.control.min) / range * 100;
        const clamped = Math.min(100, Math.max(0, span));
        const pct = `${clamped}%`;
        row.dialSlider.fill.style.width = pct;
        row.dialSlider.slider.style.setProperty('--dial-pct', pct);
        row.dialSlider.slider.dataset.edgeHandle = (clamped < 28 || clamped > 74) ? 'true' : 'false';
        row.dialSlider.slider.setAttribute('aria-valuenow', String(value));
        row.value.textContent = fmtDisplay(row.control, value);
        if (row.stopBtns) {
          for (const item of row.stopBtns) {
            const active = Math.abs(value - item.value) < 1e-9;
            item.btn.classList.toggle('active', active);
            item.btn.setAttribute('aria-pressed', String(active));
          }
        }
        return;
      }
      if (row.range) {
        const shown = String(value);
        if (row.range.value !== shown) row.range.value = shown;
        row.value.textContent = fmtDisplay(row.control, value);
        if (row.stopBtns) {
          for (const item of row.stopBtns) {
            const active = Math.abs(value - item.value) < 1e-9;
            item.btn.classList.toggle('active', active);
            item.btn.setAttribute('aria-pressed', String(active));
          }
        }
        return;
      }
      const range = row.control.max - row.control.min;
      const span = range === 0 ? 0 : (value - row.control.min) / range * 100;
      row.slider.firstChild.style.width = `${span}%`;
      row.slider.setAttribute('aria-valuenow', String(value));
      row.value.textContent = fmtDisplay(row.control, value);
      if (row.stopBtns) {
        for (const item of row.stopBtns) {
          const active = Math.abs(value - item.value) < 1e-9;
          item.btn.classList.toggle('active', active);
          item.btn.setAttribute('aria-pressed', String(active));
        }
      }
    }
    release.push(store.subscribe((value, path) => {
      update(path);
      // Re-run formatters on rows with dynamic format functions & sync conditional/readout items.
      for (const [, entry] of rows) {
        if (typeof entry.control.format === 'function' && entry.value && entry.control.path !== path) {
          entry.value.textContent = fmtDisplay(entry.control, store.control(entry.control.path));
        }
      }
      syncDynamics();
      syncGlobalModified();
    }));

    function resolve(controlName) {
      if (!controlName) return null;
      if (store.byPath.has(controlName)) return store.byPath.get(controlName);
      for (const group of store.groups) {
        if (active.has(group.name) && store.byPath.has(`${group.name}.${controlName}`)) return store.byPath.get(`${group.name}.${controlName}`);
      }
      const matches = [...store.byPath.values()].filter(control => control.key === controlName);
      return matches.length === 1 ? matches[0] : null;
    }

    function listing(groupName) {
      const group = store.groups.find(group => group.name === groupName);
      if (!group) return `no group ${groupName}`;
      const width = Math.max(...group.controls.map(control => control.key.length));
      return [`# ${group.name}: ${group.about}`, ...group.controls.map(control => {
        const value = store.control(control.path);
        const shown = fmt(control, value);
        let range = '';
        if (control.type === 'number') range = `[${control.min}..${control.max}]`;
        else if (control.type === 'select') range = `[${control.options.join(' ')}]`;
        const note = Object.is(value, control.default) ? '' : ` (default ${fmt(control, control.default)})`;
        return `${control.key.padEnd(width)}  ${shown.padStart(6)}  ${range}${note}`;
      })].join('\n');
    }

    function applySet(parsed) {
      const { control, op, raw } = parsed;
      const result = coerce(control, op, raw, store.control(control.path));
      if (!result.ok) return print(result.message, 'err');
      if (!store.set(control.path, result.value)) {
        const extra = control.type === 'select' ? hint(result.value, control.options) : '';
        return print(`${control.path}: invalid value: ${result.value}${extra}`, 'err');
      }
      const applied = store.control(control.path);
      const clamped = control.type === 'number' && (result.value < control.min || result.value > control.max);
      print(`${control.path} = ${fmt(control, applied)}${clamped ? `  (clamped to ${control.min}..${control.max})` : ''}`);
    }

    function applyConfig(data, imported = false) {
      const values = data?.all ?? data?.values ?? data;
      if (!values || typeof values !== 'object' || Array.isArray(values)) throw new Error('not a knobs config');
      if (!applyValues(store, values, { replace: Boolean(data.all || data.app) })) throw new Error('invalid values');
      const count = Object.keys(values).filter(p => store.byPath.has(p)).length;
      if (data.decisions?.notes) notesHandle?.restore(data.decisions.notes);
      else if (typeof data.notes === 'string') notesHandle?.restore({ '*': data.notes });
      if (imported) return print(`imported ${count} values`);
      extras.set(data);
      print(`loaded ${count} values${data.agent ? ` · agent ${data.agent}` : ''}${data.portal ? ` · portal ${data.portal}` : ''}`);
    }

    fileInput.addEventListener('change', async () => {
      const file = fileInput.files?.[0];
      fileInput.value = '';
      if (!file) return;
      try { applyConfig(JSON.parse(await file.text())); }
      catch (error) { print(`load: ${error.message}`, 'err'); }
    });

    const allCommands = {
      ...(presetsHandle && !Object.hasOwn(commands, 'preset') ? { preset: presetsHandle.command } : {}),
      ...commands,
    };

    const builtins = {
      help: () => print([
        'commands',
        '  hold \\                 compare original (Shift for active group)',
        '  ls [group]             list controls',
        '  <control> <value>      set a control',
        '  <toggle> [on|off]      flip or set a toggle',
        '  set <control> <value>  same as above; += and -= also work',
        '  get <control>          show a value and what it does',
        '  reset [control|group]  restore defaults',
        '  save                   write changed values to knobs.values.json',
        '  download [name]        download changed values as a JSON file',
        '  load                   load a saved configuration file',
        '  export                 print and copy values as JSON',
        '  import <json>          load values from JSON',
        '  on <group>             open a group\'s tab (or click it)',
        '  clear                  clear this log',
        '  close                  hide the drawer (or Esc)',
        ...Object.entries(allCommands).map(([command, spec]) => `  ${(command + ' ' + (spec.usage || '')).padEnd(22)} ${spec.about}`),
        'keys: ` toggles the drawer · Esc closes it · drag bars · arrows nudge (shift ×10) · double-click a name to reset',
      ].join('\n')),
      ls: ([groupName]) => {
        if (groupName) return print(listing(groupName));
        const names = [...active];
        print(names.length ? names.map(listing).join('\n') : 'no groups on');
      },
      get: ([controlName]) => {
        const control = resolve(controlName);
        if (!control) return print(`unknown control: ${controlName ?? ''}${hint(controlName, store.byPath.keys())}`, 'err');
        const value = store.control(control.path);
        const about = control.about ? `\n  ${control.about}` : '';
        print(`${control.path} = ${fmt(control, value)}  (default ${fmt(control, control.default)})${about}`);
      },
      reset: ([target]) => {
        if (!target || target === 'all') {
          store.reset();
          return print('reset every control to its default');
        }
        const group = store.groups.find(group => group.name === target);
        if (group) {
          store.reset(group.controls.map(control => control.path));
          return print(`reset ${target}`);
        }
        const control = resolve(target);
        if (!control) return print(`unknown control: ${target}${hint(target, store.byPath.keys())}`, 'err');
        store.reset([control.path]);
        print(`reset ${control.path}`);
      },
      save: () => { void saveValues(); },
      download: ([fileName]) => downloadFile(fileName),
      load: () => fileInput.click(),
      export: ([mode]) => {
        const payload = mode === 'all'
          ? { changed: store.changed(), all: store.values() }
          : store.changed();
        const json = JSON.stringify(payload, null, 2);
        print(json);
        copyText(json).then(ok => { if (ok) print('copied to clipboard', 'dim'); });
      },
      import: (args, rest) => {
        try {
          applyConfig(JSON.parse(rest), true);
        } catch (error) { print(`import: ${error.message}`, 'err'); }
      },
      on: ([groupName]) => {
        const group = store.groups.find(group => group.name === groupName);
        if (!group) return print(`no group ${groupName ?? ''}${hint(groupName, store.groups.map(g => g.name))}`, 'err');
        view = 'params';
        showPane();
        setActive(new Set([group.name]));
      },
      clear: () => log.replaceChildren(),
      close: () => toggle(false),
    };

    const slashActions = [
      { name: 'save', usage: '', about: 'write changed values to knobs.values.json' },
      { name: 'download', usage: '[name]', about: 'download changed values as a JSON file' },
      { name: 'load', usage: '', about: 'load a saved configuration file' },
      { name: 'reset', usage: '[control|group]', about: 'restore defaults' },
      ...Object.entries(allCommands).map(([command, spec]) => ({ name: command, usage: spec.usage || '', about: spec.about || '' })),
    ];
    let slashHits = [];
    let slashIndex = 0;
    function renderSlash() {
      const value = input.value;
      const open = value.startsWith('/') && !/\s/.test(value);
      slashHits = open ? slashActions.filter(action => action.name.startsWith(value.slice(1))) : [];
      slash.hidden = slashHits.length === 0;
      if (slash.hidden) return;
      slashIndex = Math.min(slashIndex, slashHits.length - 1);
      slash.style.bottom = `${root.querySelector('.term-prompt').offsetHeight + 4}px`;
      slash.replaceChildren(...slashHits.map((action, i) => {
        const item = el('div', `term-slash-item${i === slashIndex ? ' active' : ''}`);
        item.setAttribute('role', 'option');
        item.setAttribute('aria-selected', String(i === slashIndex));
        item.append(el('span', 'term-slash-name', `/${action.name}`), el('span', 'term-slash-usage', action.usage), el('span', 'term-slash-about', action.about));
        item.addEventListener('mousedown', event => { event.preventDefault(); input.value = ''; renderSlash(); run(`/${action.name}`); });
        return item;
      }));
    }
    input.addEventListener('input', () => { slashIndex = 0; renderSlash(); });
    input.addEventListener('blur', () => { slash.hidden = true; });
    input.addEventListener('focus', renderSlash);

    const builtinNames = new Set(Object.keys(builtins));
    const commandNames = new Set(Object.keys(allCommands));

    function run(line) {
      const text = String(line).trim();
      if (!text) return;
      print(`$ ${text}`, 'cmd');
      history.push(text);
      historyIndex = history.length;
      const parsed = parseLine(line, { resolve, builtins: builtinNames, commands: commandNames });
      try {
        if (parsed.kind === 'empty') return;
        if (parsed.kind === 'error') return print(parsed.message, 'err');
        if (parsed.kind === 'builtin') return builtins[parsed.name](parsed.args, parsed.rest);
        if (parsed.kind === 'command') return print(allCommands[parsed.name].run(parsed.args) ?? '');
        if (parsed.kind === 'set') return applySet(parsed);
        const known = [...builtinNames, ...commandNames, ...store.byPath.keys()];
        print(`unknown command: ${parsed.head}${hint(parsed.head, known, { maxList: 0 })}  (try help)`, 'err');
      } catch (error) { print(String(error.message || error), 'err'); }
    }

    function complete() {
      const [head, ...rest] = input.value.split(/\s+/);
      const pool = rest.length
        ? [...store.byPath.keys(), ...[...store.byPath.values()].map(control => control.key), ...store.groups.map(group => group.name)]
        : ['set', ...builtinNames, ...commandNames, ...store.groups.flatMap(group => group.controls.map(control => active.has(group.name) ? control.key : control.path))];
      const word = rest.length ? rest[rest.length - 1] : head;
      const hits = [...new Set(pool)].filter(candidate => candidate.startsWith(word));
      if (hits.length === 1) {
        const words = input.value.split(/\s+/);
        words[words.length - 1] = hits[0];
        input.value = words.join(' ') + ' ';
      } else if (hits.length > 1) print(hits.join('  '), 'dim');
    }

    input.addEventListener('keydown', event => {
      if (!slash.hidden) {
        const pick = slashHits[slashIndex];
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          event.preventDefault();
          slashIndex = (slashIndex + (event.key === 'ArrowDown' ? 1 : -1) + slashHits.length) % slashHits.length;
          return renderSlash();
        }
        if (event.key === 'Tab') { event.preventDefault(); input.value = `/${pick.name} `; return renderSlash(); }
        if (event.key === 'Enter') { event.preventDefault(); input.value = ''; renderSlash(); return run(`/${pick.name}`); }
        if (event.key === 'Escape') { event.stopPropagation(); input.value = ''; return renderSlash(); }
      }
      if (event.key === 'Enter') { run(input.value); input.value = ''; renderSlash(); }
      else if (event.key === 'Tab') { event.preventDefault(); complete(); }
      else if (event.key === 'ArrowUp') { event.preventDefault(); historyIndex = Math.max(0, historyIndex - 1); input.value = history[historyIndex] ?? ''; }
      else if (event.key === 'ArrowDown') { event.preventDefault(); historyIndex = Math.min(history.length, historyIndex + 1); input.value = history[historyIndex] ?? ''; }
      else if (event.key === 'l' && event.ctrlKey) { event.preventDefault(); log.replaceChildren(); }
    });

    body.addEventListener('click', event => {
      if (view !== 'console' || event.target.closest('button, a, input, select, textarea, [role="option"]')) return;
      const selected = shadow.getSelection?.() ?? getSelection?.();
      if (String(selected ?? '').length) return;
      input.focus({ preventScroll: true });
    });

    function showView(pageName) {
      if (!root.classList.contains('open')) toggle(true);
      setView(pageName);
    }

    function toggle(open = !root.classList.contains('open')) {
      if (!open) endCompare();
      const was = root.classList.contains('open');
      root.classList.toggle('open', open);
      if (open && isHud) clampCurrent();
      notify();
      storageCall('sessionStorage', 'setItem', `${name}:drawer`, open ? '1' : '0');
      clearTimeout(focusTimer);
      if (open && view === 'console') focusTimer = setTimeout(() => input.focus({ preventScroll: true }), 160);
      else if (shadow.activeElement) shadow.activeElement.blur();
      if (open && !was) currentPage()?.show?.();
      if (!open && was) currentPage()?.hide?.();
      syncPreview();
      syncViz();
    }
    root.querySelector('.term-close').addEventListener('click', () => toggle(false));
    hudCloseEl.addEventListener('click', () => toggle(false));

    function onKey(event) {
      if (!event.ctrlKey && !event.metaKey) {
        if ((event.key === '\\' || event.key === '|') && event.key !== shortcut && !event.altKey && root.classList.contains('open') && !isEditable(event)) {
          event.preventDefault();
          startCompare(event.shiftKey);
          return;
        }
        if (event.key === '~' && showPerformance) {
          if (isEditable(event)) return;
          event.preventDefault();
          if (root.classList.contains('open') && view === 'performance') toggle(false);
          else showView('performance');
          return;
        }
        if (shortcut !== false && event.key === shortcut) {
          if (isEditable(event)) return;
          event.preventDefault();
          toggle();
          return;
        }
      }
      if (event.key === 'Escape' && root.classList.contains('open')) toggle(false);
    }
    window.addEventListener('keydown', onKey);
    release.push(() => window.removeEventListener('keydown', onKey));

    const statusTimer = setInterval(() => {
      if (!root.classList.contains('open')) return;
      const text = status();
      statusEl.textContent = text;
      hudStatusEl.textContent = text;
      currentPage()?.panel?.update?.();
    }, 250);
    release.push(() => clearInterval(statusTimer));

    showPane();
    renderTabs();
    renderVars();
    syncGlobalModified();
    print(`${name} controls · type help, or / for actions · \` opens this drawer, Esc closes it`, 'dim');
    const savedOpen = storageCall('sessionStorage', 'getItem', `${name}:drawer`);
    const urlWantsOpen = urlSync && new URLSearchParams(location.search).get('knobs') === 'open';
    if (savedOpen === '1' || urlWantsOpen || (savedOpen == null && defaultOpen)) {
      drawerEl.classList.add('no-anim');
      toggle(true);
      void drawerEl.offsetHeight;
      drawerEl.classList.remove('no-anim');
    }

    function setTab(tabName) {
      if (tabName === 'console' && showConsole) {
        setView('console');
      } else if (mounted.some(p => p.name === tabName)) {
        setView(tabName);
      } else if (visibleGroups().some(g => g.name === tabName)) {
        if (view !== 'params') {
          if (root.classList.contains('open')) currentPage()?.hide?.();
          view = 'params';
          showPane();
        }
        setActive(new Set([tabName]));
      }
    }

    function unmount() {
      const error = releaseAll();
      if (error) throw error;
    }
    unmount.open = () => toggle(true);
    unmount.close = () => toggle(false);
    unmount.toggle = force => toggle(force);
    unmount.setTab = setTab;
    return unmount;
  } catch (error) {
    releaseAll();
    throw error;
  }
}
