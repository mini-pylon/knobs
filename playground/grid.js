// Several stages side by side, each a stage.html in its own frame:
//   set=exemplars          every exemplar (the default)
//   set=seeds&from=1&n=12  a run of random seeds (g sets their group count)
//   set=drafts             every draft in the drafts folder
//   set=captures           one row per visible tab: the source page, the knobs page, and
//                          with fixtures=1 the shot of the original drawer before them
//   set=all                stress, every exemplar, draft and capture, and 8 seeds
//   ids=a,b,c              these scenarios, in place of a set
// tab= opens every stage on that tab; w= and h= size the cells.
// body[data-ready] marks every stage mounted or failed.
import { openSourceTab, seedSource, sourceDocumentError, sourceSeed, sourceUrl } from './fixtures/source-side.js';
import { captureNames, captureOf, draftNames, exemplarNames } from './scenarios.js';

const params = new URLSearchParams(location.search);
const set = params.get('set') ?? 'exemplars';
// The shots of the original drawer are test fixtures, shown only with fixtures=1.
const fixtures = params.get('fixtures') === '1';
const from = Number(params.get('from') ?? 1);
const count = Number(params.get('n') ?? 12);
const seeds = n => Array.from({ length: n }, (_, i) => `random:${from + i}`);
const sets = {
  exemplars: () => exemplarNames.map(n => `exemplar:${n}`),
  seeds: () => seeds(count),
  drafts: () => draftNames.map(n => `draft:${n}`),
  captures: () => captureNames.map(n => `capture:${n}`),
  all: () => ['stress', ...exemplarNames.map(n => `exemplar:${n}`), ...draftNames.map(n => `draft:${n}`), ...captureNames.map(n => `capture:${n}`), ...seeds(8)],
};
if (!sets[set]) throw new Error(`unknown set: ${set}`);

const nav = document.querySelector('.sets');
for (const name of Object.keys(sets)) {
  const link = document.createElement('a');
  const next = new URLSearchParams(location.search);
  next.delete('ids');
  next.set('set', name);
  link.href = `?${next}`;
  link.textContent = name;
  link.className = !params.get('ids') && name === set ? 'on' : '';
  nav.append(link);
}
const tabInput = document.querySelector('.tab');
tabInput.value = params.get('tab') ?? '';
tabInput.addEventListener('change', () => {
  const next = new URLSearchParams(location.search);
  if (tabInput.value) next.set('tab', tabInput.value); else next.delete('tab');
  location.search = next.toString();
});
let activeLayout = params.get('layout') ?? 'drawer';
let activeTheme = params.get('theme') ?? 'terminal';
let activeBg = params.get('bg') ?? '';

function syncNavLinks() {
  const cur = new URLSearchParams(location.search);
  for (const link of nav.querySelectorAll('a')) {
    const next = new URLSearchParams(cur);
    next.delete('ids');
    next.set('set', link.textContent);
    link.href = `?${next}`;
  }
  const shellQuery = new URLSearchParams();
  for (const key of ['layout', 'theme', 'bg', 'tabs', 'trigger']) if (cur.get(key)) shellQuery.set(key, cur.get(key));
  document.querySelector('.shell-link').href = shellQuery.toString() ? `./?${shellQuery}` : './';
  for (const link of document.querySelectorAll('.cell figcaption a')) {
    const url = new URL(link.href);
    for (const key of ['layout', 'theme', 'bg', 'tabs', 'trigger']) {
      if (cur.get(key)) url.searchParams.set(key, cur.get(key));
      else url.searchParams.delete(key);
    }
    link.href = `./?${url.searchParams}`;
  }
}

function updateGridQuery(key, value, fallback) {
  const next = new URLSearchParams(location.search);
  if (value && value !== fallback) next.set(key, value);
  else next.delete(key);
  history.replaceState(null, '', next.toString() ? `?${next}` : location.pathname);
  syncNavLinks();
}

function syncGridButtons() {
  for (const b of document.querySelectorAll('.layouts button[data-layout]')) b.classList.toggle('on', b.dataset.layout === activeLayout);
  for (const b of document.querySelectorAll('.themes button[data-theme]')) b.classList.toggle('on', b.dataset.theme === activeTheme);
  for (const b of document.querySelectorAll('.bgs button[data-bg]')) b.classList.toggle('on', b.dataset.bg === activeBg);
}
syncGridButtons();
syncNavLinks();

for (const b of document.querySelectorAll('.layouts button[data-layout]')) {
  b.addEventListener('click', () => {
    activeLayout = b.dataset.layout;
    syncGridButtons();
    updateGridQuery('layout', activeLayout, 'drawer');
    const nextH = (activeLayout === 'hud' || activeLayout === 'drawer-left' || activeLayout === 'drawer-right') ? 548 : 420;
    for (const frame of document.querySelectorAll('.cell:not(.source):not(.shot) iframe')) {
      if (!params.has('h')) frame.height = String(nextH);
      frame.contentWindow?.__stage?.reconfigure?.({ layout: activeLayout });
    }
  });
}
for (const b of document.querySelectorAll('.themes button[data-theme]')) {
  b.addEventListener('click', () => {
    activeTheme = b.dataset.theme;
    syncGridButtons();
    updateGridQuery('theme', activeTheme, 'terminal');
    for (const frame of document.querySelectorAll('.cell:not(.source):not(.shot) iframe')) {
      frame.contentWindow?.__stage?.reconfigure?.({ theme: activeTheme });
    }
  });
}
for (const b of document.querySelectorAll('.bgs button[data-bg]')) {
  b.addEventListener('click', () => {
    activeBg = b.dataset.bg;
    syncGridButtons();
    updateGridQuery('bg', activeBg, '');
    for (const frame of document.querySelectorAll('.cell:not(.source):not(.shot) iframe')) {
      const body = frame.contentDocument?.body;
      if (!body) continue;
      if (activeBg) body.dataset.bg = activeBg;
      else delete body.dataset.bg;
    }
  });
}

const gridWrap = document.querySelector('.grid-wrap');
const cells = document.querySelector('.cells');
let scrollTimer = 0;
function markScrolling() {
  gridWrap.classList.add('scrolling');
  clearTimeout(scrollTimer);
  scrollTimer = setTimeout(() => gridWrap.classList.remove('scrolling'), 140);
}
gridWrap.addEventListener('scroll', markScrolling, { passive: true });

// Keep wheel/trackpad scrolling in the main grid scroll area instead of
// letting hovered stage iframes or their scrollable panels swallow it.
function keepScrollInGrid(frame) {
  const bind = () => {
    try {
      const win = frame.contentWindow;
      if (!win || win.__gridWheelBound) return;
      win.__gridWheelBound = true;
      win.addEventListener('wheel', event => {
        event.preventDefault();
        const scale = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? gridWrap.clientHeight : 1;
        gridWrap.scrollBy(event.deltaX * scale, event.deltaY * scale);
        markScrolling();
      }, { passive: false, capture: true });
    } catch { /* ignore cross-origin or detached frame */ }
  };
  frame.addEventListener('load', bind);
  bind();
}
const fixedSize = params.has('w') && !params.has('cols');
const validCols = new Set(['1', '2', '3']);
const initialCols = validCols.has(params.get('cols')) ? params.get('cols') : (fixedSize ? '' : '2');
const width = Number(params.get('w') ?? 640);
const layoutParam = params.get('layout') ?? 'drawer';
const defaultHeight = (layoutParam === 'hud' || layoutParam === 'drawer-left' || layoutParam === 'drawer-right') ? 548 : 420;
const height = Number(params.get('h') ?? defaultHeight);

function applyCols(value) {
  const useCols = validCols.has(value);
  cells.classList.toggle('fixed', !useCols);
  if (useCols) cells.style.setProperty('--cols', value);
  else cells.style.removeProperty('--cols');
  for (const b of document.querySelectorAll('.cols button[data-cols]')) {
    b.classList.toggle('on', useCols && b.dataset.cols === value);
  }
}
applyCols(initialCols);

function syncSetLinks() {
  const cur = new URLSearchParams(location.search);
  for (const link of nav.querySelectorAll('a')) {
    const next = new URLSearchParams(cur);
    next.delete('ids');
    next.set('set', link.textContent);
    link.href = `?${next}`;
  }
}

for (const b of document.querySelectorAll('.cols button[data-cols]')) {
  b.addEventListener('click', () => {
    const val = b.dataset.cols;
    applyCols(val);
    const next = new URLSearchParams(location.search);
    next.delete('w');
    if (val === '2') next.delete('cols');
    else next.set('cols', val);
    history.replaceState(null, '', next.toString() ? `?${next}` : location.pathname);
    syncSetLinks();
  });
}

// A stage cell. options.tab, the row it is added to, the size and the class
// are for a capture row's knobs cell; every other set calls it with the id.
function cell(id, options = {}) {
  const { tab, parent = cells, width: cellWidth = width, height: cellHeight = height, className = 'cell' } = options;
  const query = new URLSearchParams({ s: id });
  if (tab) query.set('tab', tab);
  else if (params.get('tab')) query.set('tab', params.get('tab'));
  for (const key of ['g', 'layout', 'theme', 'bg', 'tabs', 'trigger', 'anchor']) if (params.get(key)) query.set(key, params.get(key));
  const figure = document.createElement('figure');
  figure.className = className;
  const frame = document.createElement('iframe');
  if (fixedSize) figure.style.setProperty('--cell-width', `${cellWidth}px`);
  frame.height = String(cellHeight);
  frame.title = id;
  keepScrollInGrid(frame);
  frame.src = `./stage.html?${query}`;
  const caption = document.createElement('figcaption');
  const label = document.createElement('span');
  label.textContent = id;
  const why = document.createElement('span');
  why.className = 'why';
  const open = document.createElement('a');
  open.href = `./?${query}`;
  open.textContent = 'open';
  caption.append(label, why, open);
  figure.append(frame, caption);
  parent.append(figure);
  const started = performance.now();
  return new Promise(resolve => {
    const poll = setInterval(() => {
      const body = frame.contentDocument?.body;
      const giveUp = message => {
        figure.classList.add('failed');
        why.textContent = message;
        clearInterval(poll);
        resolve();
      };
      if (body?.dataset?.error) {
        giveUp(body.dataset.error);
        return;
      }
      if (body?.dataset?.ready) {
        clearInterval(poll);
        resolve();
        return;
      }
      if (performance.now() - started >= 15000) {
        giveUp(`${id}: the stage did not mount within 15000 ms`);
      }
    }, 100);
  });
}

function shotFigure(record, tab, cellWidth) {
  const figure = document.createElement('figure');
  figure.className = 'cell shot';
  if (fixedSize) figure.style.setProperty('--cell-width', `${cellWidth}px`);
  const shot = (record.shots ?? []).find(item => item.tab === tab && item.url);
  if (shot) {
    const img = document.createElement('img');
    img.src = shot.url;
    img.alt = `${record.name}'s drawer, ${tab} tab`;
    figure.append(img);
  } else {
    const why = document.createElement('p');
    why.className = 'why';
    why.textContent = `no shot of ${tab}`;
    figure.append(why);
  }
  const caption = document.createElement('figcaption');
  caption.textContent = 'shot';
  figure.append(caption);
  return figure;
}

function sourceFigure(name, tab, cellWidth, cellHeight) {
  const figure = document.createElement('figure');
  figure.className = 'cell source';
  const frame = document.createElement('iframe');
  frame.title = `source:${name}:${tab}`;
  keepScrollInGrid(frame);
  if (fixedSize) figure.style.setProperty('--cell-width', `${cellWidth}px`);
  frame.height = String(cellHeight);
  const caption = document.createElement('figcaption');
  caption.append('source');
  const why = document.createElement('span');
  why.className = 'why';
  caption.append(why);
  figure.append(frame, caption);
  return figure;
}

// The source frame's load, ignoring the empty document it starts on.
function waitForLoad(frame, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      frame.removeEventListener('load', onLoad);
      reject(new Error(`the source frame did not load within ${ms} ms`));
    }, ms);
    function onLoad() {
      let href = '';
      try { href = frame.contentWindow?.location?.href ?? ''; } catch { href = ''; }
      if (!href || href === 'about:blank') return;
      clearTimeout(timer);
      frame.removeEventListener('load', onLoad);
      resolve();
    }
    frame.addEventListener('load', onLoad);
  });
}

async function loadSource(figure, name, record, tab) {
  figure.dataset.started = String(performance.now());
  const why = figure.querySelector('.why');
  const fail = message => {
    figure.classList.add('failed');
    why.textContent = message;
    figure.dataset.ready = String(performance.now());
  };
  if (!record.vendored) {
    fail(`${name}: ${tab}: no source snapshot`);
    return;
  }
  const frame = figure.querySelector('iframe');
  try {
    seedSource(sourceSeed(name, record, 'defaults', tab));
    const loaded = waitForLoad(frame, 15000);
    frame.setAttribute('src', sourceUrl(name));
    await loaded;
    const problem = sourceDocumentError(frame.contentDocument);
    if (problem) throw new Error(problem);
    await openSourceTab({ tab }, frame.contentDocument);
    figure.dataset.ready = String(performance.now());
  } catch (error) {
    fail(`${name}: ${tab}: ${error.message}`);
  }
}

// One row per visible group. The knobs cells load together; the source cells
// load one at a time, each seeded before its page starts.
async function captureRows() {
  const [rowWidth, rowHeight] = [Number(params.get('w') ?? 960), Number(params.get('h') ?? 600)];
  const knobs = [];
  const sources = [];
  try {
    for (const id of captureNames) {
      const name = id.startsWith('capture:') ? id.slice('capture:'.length) : id;
      try {
        const record = captureOf(name);
        const tabs = (record.groups ?? []).filter(group => !group.hidden).map(group => group.name);
        for (const tab of tabs) {
          const row = document.createElement('section');
          row.className = 'capture-row';
          row.dataset.capture = name;
          row.dataset.tab = tab;
          const heading = document.createElement('h2');
          heading.textContent = `capture:${name} · ${tab}`;
          const source = sourceFigure(name, tab, rowWidth, rowHeight);
          row.append(heading, ...(fixtures ? [shotFigure(record, tab, rowWidth)] : []), source);
          cells.append(row);
          sources.push({ figure: source, name, record, tab });
          knobs.push(cell(`capture:${name}`, { tab, parent: row, width: rowWidth, height: rowHeight, className: 'cell knobs' }));
        }
      } catch (error) {
        const row = document.createElement('section');
        row.className = 'capture-row failed';
        row.dataset.capture = name;
        const heading = document.createElement('h2');
        heading.textContent = `capture:${name}`;
        const why = document.createElement('p');
        why.className = 'why';
        why.textContent = `${name}: ${error.message}`;
        row.append(heading, why);
        cells.append(row);
      }
    }
    await Promise.all([
      Promise.all(knobs),
      (async () => {
        for (const source of sources) await loadSource(source.figure, source.name, source.record, source.tab);
      })(),
    ]);
  } catch (error) {
    document.body.dataset.error = error.message;
  } finally {
    document.body.dataset.ready = '1';
  }
}

const ids = params.get('ids') ? params.get('ids').split(',') : sets[set]();
if (set === 'captures' && !params.get('ids')) void captureRows();
else Promise.all(ids.map(id => cell(id))).then(() => { document.body.dataset.ready = '1'; });
