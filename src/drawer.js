// The control drawer / floating HUD: a shadow host, one tab per group, a
// console, optional built-in pages, and the instrument side (changed values,
// pictures, performance).
import { formatNumber, storageCall } from './store.js';
import { coerce, parseLine } from './console.js';
import { hint } from './near.js';
import { performancePage } from './performance.js';
import { changesPage, debugPage, notesPage, presetsPage, settingsPage } from './pages.js';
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
};
const ANCHORS = new Set(['center', 'bottom-right', 'bottom-left', 'top-right', 'top-left']);
const PERSISTS = new Set(['local', 'session', false]);
const TRIGGERS = new Set([false, true, 'corner', 'pill']);
const PANEL_MARGIN = 8;
const CHEVRON_SVG = '<svg class="term-chevron" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg>';
const CLOSE_SVG = '<svg class="term-close-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';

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
    presets,
    tabs: tabsConfig = {},
    commands = {},
    status = () => '',
    onFocus = () => {},
    extras = { get: () => ({}), set: () => {} },
    pages = [],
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
        <span class="term-title"></span>
        <span class="term-hud-status"></span>
        <button class="term-hud-close" type="button" aria-label="Close controls">${CLOSE_SVG}</button>
      </div>
      <header class="term-head">
        <nav class="term-tabs"></nav>
        <span class="term-status"></span>
        <button class="term-close" type="button" aria-label="Close controls">×</button>
      </header>
      <div class="term-body">
        <div class="term-params"><div class="term-vars" role="list"></div><div class="term-viz"></div></div>
        <div class="term-console">
          <div class="term-log" aria-live="polite"></div>
          <div class="term-slash" role="listbox" aria-label="Actions" hidden></div>
          <input class="term-file" type="file" accept="application/json,.json" hidden>
          <label class="term-prompt"><span></span><input spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Command"></label>
        </div>
      </div>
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
    const hudStatusEl = root.querySelector('.term-hud-status');
    const hudCloseEl = root.querySelector('.term-hud-close');
    const tabs = root.querySelector('.term-tabs');
    const varsBox = root.querySelector('.term-vars');
    const log = root.querySelector('.term-log');
    const input = root.querySelector('.term-prompt input');
    const statusEl = root.querySelector('.term-status');
    const fileInput = root.querySelector('.term-file');
    const slash = root.querySelector('.term-slash');
    const body = root.querySelector('.term-body');
    const vizBox = root.querySelector('.term-viz');
    const panes = { console: root.querySelector('.term-console'), params: root.querySelector('.term-params') };
    titleEl.textContent = name;
    root.querySelector('.term-prompt span').textContent = `${name} $`;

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

    function writeValues(entries) {
      let count = 0;
      for (const [path, value] of entries) {
        if (!store.byPath.has(path)) continue;
        if (store.set(path, value)) count++;
      }
      return count;
    }

    function buildShareUrl() {
      const url = new URL(location.href);
      const changed = store.changed();
      if (Object.keys(changed).length) url.searchParams.set('knobs', JSON.stringify(changed));
      else url.searchParams.delete('knobs');
      return url.toString();
    }

    async function saveValues() {
      const values = store.changed();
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
      print(`saved ${Object.keys(values).length} values to knobs.values.json`);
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
        version: 1,
        saved: new Date().toISOString(),
        values: store.changed(),
        ...(notesHandle?.getText()?.trim() ? { notes: notesHandle.getText() } : {}),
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
      ...(showChanges ? [changesPage({ store, saveValues, buildShareUrl, print })] : []),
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
            writeValues(Object.entries(parsed));
          }
        }
      } catch { /* ignore malformed knobs query param */ }
      let lastUrl = location.href;
      release.push(store.subscribe(() => {
        const nextUrl = buildShareUrl();
        if (nextUrl === lastUrl) return;
        lastUrl = nextUrl;
        try { window.history.replaceState(null, '', nextUrl); } catch { /* ignore history errors */ }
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
      if (activeThemeName !== 'auto') return;
      themeSpec = resolveTheme('auto');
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
      applyPos();
      if (isHud) clampCurrent();
      renderTabs();
      syncViz();
      void drawerEl.offsetHeight;
      drawerEl.classList.remove('no-anim');
    }

    function setTheme(next) {
      if (!Object.hasOwn(THEMES, next)) return;
      const wasPlank = isPlank;
      activeThemeName = THEMES[next].canonical;
      themeSpec = resolveTheme(next);
      isPlank = themeSpec.theme === 'plank';
      syncAttributes();
      if (wasPlank !== isPlank) renderVars();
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
      syncViz();
    }

    function renderTabs() {
      const items = [];
      if (showConsole) {
        const consoleTab = el('button', `term-tab${view === 'console' ? ' active' : ''}`, isHud ? 'console' : name);
        consoleTab.type = 'button';
        consoleTab.setAttribute('aria-pressed', String(view === 'console'));
        consoleTab.title = 'console: type help, or / for actions';
        consoleTab.onclick = () => setView('console');
        items.push(consoleTab);
      }
      for (const page of mounted) {
        const button = el('button', `term-tab${view === page.name ? ' active' : ''}`, page.label ?? page.name);
        button.type = 'button';
        button.setAttribute('aria-pressed', String(view === page.name));
        button.title = page.about;
        button.onclick = () => setView(page.name);
        items.push(button);
      }
      for (const group of visibleGroups()) {
        const on = view === 'params' && active.has(group.name);
        const button = el('button', `term-tab${on ? ' active' : ''}`, group.name);
        button.type = 'button';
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
      syncViz();
    }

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
      let next = null;
      if (isHud || isSide) {
        const showing = Boolean(open && group && visuals[group.name]);
        vizBox.hidden = !showing;
        panes.params.classList.toggle('has-viz', showing);
        next = showing ? `visual:${group.name}` : null;
      } else {
        vizBox.hidden = false;
        const showing = Boolean(open && group && wide.matches);
        next = !showing ? null : visuals[group.name] ? `visual:${group.name}` : `panel:${group.name}`;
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

    function renderVars() {
      rows.clear();
      const groups = store.groups.filter(group => active.has(group.name));
      if (!groups.length) { varsBox.replaceChildren(el('div', 'term-empty', 'click a tab above')); return; }
      varsBox.replaceChildren(...groups.flatMap(group => group.controls.map(makeRow)));
    }

    function makeReset(control) {
      const btn = el('button', 'term-reset', 'Reset');
      btn.type = 'button';
      btn.setAttribute('aria-label', `Reset ${control.path}`);
      btn.onclick = () => {
        store.reset([control.path]);
        print(`reset ${control.path}`, 'dim');
      };
      return btn;
    }

    function makeRow(control) {
      const row = el('div', 'term-row');
      row.dataset.path = control.path;
      row.dataset.type = control.type;
      row.setAttribute('role', 'listitem');
      if (control.about) row.title = control.about;
      const label = el('span', 'term-key', control.key);
      label.addEventListener('dblclick', () => { store.reset([control.path]); print(`reset ${control.path}`, 'dim'); });

      if (control.type === 'toggle') {
        if (isPlank) {
          row.classList.add('term-row-inline');
          const group = el('div', 'term-pills');
          group.setAttribute('role', 'group');
          group.setAttribute('aria-label', control.path);
          const pills = [
            { value: 0, label: 'Off' },
            { value: 1, label: 'On' },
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
          meta.append(label, makeReset(control));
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

      if (control.type === 'select' && isPlank && usePills(control.options)) {
        row.classList.add('term-row-inline');
        const group = el('div', 'term-pills');
        group.setAttribute('role', 'group');
        group.setAttribute('aria-label', control.path);
        const pills = control.options.map(option => {
          const btn = el('button', 'term-pill', option);
          btn.type = 'button';
          btn.dataset.value = option;
          btn.onclick = () => {
            store.set(control.path, option);
            print(`${control.path} = ${option}`, 'dim');
          };
          group.append(btn);
          return { btn, value: option };
        });
        const meta = el('div', 'term-meta');
        meta.append(label, makeReset(control));
        row.append(meta, group, el('span', 'term-about', control.about));
        rows.set(control.path, { row, pills, control });
        update(control.path);
        return row;
      }

      if (control.type === 'select' || control.type === 'text' || control.type === 'color') {
        const field = document.createElement(control.type === 'select' ? 'select' : 'input');
        if (control.type !== 'select') field.type = control.type === 'color' ? 'color' : 'text';
        field.setAttribute('aria-label', control.path);
        if (control.type === 'select') {
          for (const option of control.options) {
            const node = el('option', '', option);
            node.value = option;
            field.append(node);
          }
        }
        field.addEventListener('input', () => { store.set(control.path, field.value); });
        field.addEventListener('change', () => { store.set(control.path, field.value); });
        const value = el('span', 'term-value');
        if (isPlank) {
          if (control.type === 'color') {
            row.classList.add('term-row-inline');
            const meta = el('div', 'term-meta');
            meta.append(label, makeReset(control));
            const colorControl = el('label', 'term-color-control');
            colorControl.append(field, value);
            row.append(meta, colorControl, el('span', 'term-about', control.about));
          } else {
            row.classList.add('term-row-stack');
            const head = el('div', 'term-row-head');
            head.append(label, makeReset(control));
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

      const slider = el('span', 'term-bar');
      const fill = el('span', 'term-fill');
      if (isPlank) fill.append(el('span', 'term-thumb'));
      slider.append(fill);
      slider.tabIndex = 0;
      slider.setAttribute('role', 'slider');
      slider.setAttribute('aria-label', control.path);
      slider.setAttribute('aria-valuemin', String(control.min));
      slider.setAttribute('aria-valuemax', String(control.max));
      const value = el('span', 'term-value');
      if (isPlank) {
        row.classList.add('term-row-stack', 'term-row-slider');
        const head = el('div', 'term-row-head');
        const right = el('div', 'term-row-right');
        right.append(makeReset(control), value);
        head.append(label, right);
        row.append(head, slider, el('span', 'term-about', control.about));
      } else {
        row.append(label, slider, value, el('span', 'term-about', control.about));
      }
      rows.set(control.path, { row, slider, value, control });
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
      row.row.classList.toggle('changed', !Object.is(value, row.control.default));
      if (row.pills) {
        for (const item of row.pills) {
          const active = Object.is(value, item.value);
          item.btn.classList.toggle('active', active);
          item.btn.setAttribute('aria-pressed', String(active));
        }
        return;
      }
      if (row.toggle) {
        row.toggle.textContent = value ? 'on' : 'off';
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
      const range = row.control.max - row.control.min;
      const span = range === 0 ? 0 : (value - row.control.min) / range * 100;
      row.slider.firstChild.style.width = `${span}%`;
      row.slider.setAttribute('aria-valuenow', String(value));
      row.value.textContent = fmt(row.control, value);
    }
    release.push(store.subscribe((value, path) => update(path)));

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

    function applyConfig(data) {
      const values = data?.values ?? data;
      if (!values || typeof values !== 'object' || Array.isArray(values)) throw new Error('not a knobs config');
      const count = writeValues(Object.entries(values));
      if (typeof data.notes === 'string' && notesHandle) notesHandle.setText(data.notes);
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
      export: () => {
        const json = JSON.stringify(store.changed(), null, 2);
        print(json);
        navigator.clipboard?.writeText(json).then(() => print('copied to clipboard', 'dim'), () => {});
      },
      import: (args, rest) => {
        try {
          const data = JSON.parse(rest);
          if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('not a knobs config');
          print(`imported ${writeValues(Object.entries(data))} values`);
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
      syncViz();
    }
    root.querySelector('.term-close').addEventListener('click', () => toggle(false));
    hudCloseEl.addEventListener('click', () => toggle(false));

    function onKey(event) {
      if (!event.ctrlKey && !event.metaKey) {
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
    print(`${name} controls · type help, or / for actions · \` opens this drawer, Esc closes it`, 'dim');
    const savedOpen = storageCall('sessionStorage', 'getItem', `${name}:drawer`);
    if (savedOpen === '1' || (savedOpen == null && defaultOpen)) {
      drawerEl.classList.add('no-anim');
      toggle(true);
      void drawerEl.offsetHeight;
      drawerEl.classList.remove('no-anim');
    }

    return function unmount() {
      const error = releaseAll();
      if (error) throw error;
    };
  } catch (error) {
    releaseAll();
    throw error;
  }
}
