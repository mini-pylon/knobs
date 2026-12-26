// One scenario in a real page: the drawer mounted as a project mounts it,
// opened on the tab named by `tab` (a group, a page, or the console). The
// shell and the grid frame this page and read window.__stage:
//   { id, groups, store, options, events, error, capture, reconfigure }
// body[data-ready] marks a mount, body[data-error] a failure.
import { defineControls, mountKnobs } from 'knobs';
import { resolveScenario } from './scenarios.js';

const params = new URLSearchParams(location.search);
const id = params.get('s') ?? 'stress';
const bg = params.get('bg');
if (bg === 'dark' || bg === 'light') document.body.dataset.bg = bg;
// The drawer's title, its console tab and prompt, the data-knobs host, and
// the <name>:values, <name>:groups and <name>:drawer keys. An exemplar's and
// a draft's stay their own name. A capture is knobs-<project>, so the knobs
// side never touches the project's own page's keys. Everything else is
// 'playground'.
const NAME = /^capture:/.test(id)
  ? `knobs-${id.slice(id.indexOf(':') + 1)}`
  : /^(exemplar|draft):/.test(id) ? id.slice(id.indexOf(':') + 1) : 'playground';
document.querySelector('.label').textContent = id;

let unmount = null;
let currentConfig = {
  layout: params.get('layout') || 'drawer',
  theme: params.get('theme') || 'terminal',
  anchor: params.get('anchor') || '',
  trigger: params.get('trigger') || '',
  tabs: (params.get('tabs') ?? '').split(',').filter(Boolean),
};

function mountWith(store, stageState, wantedTab) {
  unmount?.();
  unmount = null;
  const tabsConfig = currentConfig.tabs.length
    ? Object.fromEntries(currentConfig.tabs.map(name => [name, true]))
    : undefined;
  unmount = mountKnobs(store, {
    name: NAME,
    layout: currentConfig.layout || 'drawer',
    theme: currentConfig.theme || 'terminal',
    ...(currentConfig.anchor ? { anchor: currentConfig.anchor } : {}),
    ...(currentConfig.trigger ? { trigger: currentConfig.trigger === 'corner' ? 'corner' : 'pill' } : {}),
    ...(tabsConfig ? { tabs: tabsConfig } : {}),
    ...stageState.options,
  });
  if (wantedTab !== false) openTab(wantedTab);
}

async function start() {
  // A fresh drawer each time: no values, position or open tab carried over
  // from the last scenario, and the drawer opens on load.
  for (const key of [`${NAME}:values`, `${NAME}:groups`]) localStorage.removeItem(key);
  sessionStorage.removeItem(`${NAME}:pos`);
  sessionStorage.setItem(`${NAME}:drawer`, '1');

  const scenario = await resolveScenario(params);
  const store = defineControls(scenario.groups, scenario.values ?? {});
  const events = [];
  const stageState = {
    id,
    groups: store.groups,
    store,
    options: {},
    events,
    error: null,
    capture: scenario.capture ?? null,
    reconfigure(patch = {}) {
      const host = document.querySelector(`[data-knobs="${NAME}"]`);
      const wasOpen = Boolean(host?.shadowRoot?.querySelector('.term.open'));
      const activeLabel = host?.shadowRoot?.querySelector('.term-tab.active')?.textContent ?? null;
      const prevConsole = currentConfig.layout === 'hud' ? 'console' : NAME;
      currentConfig = { ...currentConfig, ...patch };
      const nextConsole = currentConfig.layout === 'hud' ? 'console' : NAME;
      const keepTab = activeLabel === prevConsole ? nextConsole : activeLabel;
      sessionStorage.setItem(`${NAME}:drawer`, wasOpen ? '1' : '0');
      mountWith(store, stageState, false);
      if (keepTab) {
        const nextHost = document.querySelector(`[data-knobs="${NAME}"]`);
        const buttons = [...(nextHost?.shadowRoot?.querySelectorAll('.term-tab') ?? [])];
        const match = buttons.find(b => b.textContent === keepTab);
        if (match) match.click();
        else openTab(null);
      }
    },
  };
  window.__stage = stageState;
  store.subscribe((value, path) => {
    events.push({ at: performance.now(), path, value });
    if (events.length > 500) events.shift();
  });
  stageState.options = (await scenario.options?.(store)) ?? {};
  mountWith(store, stageState, params.get('tab'));
  document.body.dataset.ready = '1';
}

// The named tab, or else an extension's first page, or the first visible group.
function openTab(name) {
  const host = document.querySelector(`[data-knobs="${NAME}"]`);
  const buttons = [...host.shadowRoot.querySelectorAll('.term-tab')];
  const firstPage = window.__stage.options.pages?.[0];
  const firstGroup = window.__stage.groups.find(g => !g.hidden);
  const fallback = firstPage ? (firstPage.label ?? firstPage.name) : (firstGroup?.name ?? null);
  const want = name ?? fallback;
  const button = buttons.find(b => b.dataset.tab === want || b.textContent === want);
  if (!button) throw new Error(`no tab: ${want}`);
  button.click();
}

start().catch(error => {
  if (window.__stage) window.__stage.error = error.message;
  document.body.dataset.error = error.message;
  document.querySelector('.label').textContent = `${id}: ${error.message}`;
  throw error;
});
