# Options

`mountKnobs(store, options)` and `knobs(options)` from `knobs/vite` accept optional configuration beyond `name` and `controls`.

## Layouts and anchor

Set `layout` to match the page being prototyped:

- `'drawer'` (default, alias `'drawer-bottom'`): full-width bottom drawer with controls and picture side-by-side above 760 px.
- `'drawer-top'`: full-width top drawer, same horizontal split.
- `'drawer-left'` / `'drawer-right'`: full-height 380 px side drawer; pictures stack vertically above controls at any viewport width.
- `'hud'`: draggable floating panel (432 × 512 px), opening on the first visible control group with pictures stacked vertically above controls.

For `'hud'`, set `anchor` to `'center'` (default), `'bottom-right'`, `'bottom-left'`, `'top-right'`, or `'top-left'`. Double-clicking the HUD titlebar resets to its anchor.

## Themes and styling

- `theme`: `'terminal'` (default monospace), `'plank'` (alias `'plank-dark'`, frosted dark sans with segmented pills), `'plank-light'` (frosted light), or `'auto'` (tracks `prefers-color-scheme` between dark and light Plank).
- `font`: custom CSS font-family stack inside the shadow root.
- `accent`: custom CSS color for interactive accents / active pills.

## Opening, trigger and shortcuts

- `defaultOpen`: `true` opens the panel on first load (respects an explicit close during the session). Useful for demos and preview links.
- `trigger`: `true` / `'pill'` (floating bottom-right pill) or `'corner'` (flush corner tab) when closed, for touch devices or reviewers who do not know the shortcut.
- `shortcut`: custom key string (default `` '`' ``), or `false` to disable the toggle key.
- `initialTab`: tab name to open first (`'console'`, a page name, or a visible group name).

## Persistence, URL sync and presets

- `persist`: `'local'` (default, `localStorage`), `'session'` (`sessionStorage`), or `false` (in-memory only, ideal for public demos).
- `urlSync`: `true` hydrates changed values from `?knobs=...` on load and keeps the URL in sync as controls change.
- `presets`: `{ [name]: { about?, values } }` adds a built-in `presets` tab (with local snapshot saving) and a `/preset [name]` console command. Prefer this over the `presets` extension exemplar unless custom command logic is needed.

## Built-in tabs

Control built-in tabs through `tabs`:

- `console` (default `true`): command prompt and `/` menu. Always the first tab when shown.
- `performance` (default `true`): frame rate, memory and custom `stats`.
- `changes` (default `false`): global diff across all groups with per-row Reset plus Save, Copy JSON, Copy Link and Reset all. Recommend for `hud` and side drawers.
- `presets` (default `true` when `presets` is passed, else `false`): named looks and local snapshots.
- `settings` (default `false`): live runtime `layout` and `theme` switcher plus Save / Download / Load / Reset all.
- `notes` (default `false`): persisted decision scratchpad with Copy markdown (also included in downloaded configs for wrap-up).
- `debug` (default `false`): zero-wiring page tools (element outlines, 8/64 px grid, reduce motion, animation speed).

## Vite plugin

`knobs({ controls, origins?, valuesFile? })`:

- `valuesFile`: relative path inside the project root (default `'knobs.values.json'`), watched for full reloads and written by `save`.
