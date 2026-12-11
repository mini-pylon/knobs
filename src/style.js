// Drawer & floating HUD rules. :host beats a page rule such as
// `* { color: red !important }`, which matches the host from outside.
export const css = `
:host {
  all: initial !important;
  display: block !important;
  position: fixed !important;
  inset: auto 0 0 !important;
  z-index: 2147483647 !important;
  --drawer: min(30vh, 210px);
  --term-bg: #13191f;
  --term-fg: #d8e1e8;
  --term-dim: #7d8b96;
  --term-act: #e8c547;
  --term-act-hi: #fff1a6;
  --term-line: rgba(255, 255, 255, .08);
  --term-err: #ff9a9a;
  --mono: ui-monospace, 'SF Mono', 'JetBrains Mono', Menlo, Consolas, monospace;
  --pad: 16px;
}
:host([data-knobs-layout="hud"]) {
  inset: 0 !important;
  pointer-events: none !important;
}
:host([data-knobs-edge="top"]) {
  inset: 0 0 auto !important;
}
:host([data-knobs-edge="left"]) {
  inset: 0 auto 0 0 !important;
  width: min(380px, 100vw) !important;
  pointer-events: none !important;
}
:host([data-knobs-edge="right"]) {
  inset: 0 0 0 auto !important;
  width: min(380px, 100vw) !important;
  pointer-events: none !important;
}
* { box-sizing: border-box; }
.term {
  position: relative;
  font: 12px/1.5 var(--knobs-font, var(--mono));
  color: var(--term-fg);
  --pad: 16px;
}
.term[style*="--knobs-accent"] {
  --term-act: var(--knobs-accent);
  --term-act-hi: var(--knobs-accent);
}
.term-drawer {
  position: absolute; inset: auto 0 0; height: var(--drawer); display: flex; flex-direction: column;
  background: var(--term-bg); border-top: 1px solid var(--term-line);
  translate: 0 100%; visibility: hidden; transition: translate .22s ease, visibility 0s .22s;
  padding-bottom: env(safe-area-inset-bottom);
}
.term.open .term-drawer { translate: 0 0; visibility: visible; transition: translate .22s ease; }
.term-drawer.no-anim { transition: none !important; }
.term-titlebar { display: none; }
button { font: inherit; color: inherit; background: none; border: 0; padding: 0; cursor: pointer; }
input, select { font: inherit; color: inherit; background: none; border: 0; padding: 0; }
.term-head { position: relative; display: flex; align-items: center; gap: 16px; padding: var(--pad) var(--pad) 10px; line-height: 1; }
/* Tabs that do not fit wrap onto another line rather than scroll out of sight. */
.term-tabs { display: flex; flex-wrap: wrap; gap: 8px 16px; flex: 0 1 auto; min-width: 0; }
.term-tab, .term-close { color: var(--term-act); }
.term-tab.active, .term-tab:hover, .term-close:hover { color: var(--term-act-hi); }
.term-close { margin-left: auto; font-size: 16px; line-height: 12px; }
.term-status { flex: 1; text-align: right; color: var(--term-fg); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.term-slash { background: var(--term-bg); border: 1px solid var(--term-line); border-radius: 4px; padding: 6px 0; }
.term-slash[hidden] { display: none; }
.term-empty { color: var(--term-dim); padding: 4px var(--pad); }
.term-body { flex: 1; min-height: 0; display: grid; grid-template-rows: minmax(0, 1fr); padding-bottom: var(--pad); }
.term-body > [hidden] { display: none !important; }
.term-vars { overflow-y: auto; overscroll-behavior: contain; min-height: 0; }
.term-params { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); grid-template-rows: minmax(0, 1fr); gap: 24px; min-height: 0; }
.term-viz { min-width: 0; min-height: 0; padding-right: var(--pad); }
.term-viz[hidden] { display: none !important; }
.viz-chart { width: 100%; height: 100%; min-height: 0; display: block; }
@media (max-width: 760px) {
  .term[data-edge="bottom"] .term-params,
  .term[data-edge="top"] .term-params { grid-template-columns: 1fr; }
  .term[data-edge="bottom"] .term-viz,
  .term[data-edge="top"] .term-viz { display: none; }
}
.term-row { display: grid; grid-template-columns: 18ch minmax(0, 24ch) 6ch; gap: 16px; align-items: center; padding: 1px var(--pad); white-space: nowrap; }
.term-key { color: var(--term-act); cursor: default; user-select: none; }
.term-row.changed .term-key, .term-row:hover .term-key { color: var(--term-act-hi); }
.term-about { display: none; }
.term-bar { position: relative; height: 14px; cursor: ew-resize; user-select: none; touch-action: none; outline: none; }
.term-bar::before { content: ''; position: absolute; inset: 6px 0; background: var(--term-line); }
.term-fill { position: absolute; left: 0; top: 6px; bottom: 6px; background: var(--term-fg); }
.term-bar:focus-visible::before { background: var(--term-dim); }
.term-toggle { justify-self: start; color: var(--term-act-hi); }
.term-toggle.off { color: var(--term-act); }
.term-toggle:focus-visible { outline: 1px solid var(--term-dim); outline-offset: 2px; }
.term-value { text-align: right; font-variant-numeric: tabular-nums; }
.term-row select, .term-row input[type="text"] { width: 100%; min-width: 0; }
.term-row input[type="color"] { width: 100%; height: 14px; }
.term-page-performance { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 24px; padding: 0 var(--pad); min-height: 0; }
.perf-stats { overflow-y: auto; overscroll-behavior: contain; min-height: 0; }
.perf-row { display: grid; grid-template-columns: 10ch minmax(0, 1fr); gap: 16px; white-space: nowrap; }
.perf-key { color: var(--term-fg); }
.perf-value { overflow: hidden; text-overflow: ellipsis; font-variant-numeric: tabular-nums; }
.perf-chart { width: 100%; height: 100%; min-height: 0; display: block; }
@media (max-width: 760px) {
  .term[data-edge="bottom"] .term-page-performance,
  .term[data-edge="top"] .term-page-performance { grid-template-columns: 1fr; }
  .term[data-edge="bottom"] .perf-chart,
  .term[data-edge="top"] .perf-chart { display: none; }
}
.term-console { position: relative; display: flex; flex-direction: column; min-height: 0; }
.term-slash { position: absolute; left: 8px; right: 8px; z-index: 2; }
.term-slash-item { display: grid; grid-template-columns: 7ch 13ch minmax(0, 1fr); gap: 10px; padding: 2px 10px; cursor: pointer; white-space: nowrap; }
.term-slash-item.active { background: var(--term-line); }
.term-slash-name { color: var(--term-act); }
.term-slash-usage, .term-slash-about { color: var(--term-dim); }
.term-slash-about { overflow: hidden; text-overflow: ellipsis; }
.term-log { flex: 1; overflow-y: auto; overscroll-behavior: contain; padding: 0 var(--pad); color: var(--term-dim); }
.term-line { white-space: pre-wrap; word-break: break-word; }
.term-line.cmd { color: var(--term-fg); }
.term-line.err { color: var(--term-err); }
.term-prompt { display: flex; gap: 8px; padding: 6px var(--pad) 0; color: var(--term-act); }
.term-prompt input { flex: 1; min-width: 0; font: inherit; color: var(--term-fg); background: none; border: 0; outline: none; caret-color: var(--term-fg); }
@media (max-width: 760px) {
  :host { --drawer: min(44vh, 320px); }
  .term[data-edge="bottom"] .term-row,
  .term[data-edge="top"] .term-row { grid-template-columns: 17ch minmax(0, 1fr) 5ch; gap: 12px; padding: 3px var(--pad); }
  .term[data-edge="bottom"] .term-status,
  .term[data-edge="top"] .term-status { display: none; }
  .term[data-edge="bottom"] .term-head,
  .term[data-edge="top"] .term-head { gap: 12px; }
  .term[data-edge="bottom"] .term-tabs,
  .term[data-edge="top"] .term-tabs { gap: 8px 12px; }
  .term[data-edge="bottom"] .term-prompt input,
  .term[data-edge="top"] .term-prompt input { font-size: 16px; }
}

/* --- Top, left, and right drawer orientations ----------------------------- */
.term[data-edge="top"] .term-drawer {
  inset: 0 0 auto;
  border-top: 0;
  border-bottom: 1px solid var(--term-line);
  translate: 0 -100%;
  padding-bottom: 0;
  padding-top: env(safe-area-inset-top);
}
.term[data-edge="top"].open .term-drawer {
  translate: 0 0;
}
.term[data-edge="left"],
.term[data-edge="right"] {
  height: 100%;
}
.term[data-edge="left"] .term-drawer,
.term[data-edge="right"] .term-drawer {
  inset: 0;
  width: 100%;
  height: 100%;
  border-top: 0;
  pointer-events: none;
}
.term[data-edge="left"] .term-drawer {
  border-right: 1px solid var(--term-line);
  translate: -100% 0;
}
.term[data-edge="right"] .term-drawer {
  border-left: 1px solid var(--term-line);
  translate: 100% 0;
}
.term[data-edge="left"].open .term-drawer,
.term[data-edge="right"].open .term-drawer {
  translate: 0 0;
  pointer-events: auto;
}
.term[data-edge="left"] .term-head,
.term[data-edge="right"] .term-head {
  gap: 8px;
  padding: 12px 12px 10px;
  border-bottom: 1px solid var(--term-hairline, var(--term-line));
  flex-shrink: 0;
}
.term[data-edge="left"] .term-tabs,
.term[data-edge="right"] .term-tabs {
  flex: 1;
  flex-wrap: nowrap;
  overflow-x: auto;
  gap: 12px;
  scrollbar-width: none;
}
.term[data-edge="left"] .term-tabs::-webkit-scrollbar,
.term[data-edge="right"] .term-tabs::-webkit-scrollbar {
  display: none;
}
.term[data-edge="left"] .term-tab,
.term[data-edge="right"] .term-tab {
  flex-shrink: 0;
  white-space: nowrap;
}
.term[data-edge="left"] .term-status,
.term[data-edge="right"] .term-status {
  display: none;
}
.term[data-edge="left"] .term-close,
.term[data-edge="right"] .term-close {
  flex-shrink: 0;
}
.term[data-edge="left"] .term-body,
.term[data-edge="right"] .term-body {
  padding-bottom: 0;
}
.term[data-edge="left"] .term-params,
.term[data-edge="right"] .term-params {
  display: flex;
  flex-direction: column;
  gap: 0;
  min-height: 0;
}
.term[data-edge="left"] .term-viz,
.term[data-edge="right"] .term-viz {
  order: -1;
  flex: 0 0 144px;
  padding: 12px 12px 10px;
  border-bottom: 1px solid var(--term-hairline, var(--term-line));
}
.term[data-edge="left"] .term-vars,
.term[data-edge="right"] .term-vars {
  flex: 1;
  min-height: 0;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.term[data-edge="left"] .term-empty,
.term[data-edge="right"] .term-empty {
  padding: 4px 0;
}
.term[data-edge="left"][data-theme="terminal"] .term-vars,
.term[data-edge="right"][data-theme="terminal"] .term-vars {
  gap: 4px;
}
.term[data-edge="left"][data-theme="terminal"] .term-row,
.term[data-edge="right"][data-theme="terminal"] .term-row {
  grid-template-columns: minmax(0, 13ch) minmax(0, 1fr) 7ch;
  gap: 10px;
  padding: 2px 0;
}
.term[data-edge="left"][data-theme="terminal"] .term-key,
.term[data-edge="right"][data-theme="terminal"] .term-key {
  overflow: hidden;
  text-overflow: ellipsis;
}
.term[data-edge="left"] .term-page-performance,
.term[data-edge="right"] .term-page-performance {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 12px;
}
.term[data-edge="left"] .perf-chart,
.term[data-edge="right"] .perf-chart {
  order: -1;
  flex: 0 0 124px;
  width: 100%;
  height: 124px;
}
.term[data-edge="left"] .perf-stats,
.term[data-edge="right"] .perf-stats {
  flex: 1;
  min-height: 0;
}
.term[data-edge="left"] .term-console,
.term[data-edge="right"] .term-console {
  padding: 10px 0 12px;
}
.term[data-edge="left"] .term-log,
.term[data-edge="right"] .term-log {
  padding: 0 12px;
}
.term[data-edge="left"] .term-prompt,
.term[data-edge="right"] .term-prompt {
  padding: 8px 12px 0;
  margin-top: 8px;
  border-top: 1px solid var(--term-hairline, var(--term-line));
}

/* --- Floating HUD form factor --------------------------------------------- */
.term[data-layout="hud"] .term-drawer {
  position: fixed;
  inset: 0;
  margin: auto;
  width: min(432px, calc(100vw - 32px));
  height: min(512px, calc(100dvh - 32px));
  border: 1px solid var(--term-border, var(--term-line));
  border-radius: var(--term-radius, 8px);
  box-shadow: var(--term-shadow, 0 12px 36px rgba(0, 0, 0, 0.45));
  overflow: hidden;
  padding-bottom: 0;
  translate: 0 6px;
  opacity: 0;
  pointer-events: none;
  visibility: hidden;
  transition: translate .16s ease, opacity .16s ease, visibility 0s .16s;
}
.term[data-layout="hud"][data-anchor="bottom-right"] .term-drawer { inset: auto 16px 16px auto; margin: 0; }
.term[data-layout="hud"][data-anchor="bottom-left"] .term-drawer { inset: auto auto 16px 16px; margin: 0; }
.term[data-layout="hud"][data-anchor="top-right"] .term-drawer { inset: 16px 16px auto auto; margin: 0; }
.term[data-layout="hud"][data-anchor="top-left"] .term-drawer { inset: 16px auto auto 16px; margin: 0; }
.term[data-layout="hud"].open .term-drawer {
  translate: 0 0;
  opacity: 1;
  pointer-events: auto;
  visibility: visible;
  transition: translate .16s ease, opacity .16s ease;
}
.term[data-layout="hud"] .term-drawer.dragging {
  transition: none;
}
.term[data-layout="hud"] .term-titlebar {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 12px;
  border-bottom: 1px solid var(--term-hairline, var(--term-line));
  cursor: grab;
  touch-action: none;
  user-select: none;
}
.term[data-layout="hud"] .term-drawer.dragging .term-titlebar {
  cursor: grabbing;
}
.term[data-layout="hud"] .term-title {
  color: var(--term-dim);
  flex-shrink: 0;
}
.term[data-layout="hud"] .term-hud-status {
  flex: 1;
  min-width: 0;
  text-align: right;
  color: var(--term-dim);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.term[data-layout="hud"] .term-hud-close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 9999px;
  color: var(--term-dim);
  flex-shrink: 0;
  transition: background .15s, color .15s;
}
.term[data-layout="hud"] .term-close-icon {
  width: 14px;
  height: 14px;
  display: block;
}
.term[data-layout="hud"] .term-hud-close:hover {
  background: var(--term-inner, var(--term-line));
  color: var(--term-fg);
}
.term[data-layout="hud"] .term-head {
  padding: 0 12px;
  gap: 0;
  border-bottom: 1px solid var(--term-hairline, var(--term-line));
  flex-shrink: 0;
}
.term[data-layout="hud"] .term-status,
.term[data-layout="hud"] .term-close {
  display: none;
}
.term[data-layout="hud"] .term-tabs {
  display: flex;
  flex-wrap: nowrap;
  overflow-x: auto;
  gap: 4px;
  width: 100%;
  scrollbar-width: none;
}
.term[data-layout="hud"] .term-tabs::-webkit-scrollbar {
  display: none;
}
.term[data-layout="hud"] .term-tab {
  position: relative;
  flex-shrink: 0;
  padding: 8px 8px;
  line-height: 1.4;
  white-space: nowrap;
}
.term[data-layout="hud"] .term-body {
  padding-bottom: 0;
}
.term[data-layout="hud"] .term-params {
  display: flex;
  flex-direction: column;
  gap: 0;
  min-height: 0;
}
.term[data-layout="hud"] .term-viz {
  order: -1;
  flex: 0 0 144px;
  padding: 12px 12px 10px;
  border-bottom: 1px solid var(--term-hairline, var(--term-line));
}
.term[data-layout="hud"] .term-vars {
  flex: 1;
  min-height: 0;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.term[data-layout="hud"] .term-empty {
  padding: 4px 0;
}
.term[data-layout="hud"][data-theme="terminal"] .term-vars {
  gap: 4px;
}
.term[data-layout="hud"][data-theme="terminal"] .term-row {
  grid-template-columns: minmax(0, 13ch) minmax(0, 1fr) 7ch;
  gap: 10px;
  padding: 2px 0;
}
.term[data-layout="hud"][data-theme="terminal"] .term-key {
  overflow: hidden;
  text-overflow: ellipsis;
}
.term[data-layout="hud"] .term-page-performance {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 12px;
}
.term[data-layout="hud"] .perf-chart {
  order: -1;
  flex: 0 0 124px;
  width: 100%;
  height: 124px;
}
.term[data-layout="hud"] .perf-stats {
  flex: 1;
  min-height: 0;
}
.term[data-layout="hud"] .term-console {
  padding: 10px 0 12px;
}
.term[data-layout="hud"] .term-log {
  padding: 0 12px;
}
.term[data-layout="hud"] .term-prompt {
  padding: 8px 12px 0;
  margin-top: 8px;
  border-top: 1px solid var(--term-hairline, var(--term-line));
}

/* --- Plank theme (Obsidian dark + Light) ---------------------------------- */
.term[data-theme="plank"] {
  --term-bg: #131313;
  --term-surface: rgba(19, 19, 19, 0.95);
  --term-fg: #ffffff;
  --term-body: #a8a8a8;
  --term-dim: #8a8a8a;
  --term-act: #a8a8a8;
  --term-act-hi: #ffffff;
  --term-line: rgba(255, 255, 255, 0.12);
  --term-hairline: rgba(255, 255, 255, 0.12);
  --term-border: #222222;
  --term-border-hover: rgba(255, 255, 255, 0.35);
  --term-border-focus: rgba(255, 255, 255, 0.6);
  --term-focus-ring: #4d8dff;
  --term-inner: #1b1b1b;
  --term-inner-2: #242424;
  --term-track: rgba(255, 255, 255, 0.16);
  --term-cta-bg: #ffffff;
  --term-cta-ink: #000000;
  --term-swatch-ring: rgba(255, 255, 255, 0.2);
  --term-err: #ff4d4d;
  --term-scroll: #2c2c2c;
  --term-scroll-hover: #464646;
  --term-radius: 12px;
  --term-shadow: 0 12px 36px rgba(0, 0, 0, 0.45);
  --plank-sans: "ABC Areal", -apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif;
  --plank-mono: "ABC Areal", ui-monospace, 'SF Mono', Menlo, monospace;
  font: 400 12px/1.45 var(--knobs-font, var(--plank-sans));
  font-synthesis: none;
  letter-spacing: 0.024em;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  color: var(--term-fg);
  color-scheme: dark;
  cursor: default;
  user-select: none;
}
.term[data-theme="plank"][style*="--knobs-accent"] {
  --term-cta-bg: var(--knobs-accent);
  --term-focus-ring: var(--knobs-accent);
}
.term[data-theme="plank"][data-scheme="light"] {
  --term-bg: #f7f7f7;
  --term-surface: rgba(248, 248, 248, 0.94);
  --term-fg: #111111;
  --term-body: #4a4a4a;
  --term-dim: #737373;
  --term-act: #4a4a4a;
  --term-act-hi: #111111;
  --term-line: rgba(0, 0, 0, 0.1);
  --term-hairline: rgba(0, 0, 0, 0.09);
  --term-border: #e0e0e0;
  --term-border-hover: rgba(0, 0, 0, 0.28);
  --term-border-focus: rgba(0, 0, 0, 0.55);
  --term-focus-ring: #2563eb;
  --term-inner: #ebebeb;
  --term-inner-2: #dfdfdf;
  --term-track: rgba(0, 0, 0, 0.13);
  --term-cta-bg: #111111;
  --term-cta-ink: #ffffff;
  --term-swatch-ring: rgba(0, 0, 0, 0.18);
  --term-err: #dc2626;
  --term-scroll: #cccccc;
  --term-scroll-hover: #a8a8a8;
  --term-shadow: 0 12px 36px rgba(0, 0, 0, 0.12), 0 1px 3px rgba(0, 0, 0, 0.06);
  color-scheme: light;
}
.term[data-theme="plank"] .term-drawer {
  background: var(--term-surface);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
}
.term[data-theme="plank"] button:focus-visible,
.term[data-theme="plank"] .term-tab:focus-visible {
  outline: 2px solid var(--term-focus-ring);
  outline-offset: 2px;
}
.term[data-theme="plank"][data-edge="bottom"] .term-drawer {
  border-top: 1px solid var(--term-border);
}
.term[data-theme="plank"][data-edge="top"] .term-drawer {
  border-top: 0;
  border-bottom: 1px solid var(--term-border);
}
.term[data-theme="plank"][data-edge="left"] .term-drawer {
  border-top: 0;
  border-right: 1px solid var(--term-border);
}
.term[data-theme="plank"][data-edge="right"] .term-drawer {
  border-top: 0;
  border-left: 1px solid var(--term-border);
}
.term[data-theme="plank"][data-layout="drawer"] .term-head {
  padding: 0 var(--pad);
  border-bottom: 1px solid var(--term-hairline);
}
.term[data-theme="plank"][data-edge="left"] .term-head,
.term[data-theme="plank"][data-edge="right"] .term-head {
  padding: 0 12px;
}
.term[data-theme="plank"][data-layout="drawer"] .term-tabs {
  gap: 4px;
}
.term[data-theme="plank"][data-layout="drawer"] .term-tab {
  position: relative;
  padding: 10px 8px;
}
.term[data-theme="plank"][data-layout="drawer"] .term-vars {
  padding: 10px var(--pad);
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.term[data-theme="plank"][data-edge="left"] .term-vars,
.term[data-theme="plank"][data-edge="right"] .term-vars {
  padding: 12px;
}
.term[data-theme="plank"][data-edge="bottom"] .term-viz,
.term[data-theme="plank"][data-edge="top"] .term-viz {
  padding: 10px var(--pad) 0 0;
}
.term[data-theme="plank"] .term-tab {
  color: var(--term-dim);
  transition: color .15s;
}
.term[data-theme="plank"] .term-tab:hover {
  color: var(--term-body);
}
.term[data-theme="plank"] .term-tab.active {
  color: var(--term-fg);
}
.term[data-theme="plank"] .term-tab.active::after {
  content: '';
  position: absolute;
  left: 4px;
  right: 4px;
  bottom: 0;
  height: 1px;
  background: var(--term-fg);
}
.term[data-theme="plank"][data-layout="drawer"] .term-close {
  color: var(--term-dim);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 9999px;
  transition: background .15s, color .15s;
}
.term[data-theme="plank"][data-layout="drawer"] .term-close:hover {
  background: var(--term-inner);
  color: var(--term-fg);
}
.term[data-theme="plank"] .term-vars,
.term[data-theme="plank"] .term-log,
.term[data-theme="plank"] .perf-stats {
  scrollbar-width: thin;
  scrollbar-color: var(--term-scroll) transparent;
}
.term[data-theme="plank"] .term-vars::-webkit-scrollbar,
.term[data-theme="plank"] .term-log::-webkit-scrollbar,
.term[data-theme="plank"] .perf-stats::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}
.term[data-theme="plank"] .term-vars::-webkit-scrollbar-track,
.term[data-theme="plank"] .term-log::-webkit-scrollbar-track,
.term[data-theme="plank"] .perf-stats::-webkit-scrollbar-track {
  background: transparent;
}
.term[data-theme="plank"] .term-vars::-webkit-scrollbar-thumb,
.term[data-theme="plank"] .term-log::-webkit-scrollbar-thumb,
.term[data-theme="plank"] .perf-stats::-webkit-scrollbar-thumb {
  background: var(--term-scroll);
  border-radius: 9999px;
}
.term[data-theme="plank"] .term-vars::-webkit-scrollbar-thumb:hover,
.term[data-theme="plank"] .term-log::-webkit-scrollbar-thumb:hover,
.term[data-theme="plank"] .perf-stats::-webkit-scrollbar-thumb:hover {
  background: var(--term-scroll-hover);
}
.term[data-theme="plank"] .term-row {
  display: flex;
  padding: 0;
  white-space: normal;
}
.term[data-theme="plank"] .term-row-inline {
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.term[data-theme="plank"] .term-row-stack {
  flex-direction: column;
  align-items: stretch;
  gap: 6px;
}
.term[data-theme="plank"] .term-row-slider {
  gap: 2px;
}
.term[data-theme="plank"] .term-row-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.term[data-theme="plank"] .term-meta,
.term[data-theme="plank"] .term-row-right {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
.term[data-theme="plank"] .term-key {
  color: var(--term-dim);
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  transition: color .15s;
}
.term[data-theme="plank"] .term-row.changed .term-key,
.term[data-theme="plank"] .term-row:hover .term-key {
  color: var(--term-body);
}
.term[data-theme="plank"] .term-reset {
  display: none;
  flex-shrink: 0;
  font-size: 11px;
  color: var(--term-dim);
  text-decoration: underline;
  text-decoration-color: var(--term-border-hover);
  text-underline-offset: 2px;
  transition: color .15s;
}
.term[data-theme="plank"] .term-row.changed .term-reset {
  display: inline;
}
.term[data-theme="plank"] .term-reset:hover {
  color: var(--term-fg);
}
.term[data-theme="plank"] .term-pills {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 4px;
  flex-shrink: 0;
}
.term[data-theme="plank"] .term-pill {
  min-height: 24px;
  border-radius: 9999px;
  padding: 4px 10px;
  background: var(--term-inner);
  color: var(--term-body);
  line-height: 1.2;
  white-space: nowrap;
  transition: background .15s, color .15s;
}
.term[data-theme="plank"] .term-pill:not(.active):hover {
  background: var(--term-inner-2);
  color: var(--term-fg);
}
.term[data-theme="plank"] .term-pill.active {
  background: var(--term-cta-bg);
  color: var(--term-cta-ink);
}
.term[data-theme="plank"] .term-select-wrap {
  position: relative;
  width: 100%;
}
.term[data-theme="plank"] .term-row select {
  width: 100%;
  min-height: 32px;
  appearance: none;
  -webkit-appearance: none;
  border-radius: 8px;
  border: 1px solid var(--term-border);
  background: var(--term-inner);
  color: var(--term-fg);
  padding: 6px 32px 6px 10px;
  cursor: pointer;
  outline: none;
  transition: border-color .15s;
}
.term[data-theme="plank"] .term-row select option {
  background: var(--term-bg);
  color: var(--term-fg);
}
.term[data-theme="plank"] .term-row select:hover {
  border-color: var(--term-border-hover);
}
.term[data-theme="plank"] .term-row select:focus-visible {
  border-color: var(--term-border-focus);
}
.term[data-theme="plank"] .term-chevron {
  position: absolute;
  top: 50%;
  right: 10px;
  width: 14px;
  height: 14px;
  transform: translateY(-50%);
  pointer-events: none;
  color: var(--term-dim);
}
.term[data-theme="plank"] .term-row input[type="text"] {
  width: 100%;
  min-height: 32px;
  border-radius: 8px;
  border: 1px solid var(--term-border);
  background: var(--term-inner);
  color: var(--term-fg);
  padding: 6px 10px;
  outline: none;
  cursor: text;
  user-select: text;
  transition: border-color .15s;
}
.term[data-theme="plank"] .term-row input[type="text"]:hover {
  border-color: var(--term-border-hover);
}
.term[data-theme="plank"] .term-row input[type="text"]:focus-visible {
  border-color: var(--term-border-focus);
}
.term[data-theme="plank"] .term-color-control {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
  min-height: 24px;
  padding: 3px 10px 3px 6px;
  border-radius: 9999px;
  background: var(--term-inner);
  cursor: pointer;
  transition: background .15s;
}
.term[data-theme="plank"] .term-color-control:hover {
  background: var(--term-inner-2);
}
.term[data-theme="plank"] .term-row input[type="color"] {
  width: 14px;
  height: 14px;
  padding: 0;
  border: 0;
  border-radius: 9999px;
  background: transparent;
  box-shadow: 0 0 0 1px var(--term-swatch-ring);
  cursor: pointer;
  overflow: hidden;
  flex-shrink: 0;
}
.term[data-theme="plank"] .term-row input[type="color"]::-webkit-color-swatch-wrapper {
  padding: 0;
}
.term[data-theme="plank"] .term-row input[type="color"]::-webkit-color-swatch {
  border: 0;
  border-radius: 9999px;
}
.term[data-theme="plank"] .term-value {
  color: var(--term-fg);
  font-variant-numeric: tabular-nums;
}
.term[data-theme="plank"] .term-value:empty {
  display: none;
}
.term[data-theme="plank"] .term-color-control .term-value {
  font-family: var(--plank-mono);
  font-variation-settings: "MONO" 100, "wght" 400;
  font-size: 11px;
  letter-spacing: 0;
  color: var(--term-body);
}
.term[data-theme="plank"] .term-color-control:hover .term-value {
  color: var(--term-fg);
}
.term[data-theme="plank"] .term-bar {
  height: 20px;
  width: calc(100% - 12px);
  margin: 0 6px;
  cursor: pointer;
}
.term[data-theme="plank"] .term-bar::before {
  inset: 8px 0;
  height: 4px;
  border-radius: 9999px;
  background: var(--term-track);
}
.term[data-theme="plank"] .term-fill {
  top: 8px;
  bottom: auto;
  height: 4px;
  border-radius: 9999px;
  background: var(--term-cta-bg);
}
.term[data-theme="plank"] .term-thumb {
  position: absolute;
  right: -6px;
  top: 50%;
  width: 12px;
  height: 12px;
  border-radius: 9999px;
  transform: translateY(-50%);
  background: var(--term-cta-bg);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.38);
  transition: transform .12s ease;
}
.term[data-theme="plank"] .term-bar:hover .term-thumb,
.term[data-theme="plank"] .term-bar:active .term-thumb {
  transform: translateY(-50%) scale(1.14);
}
.term[data-theme="plank"] .term-bar:focus-visible .term-thumb {
  outline: 2px solid var(--term-focus-ring);
  outline-offset: 2px;
}
.term[data-theme="plank"] .term-console {
  font-family: var(--plank-mono);
  font-variation-settings: "MONO" 100, "wght" 400;
  letter-spacing: 0;
}
.term[data-theme="plank"] .term-log {
  user-select: text;
  cursor: text;
}
.term[data-theme="plank"] .term-slash {
  left: 12px;
  right: 12px;
  padding: 4px;
  background: var(--term-bg);
  border: 1px solid var(--term-border);
  border-radius: 10px;
  box-shadow: var(--term-shadow);
}
.term[data-theme="plank"] .term-slash-item {
  display: flex;
  align-items: baseline;
  gap: 8px;
  padding: 5px 8px;
  border-radius: 6px;
}
.term[data-theme="plank"] .term-slash-item.active {
  background: var(--term-inner-2);
}
.term[data-theme="plank"] .term-slash-name {
  color: var(--term-fg);
  flex-shrink: 0;
}
.term[data-theme="plank"] .term-slash-usage {
  color: var(--term-dim);
  flex-shrink: 0;
}
.term[data-theme="plank"] .term-slash-usage:empty {
  display: none;
}
.term[data-theme="plank"] .term-slash-about {
  color: var(--term-dim);
  margin-left: auto;
  min-width: 0;
  text-align: right;
  overflow: hidden;
  text-overflow: ellipsis;
}
.term[data-theme="plank"] .term-prompt {
  color: var(--term-dim);
  align-items: center;
}
.term[data-theme="plank"] .term-prompt input {
  color: var(--term-fg);
  cursor: text;
  user-select: text;
}
.term[data-theme="plank"][data-layout="hud"] .perf-chart,
.term[data-theme="plank"][data-edge="left"] .perf-chart,
.term[data-theme="plank"][data-edge="right"] .perf-chart {
  border-radius: 8px;
  background: var(--term-inner);
  border: 1px solid var(--term-border);
}
.term[data-theme="plank"] .perf-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 5px 0;
  border-bottom: 1px solid var(--term-hairline);
}
.term[data-theme="plank"] .perf-row:last-child {
  border-bottom: 0;
}
.term[data-theme="plank"] .perf-key {
  color: var(--term-dim);
}
.term[data-theme="plank"] .perf-value {
  color: var(--term-fg);
  font-family: var(--plank-mono);
  font-variation-settings: "MONO" 100, "wght" 400;
  letter-spacing: 0;
}
.term[data-theme="plank"] .term-changes-line {
  font-family: var(--plank-mono);
  font-variation-settings: "MONO" 100, "wght" 400;
  letter-spacing: 0;
  color: var(--term-body);
}

/* --- Floating trigger chip ------------------------------------------------ */
.term-trigger {
  position: fixed;
  right: 16px;
  bottom: 16px;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 6px 12px;
  border-radius: 9999px;
  background: var(--term-bg);
  color: var(--term-fg);
  border: 1px solid var(--term-line);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
  pointer-events: auto;
  z-index: 1;
  transition: opacity .15s, transform .15s, border-color .15s, background .15s;
}
.term-trigger[hidden],
.term.open .term-trigger {
  display: none;
}
.term-trigger[data-variant="corner"] {
  right: 0;
  bottom: 0;
  border-radius: 8px 0 0 0;
  border-right: 0;
  border-bottom: 0;
}
.term-trigger-dot {
  width: 6px;
  height: 6px;
  border-radius: 9999px;
  background: var(--term-act);
  flex-shrink: 0;
}
.term-trigger:hover {
  border-color: var(--term-act);
}
.term[data-theme="plank"] .term-trigger {
  background: var(--term-surface);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid var(--term-border);
  box-shadow: var(--term-shadow);
  color: var(--term-body);
}
.term[data-theme="plank"] .term-trigger-dot {
  background: var(--term-cta-bg);
}
.term[data-theme="plank"] .term-trigger:hover {
  border-color: var(--term-border-hover);
  color: var(--term-fg);
}

/* --- Built-in utility pages (changes, presets, settings, notes, debug) ---- */
.term-page-changes,
.term-page-presets,
.term-page-settings,
.term-page-notes,
.term-page-debug {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 0 var(--pad);
  min-height: 0;
  overflow: hidden;
}
.term[data-layout="hud"] .term-page-changes,
.term[data-layout="hud"] .term-page-presets,
.term[data-layout="hud"] .term-page-settings,
.term[data-layout="hud"] .term-page-notes,
.term[data-layout="hud"] .term-page-debug,
.term[data-edge="left"] .term-page-changes,
.term[data-edge="left"] .term-page-presets,
.term[data-edge="left"] .term-page-settings,
.term[data-edge="left"] .term-page-notes,
.term[data-edge="left"] .term-page-debug,
.term[data-edge="right"] .term-page-changes,
.term[data-edge="right"] .term-page-presets,
.term[data-edge="right"] .term-page-settings,
.term[data-edge="right"] .term-page-notes,
.term[data-edge="right"] .term-page-debug {
  padding: 12px;
}
.term[data-theme="plank"][data-edge="bottom"] .term-page-changes,
.term[data-theme="plank"][data-edge="bottom"] .term-page-presets,
.term[data-theme="plank"][data-edge="bottom"] .term-page-settings,
.term[data-theme="plank"][data-edge="bottom"] .term-page-notes,
.term[data-theme="plank"][data-edge="bottom"] .term-page-debug,
.term[data-theme="plank"][data-edge="top"] .term-page-changes,
.term[data-theme="plank"][data-edge="top"] .term-page-presets,
.term[data-theme="plank"][data-edge="top"] .term-page-settings,
.term[data-theme="plank"][data-edge="top"] .term-page-notes,
.term[data-theme="plank"][data-edge="top"] .term-page-debug {
  padding: 10px var(--pad) 0;
}
.kp-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-shrink: 0;
}
.kp-count,
.kp-label {
  color: var(--term-dim);
}
.kp-list {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.kp-empty {
  color: var(--term-dim);
  padding: 4px 0;
}
.kp-actions,
.kp-group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}
.kp-btn,
.kp-chip {
  padding: 3px 10px;
  border-radius: 4px;
  border: 1px solid var(--term-line);
  color: var(--term-act);
  line-height: 1.3;
  transition: background .15s, color .15s, border-color .15s;
}
.kp-btn:hover:not(:disabled),
.kp-chip:hover {
  border-color: var(--term-act);
  color: var(--term-act-hi);
}
.kp-btn:disabled {
  opacity: 0.4;
  cursor: default;
}
.kp-chip.active,
.kp-btn-primary {
  border-color: var(--term-act);
  color: var(--term-act-hi);
  background: rgba(232, 197, 71, 0.12);
}
.kp-link {
  color: var(--term-dim);
  text-decoration: underline;
  text-underline-offset: 2px;
  font-size: 11px;
  flex-shrink: 0;
}
.kp-link:hover {
  color: var(--term-fg);
}
.kp-diff-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 5px 0;
  border-bottom: 1px solid var(--term-hairline, var(--term-line));
}
.kp-diff-row:last-child {
  border-bottom: 0;
}
.kp-diff-main {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.kp-diff-path {
  color: var(--term-act);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.kp-diff-vals {
  color: var(--term-fg);
  font-variant-numeric: tabular-nums;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.kp-preset {
  display: flex;
  align-items: center;
  gap: 6px;
  border: 1px solid var(--term-line);
  border-radius: 6px;
  padding: 2px 6px 2px 10px;
  transition: border-color .15s, background .15s;
}
.kp-preset.active {
  border-color: var(--term-act);
  background: rgba(232, 197, 71, 0.08);
}
.kp-preset-btn {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  text-align: left;
  padding: 5px 0;
  gap: 1px;
}
.kp-preset-name {
  color: var(--term-fg);
}
.kp-preset-about {
  color: var(--term-dim);
  font-size: 11px;
}
.kp-preset-del {
  width: 22px;
  height: 22px;
  border-radius: 9999px;
  color: var(--term-dim);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.kp-preset-del:hover {
  color: var(--term-err);
  background: var(--term-line);
}
.kp-snapshot {
  display: flex;
  gap: 6px;
  flex-shrink: 0;
  padding-top: 6px;
  border-top: 1px solid var(--term-hairline, var(--term-line));
}
.kp-input {
  flex: 1;
  min-width: 0;
  padding: 4px 8px;
  border: 1px solid var(--term-line);
  border-radius: 4px;
  color: var(--term-fg);
  outline: none;
}
.kp-input:focus {
  border-color: var(--term-act);
}
.kp-section {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.kp-toggle-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.kp-textarea {
  flex: 1;
  min-height: 0;
  width: 100%;
  resize: none;
  padding: 8px 10px;
  border: 1px solid var(--term-line);
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.03);
  color: var(--term-fg);
  font: inherit;
  outline: none;
  cursor: text;
  user-select: text;
}
.kp-textarea:focus {
  border-color: var(--term-act);
}

/* Plank theme polish for built-in utility pages */
.term[data-theme="plank"] .kp-btn,
.term[data-theme="plank"] .kp-chip {
  min-height: 24px;
  border: 0;
  border-radius: 9999px;
  padding: 4px 10px;
  background: var(--term-inner);
  color: var(--term-body);
}
.term[data-theme="plank"] .kp-btn:hover:not(:disabled),
.term[data-theme="plank"] .kp-chip:not(.active):hover {
  background: var(--term-inner-2);
  color: var(--term-fg);
}
.term[data-theme="plank"] .kp-chip.active,
.term[data-theme="plank"] .kp-btn-primary {
  background: var(--term-cta-bg);
  color: var(--term-cta-ink);
}
.term[data-theme="plank"] .kp-diff-path {
  color: var(--term-dim);
}
.term[data-theme="plank"] .kp-diff-vals {
  font-family: var(--plank-mono);
  font-variation-settings: "MONO" 100, "wght" 400;
  letter-spacing: 0;
  color: var(--term-fg);
}
.term[data-theme="plank"] .kp-preset {
  border: 1px solid var(--term-border);
  border-radius: 8px;
  background: var(--term-inner);
}
.term[data-theme="plank"] .kp-preset:hover {
  border-color: var(--term-border-hover);
}
.term[data-theme="plank"] .kp-preset.active {
  border-color: var(--term-cta-bg);
  background: var(--term-inner-2);
}
.term[data-theme="plank"] .kp-input,
.term[data-theme="plank"] .kp-textarea {
  border: 1px solid var(--term-border);
  border-radius: 8px;
  background: var(--term-inner);
  color: var(--term-fg);
  cursor: text;
  user-select: text;
}
.term[data-theme="plank"] .kp-input:focus,
.term[data-theme="plank"] .kp-textarea:focus {
  border-color: var(--term-border-focus);
}
.term[data-theme="plank"] .kp-list {
  scrollbar-width: thin;
  scrollbar-color: var(--term-scroll) transparent;
}
.term[data-theme="plank"] .kp-list::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}
.term[data-theme="plank"] .kp-list::-webkit-scrollbar-thumb {
  background: var(--term-scroll);
  border-radius: 9999px;
}
`;
