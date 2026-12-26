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
  --term-pass: #4ade80;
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
button { font: inherit; color: inherit; letter-spacing: inherit; background: none; border: 0; padding: 0; cursor: pointer; }
input, select, textarea { font: inherit; color: inherit; letter-spacing: inherit; background: none; border: 0; padding: 0; }
.term-head { position: relative; display: flex; align-items: center; gap: 16px; padding: var(--pad) var(--pad) 10px; line-height: 1; }
/* Tabs that do not fit wrap onto another line rather than scroll out of sight. */
.term-tabs { display: flex; flex-wrap: wrap; gap: 8px 16px; flex: 0 1 auto; min-width: 0; }
.term-tab, .term-close { color: var(--term-act); }
.term-tab { text-transform: lowercase; }
.term-tab.active, .term-tab:hover, .term-close:hover { color: var(--term-act-hi); }
.term-head-actions { margin-left: auto; display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0; }
.term-close { font-size: 16px; line-height: 12px; }
.term-icon { width: 12px; height: 12px; display: block; flex-shrink: 0; }
.term-icon-play { width: 10px; height: 10px; }
.term-copy-defaults {
  display: inline-grid;
  place-items: center;
  height: 24px;
  padding: 0 10px;
  border-radius: 9999px;
  color: var(--term-dim);
  font-size: 11px;
  line-height: 1;
  white-space: nowrap;
  flex-shrink: 0;
  transition: background .15s, color .15s;
}
.term-copy-defaults:hover { background: var(--term-inner, var(--term-line)); color: var(--term-fg); }
.term-copy-defaults.copied { background: var(--term-inner, var(--term-line)); color: var(--term-pass); }
.term-copy-stable {
  display: inline-grid;
  place-items: center;
}
.term-copy-idle, .term-copy-done {
  grid-area: 1 / 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
}
.term-copy-done {
  visibility: hidden;
  opacity: 0;
}
.term-copy-stable.copied .term-copy-idle {
  visibility: hidden;
  opacity: 0;
}
.term-copy-stable.copied .term-copy-done {
  visibility: visible;
  opacity: 1;
}
.term-action-icon[hidden], .term-footer[hidden],
.term-preview[hidden], .term-row[hidden],
.term-section-head[hidden], .term-readout[hidden],
.term-dial-value[hidden], .term-dial-input[hidden] { display: none !important; }
.term-reset-all, .term-head-reset-all, .term-action-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  border-radius: 9999px;
  color: var(--term-dim);
  flex-shrink: 0;
  transition: background .15s, color .15s, opacity .12s;
}
.term-reset-all, .term-head-reset-all, .term-sub-reset {
  visibility: hidden;
  opacity: 0;
  pointer-events: none;
}
.term-reset-all.is-visible, .term-head-reset-all.is-visible, .term-sub-reset.is-visible {
  visibility: visible;
  opacity: 1;
  pointer-events: auto;
}
.term-reset-all:hover, .term-head-reset-all:hover, .term-action-icon:hover {
  background: var(--term-inner, var(--term-line));
  color: var(--term-fg);
}
.term-title-group { display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0; }
.term-titlebar-actions { display: inline-flex; align-items: center; gap: 4px; flex-shrink: 0; }
.term-footer {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  padding: 5px 10px;
  border-top: 1px solid var(--term-hairline, var(--term-line));
  color: var(--term-dim);
  font-size: 11px;
  line-height: 1.3;
  user-select: none;
}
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
.perf-body { display: flex; flex-direction: column; gap: 10px; min-height: 0; overflow-y: auto; overscroll-behavior: contain; }
.perf-stats { overflow-y: auto; overscroll-behavior: contain; min-height: 0; }
.perf-row { display: grid; grid-template-columns: 10ch minmax(0, 1fr); gap: 16px; white-space: nowrap; }
.perf-key { color: var(--term-fg); }
.perf-value { overflow: hidden; text-overflow: ellipsis; font-variant-numeric: tabular-nums; }
.perf-preview { display: flex; flex-direction: column; min-height: 0; padding: 2px 0 8px; }
.perf-preview .term-preview-frame { flex: 1; display: flex; flex-direction: column; min-height: 0; }
.perf-stage { flex: 1; min-height: 0; cursor: pointer; }
.perf-chart { width: 100%; height: 100%; min-height: 0; display: block; }
.perf-pause.term-copy-stable { display: inline-grid; place-items: center; }
.perf-pause.is-paused { color: var(--term-fg); }
@media (max-width: 760px) {
  .term[data-edge="bottom"] .term-page-performance,
  .term[data-edge="top"] .term-page-performance { grid-template-columns: 1fr; }
  .term[data-edge="bottom"] .perf-preview,
  .term[data-edge="top"] .perf-preview { display: none; }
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
  .term[data-edge="top"] .term-head { gap: 6px; padding-left: 12px; padding-right: 12px; }
  .term[data-edge="bottom"] .term-head-actions,
  .term[data-edge="top"] .term-head-actions { gap: 4px; }
  .term[data-edge="bottom"] .term-head-reset-all:not(.is-visible),
  .term[data-edge="top"] .term-head-reset-all:not(.is-visible) { display: none; }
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
  gap: 0;
  padding: 0;
}
.term[data-edge="left"] .perf-preview,
.term[data-edge="right"] .perf-preview {
  order: -1;
  flex: 0 0 auto;
  padding: 12px 12px 10px;
  border-bottom: 1px solid var(--term-hairline, var(--term-line));
}
.term[data-edge="left"] .perf-stage,
.term[data-edge="right"] .perf-stage {
  flex: 0 0 124px;
  height: 124px;
}
.term[data-edge="left"] .perf-body,
.term[data-edge="right"] .perf-body {
  flex: 1;
  min-height: 0;
  padding: 12px;
}
.term[data-edge="left"] .perf-stats,
.term[data-edge="right"] .perf-stats {
  flex: 0 0 auto;
  overflow: visible;
}
.term[data-edge="left"] .perf-actions,
.term[data-edge="right"] .perf-actions {
  flex-shrink: 0;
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
.term[data-layout="hud"] .term-head-actions,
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
  gap: 0;
  padding: 0;
}
.term[data-layout="hud"] .perf-preview {
  order: -1;
  flex: 0 0 auto;
  padding: 12px 12px 10px;
  border-bottom: 1px solid var(--term-hairline, var(--term-line));
}
.term[data-layout="hud"] .perf-stage {
  flex: 0 0 124px;
  height: 124px;
}
.term[data-layout="hud"] .perf-body {
  flex: 1;
  min-height: 0;
  padding: 12px;
}
.term[data-layout="hud"] .perf-stats {
  flex: 0 0 auto;
  overflow: visible;
}
.term[data-layout="hud"] .perf-actions {
  flex-shrink: 0;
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
  --term-well: #000000;
  --term-surface: rgba(19, 19, 19, 0.95);
  --term-fg: #ffffff;
  --term-body: #a8a8a8;
  --term-dim: #8a8a8a;
  --term-faint: #777777;
  --term-act: #a8a8a8;
  --term-act-hi: #ffffff;
  --term-line: rgba(255, 255, 255, 0.12);
  --term-hairline: rgba(255, 255, 255, 0.12);
  --term-border: #222222;
  --term-border-hover: rgba(255, 255, 255, 0.35);
  --term-border-focus: rgba(255, 255, 255, 0.6);
  --term-tile-border: rgba(255, 255, 255, 0.08);
  --term-tile-border-hover: rgba(255, 255, 255, 0.25);
  --term-focus-ring: #4d8dff;
  --term-inner: #1b1b1b;
  --term-inner-2: #242424;
  --term-track: rgba(255, 255, 255, 0.14);
  --term-cta-bg: #ffffff;
  --term-cta-ink: #000000;
  --term-swatch-ring: rgba(255, 255, 255, 0.2);
  --term-err: #ff4d4d;
  --term-pass: #00e58a;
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
.term[data-theme="plank"] * {
  font-weight: 400;
}
.term[data-theme="plank"][style*="--knobs-accent"] {
  --term-cta-bg: var(--knobs-accent);
  --term-focus-ring: var(--knobs-accent);
}
.term[data-theme="plank"][data-scheme="light"] {
  --term-bg: #f7f7f7;
  --term-well: #ffffff;
  --term-surface: rgba(248, 248, 248, 0.94);
  --term-fg: #111111;
  --term-body: #4a4a4a;
  --term-dim: #737373;
  --term-faint: #9a9a9a;
  --term-act: #4a4a4a;
  --term-act-hi: #111111;
  --term-line: rgba(0, 0, 0, 0.1);
  --term-hairline: rgba(0, 0, 0, 0.09);
  --term-border: #e0e0e0;
  --term-border-hover: rgba(0, 0, 0, 0.28);
  --term-border-focus: rgba(0, 0, 0, 0.55);
  --term-tile-border: rgba(0, 0, 0, 0.08);
  --term-tile-border-hover: rgba(0, 0, 0, 0.22);
  --term-focus-ring: #2563eb;
  --term-inner: #ebebeb;
  --term-inner-2: #dfdfdf;
  --term-track: rgba(0, 0, 0, 0.14);
  --term-cta-bg: #111111;
  --term-cta-ink: #ffffff;
  --term-swatch-ring: rgba(0, 0, 0, 0.18);
  --term-err: #dc2626;
  --term-pass: #15803d;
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
.term[data-theme="plank"][data-layout="hud"] .term-head {
  padding: 0;
  border-bottom: 0;
}
.term[data-theme="plank"][data-layout="drawer"] .term-head {
  padding: 0 var(--pad);
  border-bottom: 1px solid var(--term-hairline);
}
.term[data-theme="plank"][data-edge="left"] .term-head,
.term[data-theme="plank"][data-edge="right"] .term-head {
  padding: 0 12px;
}
.term[data-theme="plank"] .term-tabs {
  gap: 16px;
}
.term[data-theme="plank"][data-layout="hud"] .term-tabs {
  gap: 16px;
  padding: 0 12px;
  box-shadow: inset 0 -1px 0 var(--term-hairline);
}
.term[data-theme="plank"][data-layout="hud"] .term-tab {
  padding: 8px 0;
  line-height: 1.45;
}
.term[data-theme="plank"][data-layout="drawer"] .term-tab {
  position: relative;
  padding: 9px 0;
  line-height: 1.45;
}
.term[data-theme="plank"][data-layout="drawer"] .term-vars {
  padding: 12px var(--pad);
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.term[data-theme="plank"][data-layout="hud"] .term-vars,
.term[data-theme="plank"][data-edge="left"] .term-vars,
.term[data-theme="plank"][data-edge="right"] .term-vars {
  padding: 12px;
  gap: 14px;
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
  left: 0;
  right: 0;
  bottom: 0;
  height: 1px;
  background: var(--term-fg);
}
.term[data-theme="plank"] .term-copy-defaults {
  height: 24px;
  padding: 0 9px;
  font-size: 11px;
  color: var(--term-body);
}
.term[data-theme="plank"] .term-copy-defaults.copied {
  color: var(--term-pass);
}
.term[data-theme="plank"] .term-reset-all,
.term[data-theme="plank"] .term-head-reset-all,
.term[data-theme="plank"] .term-action-icon {
  color: var(--term-faint);
}
.term[data-theme="plank"] .term-reset-all:hover,
.term[data-theme="plank"] .term-head-reset-all:hover,
.term[data-theme="plank"] .term-action-icon:hover {
  color: var(--term-fg);
}
.term[data-theme="plank"] .term-footer {
  color: var(--term-faint);
  font-size: 12px;
  padding: 5px 10px;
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
  min-height: 18px;
}
.term[data-theme="plank"] .term-meta,
.term[data-theme="plank"] .term-row-right {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  min-height: 18px;
}
.term[data-theme="plank"] .term-key {
  color: var(--term-dim);
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.term[data-theme="plank"] .term-reset {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 16px;
  height: 16px;
  border-radius: 9999px;
  color: var(--term-faint);
  visibility: hidden;
  opacity: 0;
  pointer-events: none;
  transition: background .15s, color .15s, opacity .12s;
}
.term[data-theme="plank"] .term-row.changed .term-reset {
  visibility: visible;
  opacity: 1;
  pointer-events: auto;
}
.term[data-theme="plank"] .term-reset:hover {
  background: var(--term-inner);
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
  line-height: 1.45;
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
.term[data-theme="plank"] .term-range {
  display: block;
  width: 100%;
  height: 20px;
  margin: 0;
  padding: 0;
  background: transparent;
  accent-color: var(--term-cta-bg);
  cursor: pointer;
}
.term[data-theme="plank"] .term-bar {
  height: 20px;
  width: 100%;
  margin: 0;
  cursor: pointer;
}
.term[data-theme="plank"] .term-bar::before {
  inset: 9px 0;
  height: 2px;
  border-radius: 9999px;
  background: var(--term-track);
}
.term[data-theme="plank"] .term-fill {
  top: 9px;
  bottom: auto;
  height: 2px;
  border-radius: 9999px;
  background: var(--term-cta-bg);
}
.term[data-theme="plank"] .term-thumb {
  position: absolute;
  right: -5px;
  top: 50%;
  width: 10px;
  height: 10px;
  border-radius: 9999px;
  transform: translateY(-50%);
  background: var(--term-cta-bg);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.38);
  transition: transform .14s cubic-bezier(0.22, 1, 0.36, 1);
}
.term[data-theme="plank"] .term-bar:hover .term-thumb,
.term[data-theme="plank"] .term-bar:active .term-thumb {
  transform: translateY(-50%) scale(1.2);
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
.term[data-theme="plank"] .perf-row {
  display: grid;
  grid-template-columns: 9ch minmax(0, 1fr);
  align-items: baseline;
  gap: 12px;
  padding: 2px 0;
  white-space: nowrap;
}
.term[data-theme="plank"] .perf-key {
  color: var(--term-dim);
  font-family: var(--plank-mono);
  font-variation-settings: "MONO" 100, "wght" 400;
  font-size: 11px;
  letter-spacing: 0;
}
.term[data-theme="plank"] .perf-value {
  color: var(--term-fg);
  font-family: var(--plank-mono);
  font-variation-settings: "MONO" 100, "wght" 400;
  font-size: 11px;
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

/* --- Dial theme (DialKit dark + light glassmorphic design) ---------------- */
.term[data-theme="dial"] {
  --dial-surface: rgba(255, 255, 255, 0.05);
  --dial-surface-hover: rgba(255, 255, 255, 0.1);
  --dial-surface-active: rgba(255, 255, 255, 0.11);
  --dial-surface-subtle: rgba(255, 255, 255, 0.06);
  --dial-text-root: #ffffff;
  --dial-text-section: rgba(255, 255, 255, 0.7);
  --dial-text-label: rgba(255, 255, 255, 0.7);
  --dial-text-focus: #ffffff;
  --dial-text-primary: rgba(255, 255, 255, 0.95);
  --dial-text-secondary: rgba(255, 255, 255, 0.6);
  --dial-text-tertiary: rgba(255, 255, 255, 0.4);
  --dial-border: rgba(255, 255, 255, 0.1);
  --dial-border-hover: rgba(255, 255, 255, 0.15);
  --dial-focus-ring: rgba(255, 255, 255, 0.6);
  --dial-glass-bg: #212121;
  --dial-dropdown-bg: #2a2a2a;
  --dial-backdrop-blur: 20px;
  --dial-radius: 8px;
  --dial-row-height: 36px;
  --dial-row-gap: 6px;
  --dial-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
  --dial-shadow-collapsed: 0 4px 16px rgba(0, 0, 0, 0.25);
  --dial-shadow-dropdown: 0 8px 24px rgba(0, 0, 0, 0.4);
  --dial-sans: system-ui, -apple-system, 'SF Pro Display', sans-serif;
  --dial-mono: 'Geist Mono', ui-monospace, 'SF Mono', Menlo, monospace;

  /* Map shared Knobs tokens onto DialKit tokens */
  --term-bg: var(--dial-glass-bg);
  --term-well: #181818;
  --term-surface: var(--dial-glass-bg);
  --term-fg: var(--dial-text-primary);
  --term-body: var(--dial-text-label);
  --term-dim: var(--dial-text-secondary);
  --term-faint: var(--dial-text-tertiary);
  --term-act: var(--dial-text-label);
  --term-act-hi: var(--dial-text-root);
  --term-line: var(--dial-border);
  --term-hairline: var(--dial-surface-subtle);
  --term-border: var(--dial-border);
  --term-border-hover: var(--dial-border-hover);
  --term-border-focus: var(--dial-focus-ring);
  --term-focus-ring: var(--dial-focus-ring);
  --term-inner: var(--dial-surface);
  --term-inner-2: var(--dial-surface-hover);
  --term-track: var(--dial-surface-active);
  --term-cta-bg: var(--dial-text-root);
  --term-cta-ink: var(--dial-glass-bg);
  --term-swatch-ring: var(--dial-border-hover);
  --term-err: #ef7777;
  --term-pass: #4ade80;
  --term-scroll: rgba(255, 255, 255, 0.16);
  --term-scroll-hover: rgba(255, 255, 255, 0.28);
  --term-radius: 14px;
  --term-shadow: var(--dial-shadow);

  font: 500 13px/1.35 var(--knobs-font, var(--dial-sans));
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  color: var(--dial-text-primary);
  color-scheme: dark;
  cursor: default;
  user-select: none;
}
.term[data-theme="dial"][data-scheme="light"] {
  --dial-surface: rgba(0, 0, 0, 0.04);
  --dial-surface-hover: rgba(0, 0, 0, 0.08);
  --dial-surface-active: rgba(0, 0, 0, 0.1);
  --dial-surface-subtle: rgba(0, 0, 0, 0.06);
  --dial-text-root: #000000;
  --dial-text-section: rgba(0, 0, 0, 0.65);
  --dial-text-label: rgba(0, 0, 0, 0.6);
  --dial-text-focus: #000000;
  --dial-text-primary: rgba(0, 0, 0, 0.9);
  --dial-text-secondary: rgba(0, 0, 0, 0.55);
  --dial-text-tertiary: rgba(0, 0, 0, 0.35);
  --dial-border: rgba(0, 0, 0, 0.1);
  --dial-border-hover: rgba(0, 0, 0, 0.15);
  --dial-focus-ring: rgba(0, 0, 0, 0.55);
  --dial-glass-bg: #fafafa;
  --dial-dropdown-bg: #ffffff;
  --dial-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
  --dial-shadow-collapsed: 0 2px 10px rgba(0, 0, 0, 0.06);
  --dial-shadow-dropdown: 0 4px 16px rgba(0, 0, 0, 0.08);

  --term-well: #f2f2f2;
  --term-err: #dc2626;
  --term-pass: #15803d;
  --term-scroll: rgba(0, 0, 0, 0.16);
  --term-scroll-hover: rgba(0, 0, 0, 0.28);
  color-scheme: light;
}
.term[data-theme="dial"][style*="--knobs-accent"] {
  --dial-focus-ring: var(--knobs-accent);
  --term-focus-ring: var(--knobs-accent);
  --term-cta-bg: var(--knobs-accent);
}
.term[data-theme="dial"] .term-drawer {
  background: var(--dial-glass-bg);
  backdrop-filter: blur(var(--dial-backdrop-blur));
  -webkit-backdrop-filter: blur(var(--dial-backdrop-blur));
}
.term[data-theme="dial"] button:focus-visible,
.term[data-theme="dial"] .term-tab:focus-visible,
.term[data-theme="dial"] .term-dial-slider:focus-visible {
  outline: 2px solid var(--dial-focus-ring);
  outline-offset: 1px;
}
.term[data-theme="dial"][data-layout="hud"] .term-drawer {
  border: 1px solid var(--dial-border);
  border-radius: 14px;
  box-shadow: var(--dial-shadow);
}
.term[data-theme="dial"][data-edge="bottom"] .term-drawer {
  border-top: 1px solid var(--dial-border);
}
.term[data-theme="dial"][data-edge="top"] .term-drawer {
  border-top: 0;
  border-bottom: 1px solid var(--dial-border);
}
.term[data-theme="dial"][data-edge="left"] .term-drawer {
  border-top: 0;
  border-right: 1px solid var(--dial-border);
}
.term[data-theme="dial"][data-edge="right"] .term-drawer {
  border-top: 0;
  border-left: 1px solid var(--dial-border);
}
.term[data-theme="dial"][data-layout="hud"] .term-titlebar {
  padding: 10px 12px 8px;
  border-bottom: 1px solid var(--dial-surface-subtle);
}
.term[data-theme="dial"][data-layout="hud"] .term-title {
  font-size: 15px;
  font-weight: 600;
  line-height: 20px;
  letter-spacing: -0.01em;
  color: var(--dial-text-root);
}
.term[data-theme="dial"][data-layout="hud"] .term-hud-status {
  font-size: 12px;
  color: var(--dial-text-secondary);
}
.term[data-theme="dial"][data-layout="hud"] .term-hud-close {
  color: var(--dial-text-label);
  border-radius: 6px;
}
.term[data-theme="dial"][data-layout="hud"] .term-hud-close:hover {
  background: var(--dial-surface-hover);
  color: var(--dial-text-primary);
}
.term[data-theme="dial"][data-layout="hud"] .term-head {
  padding: 6px 12px;
  border-bottom: 1px solid var(--dial-surface-subtle);
}
.term[data-theme="dial"][data-layout="drawer"] .term-head {
  padding: 8px 12px;
  border-bottom: 1px solid var(--dial-surface-subtle);
}
.term[data-theme="dial"] .term-tabs {
  gap: 2px;
}
.term[data-theme="dial"] .term-tab {
  position: relative;
  padding: 5px 8px;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 500;
  line-height: 1.25;
  text-transform: none;
  color: var(--dial-text-label);
  transition: background 0.15s, color 0.15s;
}
.term[data-theme="dial"] .term-tab:hover {
  background: var(--dial-surface);
  color: var(--dial-text-primary);
}
.term[data-theme="dial"] .term-tab.active {
  background: var(--dial-surface-active);
  color: var(--dial-text-primary);
}
.term[data-theme="dial"][data-layout="drawer"] .term-close {
  color: var(--dial-text-label);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border-radius: 6px;
  transition: background 0.15s, color 0.15s;
}
.term[data-theme="dial"][data-layout="drawer"] .term-close:hover {
  background: var(--dial-surface-hover);
  color: var(--dial-text-primary);
}
.term[data-theme="dial"] .term-vars {
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: var(--dial-row-gap);
}
.term[data-theme="dial"][data-edge="bottom"] .term-viz,
.term[data-theme="dial"][data-edge="top"] .term-viz {
  padding: 10px 12px 0 0;
}
.term[data-theme="dial"] .term-vars,
.term[data-theme="dial"] .term-log,
.term[data-theme="dial"] .perf-stats,
.term[data-theme="dial"] .kp-list {
  scrollbar-width: thin;
  scrollbar-color: var(--term-scroll) transparent;
}
.term[data-theme="dial"] .term-vars::-webkit-scrollbar,
.term[data-theme="dial"] .term-log::-webkit-scrollbar,
.term[data-theme="dial"] .perf-stats::-webkit-scrollbar,
.term[data-theme="dial"] .kp-list::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}
.term[data-theme="dial"] .term-vars::-webkit-scrollbar-track,
.term[data-theme="dial"] .term-log::-webkit-scrollbar-track,
.term[data-theme="dial"] .perf-stats::-webkit-scrollbar-track,
.term[data-theme="dial"] .kp-list::-webkit-scrollbar-track {
  background: transparent;
}
.term[data-theme="dial"] .term-vars::-webkit-scrollbar-thumb,
.term[data-theme="dial"] .term-log::-webkit-scrollbar-thumb,
.term[data-theme="dial"] .perf-stats::-webkit-scrollbar-thumb,
.term[data-theme="dial"] .kp-list::-webkit-scrollbar-thumb {
  background: var(--term-scroll);
  border-radius: 999px;
}
.term[data-theme="dial"] .term-vars::-webkit-scrollbar-thumb:hover,
.term[data-theme="dial"] .term-log::-webkit-scrollbar-thumb:hover,
.term[data-theme="dial"] .perf-stats::-webkit-scrollbar-thumb:hover,
.term[data-theme="dial"] .kp-list::-webkit-scrollbar-thumb:hover {
  background: var(--term-scroll-hover);
}

/* Dial rows & shared label/reset chrome */
.term[data-theme="dial"] .term-row {
  display: flex;
  padding: 0;
  white-space: normal;
}
.term[data-theme="dial"] .term-row-inline {
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-height: var(--dial-row-height);
  padding: 2px 6px 2px 12px;
  border-radius: var(--dial-radius);
  background: var(--dial-surface);
  transition: background 0.15s;
}
.term[data-theme="dial"] .term-row-stack {
  flex-direction: column;
  align-items: stretch;
  gap: var(--dial-row-gap);
}
.term[data-theme="dial"] .term-row-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 20px;
  padding: 0 2px;
}
.term[data-theme="dial"] .term-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.term[data-theme="dial"] .term-key {
  font-size: 13px;
  font-weight: 500;
  color: var(--dial-text-label);
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  transition: color 0.15s;
}
.term[data-theme="dial"] .term-row.changed .term-key,
.term[data-theme="dial"] .term-row:hover .term-key {
  color: var(--dial-text-label);
}
.term[data-theme="dial"] .term-reset {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 18px;
  height: 18px;
  border-radius: 5px;
  color: var(--dial-text-tertiary);
  visibility: hidden;
  opacity: 0;
  pointer-events: none;
  transition: background 0.15s, color 0.15s, opacity 0.12s;
}
.term[data-theme="dial"] .term-row.changed .term-reset {
  visibility: visible;
  opacity: 1;
  pointer-events: auto;
}
.term[data-theme="dial"] .term-reset:hover,
.term[data-theme="dial"] .term-reset-all:hover,
.term[data-theme="dial"] .term-head-reset-all:hover,
.term[data-theme="dial"] .term-action-icon:hover {
  background: var(--dial-surface-hover);
  color: var(--dial-text-primary);
}
.term[data-theme="dial"] .term-reset-all,
.term[data-theme="dial"] .term-head-reset-all,
.term[data-theme="dial"] .term-action-icon {
  border-radius: 5px;
  color: var(--dial-text-tertiary);
}
.term[data-theme="dial"] .term-value {
  font-family: var(--dial-mono);
  font-size: 13px;
  font-weight: 500;
  color: var(--dial-text-label);
  font-variant-numeric: tabular-nums;
}
.term[data-theme="dial"] .term-value:empty {
  display: none;
}

/* DialKit full-bleed hashmark slider */
.term[data-theme="dial"] .term-dial-slider {
  position: relative;
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  height: var(--dial-row-height);
  padding: 0 12px 0 10px;
  border-radius: var(--dial-radius);
  background: var(--dial-surface);
  overflow: hidden;
  cursor: pointer;
  user-select: none;
  touch-action: none;
  transition: background 0.15s;
}
.term[data-theme="dial"] .term-dial-hashmarks {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.term[data-theme="dial"] .term-dial-hashmark {
  position: absolute;
  top: 50%;
  width: 1px;
  height: 8px;
  border-radius: 999px;
  transform: translate(-50%, -50%);
  background: transparent;
  transition: background 200ms;
}
.term[data-theme="dial"] .term-dial-slider:hover .term-dial-hashmark,
.term[data-theme="dial"] .term-dial-slider.is-active .term-dial-hashmark {
  background: var(--dial-border-hover);
  opacity: 0.7;
}
.term[data-theme="dial"] .term-dial-fill {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  background: var(--dial-surface-active);
  transition: background 0.15s;
  pointer-events: none;
}
.term[data-theme="dial"] .term-dial-slider.is-active .term-dial-fill {
  background: var(--dial-border-hover);
}
.term[data-theme="dial"][style*="--knobs-accent"] .term-dial-fill {
  background: color-mix(in srgb, var(--knobs-accent) 22%, transparent);
}
.term[data-theme="dial"][style*="--knobs-accent"] .term-dial-slider.is-active .term-dial-fill {
  background: color-mix(in srgb, var(--knobs-accent) 32%, transparent);
}
.term[data-theme="dial"] .term-dial-handle {
  position: absolute;
  top: 50%;
  left: clamp(5px, var(--dial-pct, 0%), calc(100% - 5px));
  width: 3px;
  height: 20px;
  border-radius: 999px;
  background: var(--dial-text-primary);
  transform: translate(-50%, -50%);
  pointer-events: none;
  opacity: 0;
  transition: height 0.12s, opacity 0.15s;
}
.term[data-theme="dial"] .term-dial-slider:hover .term-dial-handle,
.term[data-theme="dial"] .term-dial-slider:focus-visible .term-dial-handle {
  opacity: 0.7;
}
.term[data-theme="dial"] .term-dial-slider.is-active .term-dial-handle {
  height: 22px;
  opacity: 0.95;
}
.term[data-theme="dial"] .term-dial-slider[data-edge-handle="true"]:hover .term-dial-handle,
.term[data-theme="dial"] .term-dial-slider[data-edge-handle="true"]:focus-visible .term-dial-handle {
  opacity: 0.28;
}
.term[data-theme="dial"] .term-dial-slider[data-edge-handle="true"].is-active .term-dial-handle {
  opacity: 0.4;
}
.term[data-theme="dial"][style*="--knobs-accent"] .term-dial-handle {
  background: var(--knobs-accent);
}
.term[data-theme="dial"] .term-dial-meta {
  position: relative;
  z-index: 1;
  pointer-events: none;
}
.term[data-theme="dial"] .term-dial-meta .term-key {
  pointer-events: auto;
}
.term[data-theme="dial"] .term-dial-meta button {
  pointer-events: auto;
}
.term[data-theme="dial"] .term-dial-value {
  position: relative;
  z-index: 1;
  flex-shrink: 0;
  margin-left: auto;
  padding-bottom: 1px;
  border-bottom: 1px solid transparent;
  cursor: text;
  transition: color 0.15s, border-color 0.15s;
}
.term[data-theme="dial"] .term-dial-value:hover {
  border-bottom-color: var(--dial-text-label);
  color: var(--dial-text-primary);
}
.term[data-theme="dial"] .term-dial-slider.is-active .term-dial-value {
  color: var(--dial-text-focus);
}
.term[data-theme="dial"] .term-dial-input {
  position: relative;
  z-index: 2;
  flex-shrink: 0;
  margin-left: auto;
  width: 6ch;
  min-width: 3ch;
  font-family: var(--dial-mono);
  font-size: 13px;
  font-weight: 500;
  color: var(--dial-text-focus);
  background: transparent;
  border: 0;
  border-bottom: 1px solid var(--dial-text-label);
  padding: 0 0 1px 0;
  outline: none;
  text-align: right;
  cursor: text;
  user-select: text;
}

/* DialKit segmented controls (toggle, compact select, inline presets) */
.term[data-theme="dial"] .term-pills {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 2px;
  padding: 2px;
  border-radius: var(--dial-radius);
  flex-shrink: 0;
}
.term[data-theme="dial"] .term-pill {
  min-height: 28px;
  border-radius: 6px;
  padding: 4px 8px;
  font-size: 13px;
  font-weight: 500;
  line-height: 1.25;
  background: transparent;
  color: var(--dial-text-label);
  white-space: nowrap;
  transition: background 0.15s, color 0.15s;
}
.term[data-theme="dial"] .term-pill:not(.active):hover {
  background: var(--dial-surface-hover);
  color: var(--dial-text-primary);
}
.term[data-theme="dial"] .term-pill.active {
  background: var(--dial-surface-active);
  color: var(--dial-text-primary);
}

/* DialKit text row */
.term[data-theme="dial"] .term-row-text {
  padding: 0 12px;
  gap: 12px;
}
.term[data-theme="dial"] .term-row-text:hover {
  background: var(--dial-surface-hover);
}
.term[data-theme="dial"] .term-row-text:focus-within {
  background: var(--dial-surface-hover);
}
.term[data-theme="dial"] .term-row-text input[type="text"] {
  flex: 1;
  min-width: 0;
  height: var(--dial-row-height);
  padding: 0;
  border: 0;
  background: transparent;
  font-size: 13px;
  font-weight: 500;
  color: var(--dial-text-label);
  text-align: right;
  outline: none;
  cursor: text;
  user-select: text;
  transition: color 0.15s;
}
.term[data-theme="dial"] .term-row-text input[type="text"]:focus {
  color: var(--dial-text-focus);
}
.term[data-theme="dial"] .term-row-text input[type="text"]:focus-visible {
  background-image: linear-gradient(var(--dial-focus-ring), var(--dial-focus-ring));
  background-repeat: no-repeat;
  background-position: right calc(50% + 9px);
  background-size: 100% 1px;
}

/* DialKit color row */
.term[data-theme="dial"] .term-row-color {
  padding: 0 12px;
}
.term[data-theme="dial"] .term-row-color:hover {
  background: var(--dial-surface-hover);
}
.term[data-theme="dial"] .term-color-control {
  display: inline-flex;
  flex-direction: row-reverse;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
  cursor: pointer;
}
.term[data-theme="dial"] .term-row-color input[type="color"] {
  width: 20px;
  height: 20px;
  padding: 0;
  border: 1px solid var(--dial-border-hover);
  border-radius: 5px;
  background: transparent;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.08);
  cursor: pointer;
  overflow: hidden;
  flex-shrink: 0;
  transition: transform 0.15s;
}
.term[data-theme="dial"] .term-row-color input[type="color"]:hover {
  transform: scale(1.08);
}
.term[data-theme="dial"] .term-row-color input[type="color"]::-webkit-color-swatch-wrapper {
  padding: 0;
}
.term[data-theme="dial"] .term-row-color input[type="color"]::-webkit-color-swatch {
  border: 0;
  border-radius: 4px;
}
.term[data-theme="dial"] .term-color-control:hover .term-value {
  color: var(--dial-text-primary);
}

/* DialKit native select row */
.term[data-theme="dial"] .term-row-select {
  padding: 0 10px 0 12px;
}
.term[data-theme="dial"] .term-row-select:hover {
  background: var(--dial-surface-hover);
}
.term[data-theme="dial"] .term-select-wrap {
  position: relative;
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: flex-end;
}
.term[data-theme="dial"] .term-row-select select {
  width: 100%;
  height: var(--dial-row-height);
  appearance: none;
  -webkit-appearance: none;
  border: 0;
  background: transparent;
  color: var(--dial-text-label);
  padding: 0 22px 0 8px;
  font-size: 13px;
  font-weight: 500;
  text-align: right;
  text-align-last: right;
  cursor: pointer;
  outline: none;
}
.term[data-theme="dial"] .term-row-select select:focus {
  color: var(--dial-text-focus);
}
.term[data-theme="dial"] .term-row-select select option {
  background: var(--dial-dropdown-bg);
  color: var(--dial-text-primary);
}
.term[data-theme="dial"] .term-select-wrap .term-chevron {
  position: absolute;
  top: 50%;
  right: 2px;
  width: 16px;
  height: 16px;
  transform: translateY(-50%);
  pointer-events: none;
  color: var(--dial-text-label);
  opacity: 0.6;
}

/* DialKit custom grouped dropdown row */
.term[data-theme="dial"] .term-row:has(.term-dropdown) {
  position: relative;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-height: var(--dial-row-height);
  padding: 0 10px 0 12px;
  border-radius: var(--dial-radius);
  background: var(--dial-surface);
  transition: background 0.15s;
}
.term[data-theme="dial"] .term-row:has(.term-dropdown):hover {
  background: var(--dial-surface-hover);
}
.term[data-theme="dial"] .term-row:has(.term-dropdown.open) {
  background: var(--dial-surface-active);
}
.term[data-theme="dial"] .term-row:has(.term-dropdown) > .term-meta {
  position: relative;
  z-index: 2;
  pointer-events: none;
}
.term[data-theme="dial"] .term-row:has(.term-dropdown) > .term-meta button {
  pointer-events: auto;
}
.term[data-theme="dial"] .term-dropdown {
  position: static;
  flex: 1;
  min-width: 0;
  width: auto;
  display: flex;
  justify-content: flex-end;
}
.term[data-theme="dial"] .term-dropdown-btn {
  position: static;
  width: auto;
  max-width: 100%;
  min-height: var(--dial-row-height);
  padding: 0;
  border: 0;
  border-radius: 0;
  background: transparent;
  color: var(--dial-text-label);
  font-size: 13px;
  font-weight: 500;
  justify-content: flex-end;
  gap: 6px;
}
.term[data-theme="dial"] .term-dropdown-btn::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: var(--dial-radius);
}
.term[data-theme="dial"] .term-dropdown-btn .term-chevron {
  width: 16px;
  height: 16px;
  opacity: 0.6;
}
.term[data-theme="dial"] .term-dropdown.open .term-dropdown-btn {
  color: var(--dial-text-primary);
}
.term[data-theme="dial"] .term-dropdown-menu {
  background: var(--dial-dropdown-bg);
  border: 1px solid var(--dial-border);
  border-radius: var(--dial-radius);
  padding: 4px;
  box-shadow: var(--dial-shadow-dropdown);
}
.term[data-theme="dial"] .term-dropdown-group {
  padding: 4px 10px 3px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.02em;
  color: var(--dial-text-tertiary);
}
.term[data-theme="dial"] .term-dropdown-opt {
  min-height: 32px;
  padding: 6px 10px;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 500;
  color: var(--dial-text-label);
}
.term[data-theme="dial"] .term-dropdown-opt:hover {
  background: var(--dial-surface-hover);
  color: var(--dial-text-primary);
}
.term[data-theme="dial"] .term-dropdown-opt.active {
  background: var(--dial-surface-active);
  color: var(--dial-text-primary);
}

/* DialKit strip, grid, swatches, stops, section, readout, actions */
.term[data-theme="dial"] .term-strip {
  padding: 2px;
  gap: 2px;
  min-height: var(--dial-row-height);
  border-radius: var(--dial-radius);
  background: var(--dial-surface);
}
.term[data-theme="dial"] .term-strip-btn {
  min-height: 32px;
  padding: 4px 6px;
  border-radius: 6px;
  background: transparent;
  color: var(--dial-text-label);
  font-size: 13px;
  font-weight: 500;
}
.term[data-theme="dial"] .term-strip-btn:not(.active):hover {
  background: var(--dial-surface-hover);
  color: var(--dial-text-primary);
}
.term[data-theme="dial"] .term-strip-btn.active {
  background: var(--dial-surface-active);
  color: var(--dial-text-primary);
}
.term[data-theme="dial"] .term-grid {
  gap: var(--dial-row-gap);
}
.term[data-theme="dial"] .term-grid-btn {
  min-height: var(--dial-row-height);
  padding: 6px 10px;
  border-radius: var(--dial-radius);
  background: var(--dial-surface);
  color: var(--dial-text-label);
  font-size: 13px;
  font-weight: 500;
}
.term[data-theme="dial"] .term-grid-btn:not(.active):hover {
  background: var(--dial-surface-hover);
  color: var(--dial-text-primary);
}
.term[data-theme="dial"] .term-grid-btn.active {
  background: var(--dial-surface-active);
  box-shadow: inset 0 0 0 1px var(--dial-border-hover);
  color: var(--dial-text-primary);
}
.term[data-theme="dial"] .term-swatches {
  gap: var(--dial-row-gap);
}
.term[data-theme="dial"] .term-swatch-pill {
  min-height: 32px;
  padding: 4px 10px 4px 8px;
  border-radius: var(--dial-radius);
  background: var(--dial-surface);
  color: var(--dial-text-label);
  font-size: 13px;
  font-weight: 500;
}
.term[data-theme="dial"] .term-swatch-pill:hover {
  background: var(--dial-surface-hover);
  color: var(--dial-text-primary);
}
.term[data-theme="dial"] .term-swatch-pill.active {
  background: var(--dial-surface-active);
  box-shadow: inset 0 0 0 1px var(--dial-border-hover);
  color: var(--dial-text-primary);
}
.term[data-theme="dial"] .term-swatch-dot {
  width: 14px;
  height: 14px;
  border-radius: 4px;
  box-shadow: 0 0 0 1px var(--dial-border-hover);
}
.term[data-theme="dial"] .term-stops {
  gap: 4px;
  margin-top: 0;
}
.term[data-theme="dial"] .term-stop-btn {
  padding: 4px 6px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 500;
  color: var(--dial-text-secondary);
  background: var(--dial-surface);
}
.term[data-theme="dial"] .term-stop-btn:not(.active):hover {
  background: var(--dial-surface-hover);
  color: var(--dial-text-primary);
}
.term[data-theme="dial"] .term-stop-btn.active {
  background: var(--dial-surface-active);
  color: var(--dial-text-primary);
}
.term[data-theme="dial"] .term-section-head {
  padding-top: 8px;
  margin-top: 4px;
  border-top: 1px solid var(--dial-surface-subtle);
}
.term[data-theme="dial"] .term-section-head:first-child {
  padding-top: 0;
  margin-top: 0;
  border-top: 0;
}
.term[data-theme="dial"] .term-section-label {
  font-size: 13px;
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--dial-text-section);
}
.term[data-theme="dial"] .term-readout {
  min-height: var(--dial-row-height);
  padding: 0 12px;
  border: 0;
  border-radius: var(--dial-radius);
  background: var(--dial-surface);
}
.term[data-theme="dial"] .term-readout.is-copyable:hover {
  background: var(--dial-surface-hover);
}
.term[data-theme="dial"] .term-readout-swatch {
  width: 16px;
  height: 16px;
  border-radius: 5px;
  border: 1px solid var(--dial-border-hover);
}
.term[data-theme="dial"] .term-readout-label {
  font-size: 13px;
  font-weight: 500;
  color: var(--dial-text-label);
}
.term[data-theme="dial"] .term-readout-val {
  font-family: var(--dial-mono);
  font-size: 13px;
  font-weight: 500;
  color: var(--dial-text-primary);
}
.term[data-theme="dial"] .term-action-chips {
  gap: var(--dial-row-gap);
}
.term[data-theme="dial"] .term-action-chip {
  flex: 1 1 auto;
  min-height: var(--dial-row-height);
  padding: 0 14px;
  border-radius: var(--dial-radius);
  background: var(--dial-surface);
  color: var(--dial-text-secondary);
  font-size: 13px;
  font-weight: 500;
}
.term[data-theme="dial"] .term-action-chip:hover {
  background: var(--dial-surface-hover);
  color: var(--dial-text-primary);
}
.term[data-theme="dial"] .term-action-chip:active {
  background: var(--dial-surface-active);
  color: var(--dial-text-primary);
}

/* DialKit previews, footer, trigger, console, perf, utility pages */
.term[data-theme="dial"] .term-preview {
  padding: 10px 12px;
  border-bottom: 1px solid var(--dial-surface-subtle);
}
.term[data-theme="dial"][data-edge="bottom"] .term-preview,
.term[data-theme="dial"][data-edge="top"] .term-preview {
  border-bottom: 0;
  padding: 10px 12px 0 0;
}
.term[data-theme="dial"] .term-preview-frame {
  border-radius: var(--dial-radius);
  border: 0;
  background: var(--dial-surface);
}
.term[data-theme="dial"] .term-preview-stage[data-backdrop="auto"] {
  background: var(--dial-surface);
  color: var(--dial-text-primary);
}
.term[data-theme="dial"] .kp-pv-curve-path {
  stroke-width: 2;
}
.term[data-theme="dial"] .term-footer {
  padding: 8px 12px;
  border-top: 1px solid var(--dial-surface-subtle);
  color: var(--dial-text-secondary);
  font-size: 12px;
}
.term[data-theme="dial"] .term-copy-defaults {
  height: 28px;
  padding: 0 10px;
  border-radius: var(--dial-radius);
  background: var(--dial-surface);
  color: var(--dial-text-label);
  font-size: 12px;
  font-weight: 500;
}
.term[data-theme="dial"] .term-copy-defaults:hover {
  background: var(--dial-surface-hover);
  color: var(--dial-text-primary);
}
.term[data-theme="dial"] .term-copy-defaults.copied {
  color: var(--term-pass);
}
.term[data-theme="dial"] .term-trigger {
  background: var(--dial-glass-bg);
  backdrop-filter: blur(var(--dial-backdrop-blur));
  -webkit-backdrop-filter: blur(var(--dial-backdrop-blur));
  border: 1px solid var(--dial-border);
  box-shadow: var(--dial-shadow-collapsed);
  color: var(--dial-text-primary);
  font-weight: 500;
}
.term[data-theme="dial"] .term-trigger-dot {
  background: var(--dial-text-root);
}
.term[data-theme="dial"] .term-trigger:hover {
  border-color: var(--dial-border-hover);
  background: var(--dial-dropdown-bg);
}
.term[data-theme="dial"] .term-console {
  font-family: var(--dial-mono);
  font-size: 12px;
}
.term[data-theme="dial"] .term-log {
  user-select: text;
  cursor: text;
}
.term[data-theme="dial"] .term-slash {
  left: 12px;
  right: 12px;
  padding: 4px;
  background: var(--dial-dropdown-bg);
  border: 1px solid var(--dial-border);
  border-radius: var(--dial-radius);
  box-shadow: var(--dial-shadow-dropdown);
}
.term[data-theme="dial"] .term-slash-item {
  display: flex;
  align-items: baseline;
  gap: 8px;
  padding: 6px 8px;
  border-radius: 6px;
}
.term[data-theme="dial"] .term-slash-item.active {
  background: var(--dial-surface-active);
}
.term[data-theme="dial"] .term-slash-name {
  color: var(--dial-text-primary);
  flex-shrink: 0;
}
.term[data-theme="dial"] .term-slash-usage {
  color: var(--dial-text-secondary);
  flex-shrink: 0;
}
.term[data-theme="dial"] .term-slash-usage:empty {
  display: none;
}
.term[data-theme="dial"] .term-slash-about {
  color: var(--dial-text-tertiary);
  margin-left: auto;
  min-width: 0;
  text-align: right;
  overflow: hidden;
  text-overflow: ellipsis;
}
.term[data-theme="dial"] .term-prompt {
  color: var(--dial-text-secondary);
  align-items: center;
}
.term[data-theme="dial"] .term-prompt input {
  color: var(--dial-text-primary);
  cursor: text;
  user-select: text;
}
.term[data-theme="dial"] .perf-row {
  display: grid;
  grid-template-columns: 9ch minmax(0, 1fr);
  align-items: baseline;
  gap: 12px;
  padding: 2px 0;
  white-space: nowrap;
}
.term[data-theme="dial"] .perf-key,
.term[data-theme="dial"] .perf-value {
  font-family: var(--dial-mono);
  font-size: 12px;
}
.term[data-theme="dial"] .perf-key {
  color: var(--dial-text-secondary);
}
.term[data-theme="dial"] .perf-value {
  color: var(--dial-text-primary);
}
.term[data-theme="dial"][data-edge="bottom"] .term-page-changes,
.term[data-theme="dial"][data-edge="bottom"] .term-page-presets,
.term[data-theme="dial"][data-edge="bottom"] .term-page-settings,
.term[data-theme="dial"][data-edge="bottom"] .term-page-notes,
.term[data-theme="dial"][data-edge="bottom"] .term-page-debug,
.term[data-theme="dial"][data-edge="top"] .term-page-changes,
.term[data-theme="dial"][data-edge="top"] .term-page-presets,
.term[data-theme="dial"][data-edge="top"] .term-page-settings,
.term[data-theme="dial"][data-edge="top"] .term-page-notes,
.term[data-theme="dial"][data-edge="top"] .term-page-debug {
  padding: 10px 12px 0;
}
.term[data-theme="dial"] .kp-label,
.term[data-theme="dial"] .kp-count {
  font-size: 12px;
  font-weight: 600;
  color: var(--dial-text-section);
}
.term[data-theme="dial"] .kp-btn,
.term[data-theme="dial"] .kp-chip {
  min-height: 30px;
  border: 0;
  border-radius: var(--dial-radius);
  padding: 5px 10px;
  font-size: 12px;
  font-weight: 500;
  background: var(--dial-surface);
  color: var(--dial-text-label);
}
.term[data-theme="dial"] .kp-btn:hover:not(:disabled),
.term[data-theme="dial"] .kp-chip:not(.active):hover {
  background: var(--dial-surface-hover);
  color: var(--dial-text-primary);
}
.term[data-theme="dial"] .kp-chip.active {
  background: var(--dial-surface-active);
  box-shadow: inset 0 0 0 1px var(--dial-border-hover);
  color: var(--dial-text-primary);
}
.term[data-theme="dial"] .kp-btn-primary {
  background: var(--term-cta-bg);
  color: var(--term-cta-ink);
}
.term[data-theme="dial"] .kp-btn-primary:hover:not(:disabled) {
  background: color-mix(in srgb, var(--term-cta-bg) 88%, var(--dial-glass-bg));
  color: var(--term-cta-ink);
}
.term[data-theme="dial"] .kp-diff-row {
  padding: 6px 10px;
  border-bottom: 0;
  border-radius: var(--dial-radius);
  background: var(--dial-surface);
}
.term[data-theme="dial"] .kp-diff-path {
  color: var(--dial-text-label);
  font-size: 12px;
}
.term[data-theme="dial"] .kp-diff-vals {
  font-family: var(--dial-mono);
  font-size: 12px;
  color: var(--dial-text-primary);
}
.term[data-theme="dial"] .kp-preset {
  border: 0;
  border-radius: var(--dial-radius);
  background: var(--dial-surface);
  padding: 4px 8px 4px 12px;
}
.term[data-theme="dial"] .kp-preset:hover {
  background: var(--dial-surface-hover);
}
.term[data-theme="dial"] .kp-preset.active {
  background: var(--dial-surface-active);
  box-shadow: inset 0 0 0 1px var(--dial-border-hover);
}
.term[data-theme="dial"] .kp-input,
.term[data-theme="dial"] .kp-textarea {
  border: 1px solid transparent;
  border-radius: var(--dial-radius);
  background: var(--dial-surface);
  color: var(--dial-text-primary);
  padding: 7px 10px;
  font-size: 13px;
  cursor: text;
  user-select: text;
}
.term[data-theme="dial"] .kp-input:focus,
.term[data-theme="dial"] .kp-textarea:focus {
  border-color: var(--dial-border-hover);
  background: var(--dial-surface-hover);
}
.term[data-theme="dial"] .kp-toggle-row {
  min-height: var(--dial-row-height);
  padding: 2px 6px 2px 12px;
  border-radius: var(--dial-radius);
  background: var(--dial-surface);
}

/* --- Sticky per-tab preview header (Direction A: pure stage + utility bar) */
.term-preview {
  flex-shrink: 0;
  padding: 10px 12px;
  border-bottom: 1px solid var(--term-hairline, var(--term-line));
}
.term[data-layout="hud"] .term-preview,
.term[data-edge="left"] .term-preview,
.term[data-edge="right"] .term-preview {
  order: -2;
}
.term[data-edge="bottom"] .term-preview,
.term[data-edge="top"] .term-preview {
  grid-column: 2;
  grid-row: 1;
  border-bottom: 0;
  padding: 6px var(--pad) 0 0;
  overflow-y: auto;
}
.term-preview-frame {
  border-radius: 8px;
  border: 1px solid var(--term-border, var(--term-line));
  background: var(--term-inner, rgba(255, 255, 255, 0.04));
  overflow: hidden;
}
.term-preview-stage {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  padding: 12px;
  overflow: hidden;
  transition: min-height .16s ease, background-color .15s ease;
}
.term-preview-stage.is-flush {
  padding: 0;
}
.term-preview-stage.is-zoomable {
  cursor: zoom-in;
}
.term-preview-stage.is-zoomable[data-zoom="3"] {
  cursor: zoom-out;
}
.term-preview-stage:focus-visible {
  outline: 2px solid var(--term-focus-ring, var(--term-act));
  outline-offset: -2px;
}
.term-preview-stage[data-backdrop="auto"] {
  background: var(--term-well, #000000);
  color: var(--term-fg);
}
.term-preview-stage[data-backdrop="dark"] {
  background: #000000;
  color: #ffffff;
}
.term-preview-stage[data-backdrop="light"] {
  background: #f4f4f5;
  color: #111111;
}
.term-preview-stage[data-backdrop="checker"] {
  background-color: #141414;
  background-image:
    linear-gradient(45deg, #1f1f1f 25%, transparent 25%),
    linear-gradient(-45deg, #1f1f1f 25%, transparent 25%),
    linear-gradient(45deg, transparent 75%, #1f1f1f 75%),
    linear-gradient(-45deg, transparent 75%, #1f1f1f 75%);
  background-size: 12px 12px;
  background-position: 0 0, 0 6px, 6px -6px, -6px 0;
  color: #ffffff;
}
.term[data-scheme="light"] .term-preview-stage[data-backdrop="checker"] {
  background-color: #f3f3f3;
  background-image:
    linear-gradient(45deg, #e2e2e2 25%, transparent 25%),
    linear-gradient(-45deg, #e2e2e2 25%, transparent 25%),
    linear-gradient(45deg, transparent 75%, #e2e2e2 75%),
    linear-gradient(-45deg, transparent 75%, #e2e2e2 75%);
  color: #111111;
}
.term-preview-stage[data-zoom="0"][data-height="compact"] { min-height: 68px; }
.term-preview-stage[data-zoom="0"][data-height="medium"] { min-height: 92px; }
.term-preview-stage[data-zoom="0"][data-height="auto"] { min-height: 52px; }
.term-preview-stage[data-zoom="1"] { min-height: 120px; }
.term-preview-stage[data-zoom="2"] { min-height: 184px; }
.term-preview-stage[data-zoom="3"] { min-height: 244px; }
.term-preview-content {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* Built-in preview primitives (specimen, swatch, curve, type) */
.kp-pv-specimen {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 18px;
  width: 100%;
}
.kp-pv-tile {
  width: 44px;
  height: 44px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.kp-pv-tile svg,
.kp-pv-zoomed svg,
.kp-pv-small svg,
.kp-pv-lockup-icon svg {
  width: 100%;
  height: 100%;
  display: block;
}
.kp-pv-zoomed {
  display: flex;
  align-items: center;
  justify-content: center;
}
.kp-pv-lockup {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 9px;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.09);
  line-height: 1.3;
  white-space: nowrap;
}
.kp-pv-lockup-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.kp-pv-small {
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0.85;
  flex-shrink: 0;
}
.term-preview-stage[data-backdrop="light"] .kp-pv-tile,
.term[data-scheme="light"] .term-preview-stage[data-backdrop="auto"] .kp-pv-tile {
  border-color: rgba(0, 0, 0, 0.12);
}
.term-preview-stage[data-backdrop="light"] .kp-pv-lockup,
.term[data-scheme="light"] .term-preview-stage[data-backdrop="auto"] .kp-pv-lockup {
  background: rgba(0, 0, 0, 0.08);
}

.kp-pv-swatch {
  width: 100%;
  min-height: 68px;
  padding: 12px 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  color: #ffffff;
}
.kp-pv-swatch[data-ink="dark"] {
  color: #111111;
}
.kp-pv-swatch-type {
  display: flex;
  align-items: baseline;
  gap: 10px;
}
.kp-pv-swatch-aa {
  font-size: 18px;
  line-height: 1;
}
.kp-pv-swatch-body {
  font-size: 12px;
  opacity: 0.72;
}
.kp-pv-swatch-muted {
  font-size: 12px;
  opacity: 0.54;
}
.kp-pv-swatch-badge {
  height: 22px;
  padding: 0 8px;
  border-radius: 9999px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  display: inline-flex;
  align-items: center;
  font-size: 11px;
  line-height: 1;
  white-space: nowrap;
}
.kp-pv-swatch[data-ink="dark"] .kp-pv-swatch-badge {
  border-color: rgba(0, 0, 0, 0.18);
}

.kp-pv-curve {
  width: 100%;
  max-width: 280px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 6px;
  cursor: pointer;
  user-select: none;
  touch-action: none;
}
.kp-pv-curve-svg {
  width: 100%;
  height: auto;
  display: block;
  overflow: visible;
}
.kp-pv-guide {
  stroke: currentColor;
  stroke-opacity: 0.12;
  stroke-width: 1;
}
.kp-pv-guide-top {
  stroke-dasharray: 2 3;
}
.kp-pv-handle {
  stroke: currentColor;
  stroke-opacity: 0.28;
  stroke-width: 1;
}
.kp-pv-curve-path {
  fill: none;
  stroke: currentColor;
  stroke-width: 1.75;
  stroke-linecap: round;
}
.kp-pv-anchor {
  fill: currentColor;
  fill-opacity: 0.35;
}
.kp-pv-knob.is-draggable {
  cursor: grab;
}
.kp-pv-knob.is-draggable.is-dragging {
  cursor: grabbing;
}
.kp-pv-knob:focus-visible {
  outline: none;
}
.kp-pv-knob:focus-visible .kp-pv-dot {
  stroke: var(--term-focus-ring, #4d8dff);
  stroke-width: 2;
}
.kp-pv-hit {
  fill: transparent;
}
.kp-pv-dot {
  fill: currentColor;
  fill-opacity: 0.82;
  transition: r .12s ease, fill-opacity .12s ease;
}
.kp-pv-knob.is-draggable:hover .kp-pv-dot,
.kp-pv-knob.is-dragging .kp-pv-dot {
  fill-opacity: 1;
  r: 4.8px;
}
.kp-pv-pulse-track {
  position: relative;
  margin: 0 7.7%;
  height: 6px;
}
.kp-pv-pulse-track::before {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  top: 50%;
  height: 1px;
  background: currentColor;
  opacity: 0.12;
}
.kp-pv-pulse-dot {
  position: absolute;
  top: 50%;
  left: 0;
  width: 6px;
  height: 6px;
  margin-top: -3px;
  margin-left: -3px;
  border-radius: 9999px;
  background: currentColor;
  opacity: 0;
}
.kp-pv-pulse-dot.is-playing {
  animation: kp-pv-travel var(--kp-dur, 340ms) var(--kp-ease, ease) both;
}
@keyframes kp-pv-travel {
  0% { left: 0%; opacity: 0.95; }
  90% { left: 100%; opacity: 0.95; }
  100% { left: 100%; opacity: 0.28; }
}
@media (prefers-reduced-motion: reduce) {
  .kp-pv-pulse-dot.is-playing { animation: none; left: 100%; opacity: 0.35; }
}

.kp-pv-type {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 6px;
  text-align: left;
}
.kp-pv-type-head {
  font-size: 13px;
  line-height: 1.35;
  color: currentColor;
}
.kp-pv-type-body {
  font-size: 12px;
  line-height: 1.45;
  color: currentColor;
  opacity: 0.72;
}
.kp-pv-type-body.is-clamped {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

/* --- Novel control types & tab items -------------------------------------- */
.term[data-theme="terminal"] .term-row-stack,
.term[data-theme="terminal"] .term-row-inline {
  display: flex;
  white-space: normal;
  padding: 3px var(--pad);
}
.term[data-theme="terminal"][data-layout="hud"] .term-row-stack,
.term[data-theme="terminal"][data-layout="hud"] .term-row-inline,
.term[data-theme="terminal"][data-edge="left"] .term-row-stack,
.term[data-theme="terminal"][data-edge="left"] .term-row-inline,
.term[data-theme="terminal"][data-edge="right"] .term-row-stack,
.term[data-theme="terminal"][data-edge="right"] .term-row-inline {
  padding: 4px 0;
}
.term[data-theme="terminal"] .term-row-stack {
  flex-direction: column;
  align-items: stretch;
  gap: 6px;
}
.term[data-theme="terminal"] .term-row-inline {
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.term[data-theme="terminal"] .term-row-head,
.term[data-theme="terminal"] .term-meta {
  display: flex;
  align-items: center;
  gap: 6px;
}
.term[data-theme="terminal"] .term-row-head { justify-content: space-between; }
.term[data-theme="terminal"] .term-reset {
  display: inline;
  visibility: hidden;
  opacity: 0;
  pointer-events: none;
  font-size: 11px;
  color: var(--term-dim);
  text-decoration: underline;
}
.term[data-theme="terminal"] .term-row.changed .term-reset {
  visibility: visible;
  opacity: 1;
  pointer-events: auto;
}
.term[data-theme="terminal"] .term-reset:hover { color: var(--term-fg); }
.term[data-theme="terminal"] .term-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
.term[data-theme="terminal"] .term-pill {
  padding: 2px 8px;
  border-radius: 4px;
  border: 1px solid var(--term-line);
  color: var(--term-dim);
}
.term[data-theme="terminal"] .term-pill.active {
  border-color: var(--term-act);
  color: var(--term-act-hi);
  background: rgba(232, 197, 71, 0.12);
}

/* Section headers */
.term-section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 18px;
  padding-top: 6px;
}
.term-section-head:first-child {
  padding-top: 0;
}
.term-section-label {
  color: var(--term-dim);
  font-weight: 400;
}
.term[data-theme="terminal"] .term-section-head {
  padding: 6px var(--pad) 2px;
  border-top: 1px solid var(--term-line);
}
.term[data-theme="terminal"] .term-section-head:first-child {
  border-top: 0;
}
.term[data-theme="terminal"][data-layout="hud"] .term-section-head,
.term[data-theme="terminal"][data-edge="left"] .term-section-head,
.term[data-theme="terminal"][data-edge="right"] .term-section-head {
  padding: 6px 0 2px;
}

/* Live computed readout / swatch card */
.term-readout {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  padding: 8px 12px;
  border-radius: 8px;
  border: 1px solid var(--term-border, var(--term-line));
  background: var(--term-inner, rgba(255, 255, 255, 0.04));
  text-align: left;
  transition: border-color .15s, background .15s;
}
.term-readout.is-copyable {
  cursor: pointer;
}
.term-readout.is-copyable:hover {
  border-color: var(--term-border-hover, var(--term-act));
  background: var(--term-inner-2, rgba(255, 255, 255, 0.08));
}
.term-readout.is-copyable:hover .term-readout-copy {
  color: var(--term-fg);
}
.term-readout.is-copyable.copied .term-readout-copy {
  color: var(--term-pass);
}
.term-readout-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
.term-readout-right {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  flex-shrink: 0;
}
.term-readout-copy {
  width: 14px;
  height: 14px;
  color: var(--term-faint, var(--term-dim));
  flex-shrink: 0;
}
.term-readout-swatch {
  width: 14px;
  height: 14px;
  border-radius: 9999px;
  border: 1px solid var(--term-swatch-ring, rgba(255, 255, 255, 0.2));
  flex-shrink: 0;
}
.term-readout-label {
  color: var(--term-body, var(--term-fg));
}
.term-readout-val {
  color: var(--term-dim);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

/* Swatch pills */
.term-swatches {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
}
.term-swatch-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 24px;
  padding: 4px 10px;
  border-radius: 9999px;
  color: var(--term-body, var(--term-fg));
  background: transparent;
  line-height: 1.45;
  transition: background .15s, color .15s;
}
.term-swatch-pill:hover {
  background: var(--term-inner, var(--term-line));
  color: var(--term-fg);
}
.term-swatch-pill.active {
  background: var(--term-cta-bg, var(--term-act));
  color: var(--term-cta-ink, #000);
}
.term-swatch-dot {
  width: 10px;
  height: 10px;
  border-radius: 9999px;
  box-shadow: 0 0 0 1px var(--term-swatch-ring, rgba(255, 255, 255, 0.2));
  flex-shrink: 0;
}

/* Multi-column tile / icon grid picker */
.term-grid {
  display: grid;
  grid-template-columns: repeat(var(--grid-cols, 3), minmax(0, 1fr));
  gap: 4px;
}
.term-grid-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 28px;
  padding: 4px 8px;
  border-radius: 6px;
  background: var(--term-inner, rgba(255, 255, 255, 0.05));
  color: var(--term-body, var(--term-dim));
  line-height: 1.45;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: background .15s, color .15s;
}
.term-grid-btn:not(.active):hover {
  background: var(--term-inner-2, rgba(255, 255, 255, 0.1));
  color: var(--term-fg);
}
.term-grid-btn.active {
  background: var(--term-cta-bg, var(--term-act));
  color: var(--term-cta-ink, #000);
}
.term-grid-icon {
  width: 13px;
  height: 13px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.term-grid-icon svg {
  width: 13px;
  height: 13px;
  display: block;
}

/* Equal-width numeric / option preset strip */
.term-strip {
  display: flex;
  align-items: center;
  gap: 4px;
  width: 100%;
}
.term-strip-btn {
  flex: 1 1 0;
  min-width: 0;
  min-height: 24px;
  padding: 4px 4px;
  border-radius: 6px;
  background: var(--term-inner, rgba(255, 255, 255, 0.05));
  color: var(--term-body, var(--term-dim));
  font-variant-numeric: tabular-nums;
  text-align: center;
  line-height: 1.45;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: background .15s, color .15s;
}
.term-strip-btn:not(.active):hover {
  background: var(--term-inner-2, rgba(255, 255, 255, 0.1));
  color: var(--term-fg);
}
.term-strip-btn.active {
  background: var(--term-cta-bg, var(--term-act));
  color: var(--term-cta-ink, #000);
}

/* Stepped slider stops */
.term-stops {
  display: grid;
  grid-template-columns: repeat(var(--stop-cols, 5), minmax(0, 1fr));
  gap: 4px;
  margin-top: 2px;
}
.term-stop-btn {
  padding: 2px 4px;
  border-radius: 9999px;
  font-size: 10px;
  line-height: 1.3;
  color: var(--term-dim);
  text-align: center;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: background .15s, color .15s;
}
.term-stop-btn:not(.active):hover {
  background: var(--term-inner, rgba(255, 255, 255, 0.06));
  color: var(--term-fg);
}
.term-stop-btn.active {
  background: var(--term-cta-bg, var(--term-act));
  color: var(--term-cta-ink, #000);
}

/* Custom grouped listbox dropdown */
.term-dropdown {
  position: relative;
  width: 100%;
}
.term-dropdown-btn {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  min-height: 32px;
  padding: 6px 10px;
  border-radius: 8px;
  border: 1px solid var(--term-border, var(--term-line));
  background: var(--term-inner, rgba(255, 255, 255, 0.04));
  color: var(--term-fg);
  text-align: left;
  transition: border-color .15s;
}
.term-dropdown-btn:hover {
  border-color: var(--term-border-hover, var(--term-act));
}
.term-dropdown.open .term-dropdown-btn {
  border-color: var(--term-fg);
}
.term-dropdown-label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.term-dropdown-btn .term-chevron {
  position: static;
  transform: none;
  flex-shrink: 0;
  transition: transform .15s;
}
.term-dropdown.open .term-dropdown-btn .term-chevron {
  transform: rotate(180deg);
  color: var(--term-fg);
}
.term-dropdown-menu {
  position: absolute;
  left: 0;
  right: 0;
  top: calc(100% + 4px);
  z-index: 20;
  max-height: 210px;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 4px;
  border-radius: 8px;
  border: 1px solid var(--term-border, var(--term-line));
  background: var(--term-bg);
  box-shadow: var(--term-shadow, 0 12px 28px rgba(0, 0, 0, 0.55));
}
.term-dropdown-menu[hidden] { display: none; }
.term-dropdown-sec.divided {
  margin-top: 4px;
  padding-top: 4px;
  border-top: 1px solid var(--term-hairline, var(--term-line));
}
.term-dropdown-group {
  padding: 4px 8px 3px;
  font-size: 10px;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--term-faint, var(--term-dim));
}
.term-dropdown-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.term-dropdown-opt {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  padding: 6px 8px;
  border-radius: 6px;
  color: var(--term-body, var(--term-dim));
  text-align: left;
  transition: background .12s, color .12s;
}
.term-dropdown-opt:hover {
  background: var(--term-inner, rgba(255, 255, 255, 0.06));
  color: var(--term-fg);
}
.term-dropdown-opt.active {
  background: var(--term-inner-2, rgba(255, 255, 255, 0.1));
  color: var(--term-fg);
}
.term-dropdown-opt-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.term-dropdown-check {
  opacity: 0;
  flex-shrink: 0;
  color: var(--term-fg);
}
.term-dropdown-opt.active .term-dropdown-check {
  opacity: 1;
}

/* Stateless action chip rows */
.term-action-chips {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
}
.term-action-chip {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  min-height: 24px;
  padding: 4px 8px;
  border-radius: 6px;
  background: var(--term-inner, rgba(255, 255, 255, 0.06));
  color: var(--term-body, var(--term-fg));
  line-height: 1.45;
  transition: background .15s, color .15s;
}
.term-action-chip.term-copy-stable {
  display: inline-grid;
  place-items: center;
}
.term-action-chip.copied {
  color: var(--term-pass);
}
.term-action-chip.perf-pause.copied {
  color: var(--term-fg);
}
.term-action-chip:hover {
  background: var(--term-inner-2, rgba(255, 255, 255, 0.12));
  color: var(--term-fg);
}
.term-action-chip:active {
  background: var(--term-cta-bg, var(--term-act));
  color: var(--term-cta-ink, #000);
}
.term-save-state { margin-right: auto; white-space: nowrap; }
.term[data-save-state="unsaved"] .term-save-state { color: var(--term-act); }
.term-compare { touch-action: none; color: var(--term-fg); white-space: nowrap; }
.term-compare:active { color: var(--term-act); }
.term-footer [hidden], .kp-btn[hidden] { display: none !important; }
.term .copy-failed { color: var(--term-err); }
.term .copy-failed::after { content: 'Failed'; font-size: 11px; }
.kp-note-scope { flex: none; width: 100%; min-width: 0; }
.term-page-notes { overflow-y: auto; }
.term-page-notes .kp-textarea { min-height: 52px; }

/* Keep at least half the pane available for editing at every zoom. */
.term[data-layout="hud"] .term-preview,
.term:is([data-edge="left"], [data-edge="right"]) .term-preview {
  max-height: 52%;
  overflow: auto;
  overscroll-behavior: contain;
}
@media (max-width: 760px) {
  .term:is([data-edge="bottom"], [data-edge="top"]) .term-params.has-preview {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: minmax(0, 42%) minmax(0, 1fr);
    gap: 0;
  }
  .term:is([data-edge="bottom"], [data-edge="top"]) .term-preview {
    grid-column: 1;
    padding: 0 var(--pad) 6px;
  }
  .term:has(.term-params.has-preview) .term-tabs {
    flex-wrap: nowrap;
    overflow-x: auto;
    scrollbar-width: none;
  }
  .term:has(.term-params.has-preview) .term-tab { flex-shrink: 0; }
  .term-footer { gap: 6px; padding-inline: 8px; flex-wrap: wrap; }
}
`;
