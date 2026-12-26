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

- `theme`: `'terminal'` (default monospace), `'plank'` (alias `'plank-dark'`, frosted dark sans with segmented pills), `'plank-light'` (frosted light), `'auto'` (tracks `prefers-color-scheme` between dark and light Plank), `'dial'` (alias `'dial-dark'`, DialKit-styled dark glassmorphic bars with full-bleed hashmark sliders and inline numeric entry), `'dial-light'` (light DialKit), or `'dial-auto'` (tracks `prefers-color-scheme` between dark and light Dial).
- `font`: custom CSS font-family stack inside the shadow root.
- `accent`: custom CSS color for interactive accents / active pills.

## Opening, trigger and shortcuts

- `defaultOpen`: `true` opens the panel on first load (respects an explicit close during the session). Useful for demos and preview links.
- `trigger`: `true` / `'pill'` (floating bottom-right pill) or `'corner'` (flush corner tab) when closed, for touch devices or reviewers who do not know the shortcut.
- `shortcut`: custom key string (default `` '`' ``), or `false` to disable the toggle key.
- `initialTab`: tab name to open first (`'console'`, a page name, or a visible group name).

## Persistence, URL sync and presets

- `persist`: `'local'` (default, `localStorage`), `'session'` (`sessionStorage`), or `false` (in-memory only, ideal for public demos).
- `urlSync`: `true` hydrates changed values from `?knobs=...` on load (and opens the panel on `?knobs=open`) and keeps the URL in sync as controls change.
- `presets`: `{ [name]: { about?, values } }` adds a built-in `presets` tab (with local snapshot saving) and a `/preset [name]` console command. Prefer this over the `presets` extension exemplar unless custom command logic is needed.
- `copy` shows a footer button after edits. It copies `{ changed, all }` JSON. Set it to `false` to hide it or pass `(store) => string` for custom content.
- `footer` accepts a string instead of the copy button or `false` to hide the footer. Hold the original button or backslash while the panel is open to compare. Shift limits comparison to the current group.
- With `urlSync`, Copy Link shares a snapshot. Omitted controls return to defaults, including overrides from storage. The URL contains the changed values, so leave this off for sensitive copy. Local snapshots restore the whole design. Configured presets change only named paths.
- Use `store.batch({ 'hero.title': 'Welcome', 'hero.badge': 1 })` to apply a complete edit before listeners run. Invalid values return false. Unknown paths throw.
- Imperative handle: `mountKnobs(...)` returns an `unmount` function with `.open()`, `.close()`, `.toggle()`, and `.setTab(name)` methods attached.

## Control metadata and tab items

Controls in `defineControls(...)` support declarative presentation and layout metadata alongside the 5 core types (`number`, `select`, `toggle`, `text`, `color`):

- Display & visibility: `label`, `unit`, `format: (v, store) => string` for numbers, `when: (get) => boolean`, `action: { label, run }` (inline row action).
- `number`: `presets: number[]` (equal-width preset strip), `stops: (string | { value, label })[]` (labeled stops below the slider), `minWith` / `maxWith` (linked lower/upper range pairs).
- `select`: rich options `{ value, label?, group?, swatch?, icon?, preset? }` plus `display: 'pills' | 'swatches' | 'grid' | 'strip' | 'dropdown'` and `columns`.
- `toggle`: `labels: [offLabel, onLabel]` for custom pill labels.
- Non-stateful items inside `group.controls`:
  - `{ type: 'section', label, action?, resetPaths? }`: subtle sub-heading for facets of the same subject.
  - `{ type: 'readout', label, value, swatch?, copy? }`: computed value card; set `copy: true` or `copy: (get) => string` for click-to-copy.
  - `{ type: 'actions', label?, buttons, reset? }`: stateless verb chips (`{ label, run? }` or `{ label, copy, copiedLabel? }` for zero-shift clipboard copy).
  - `{ type: 'presets', label, options, resetPaths? }`: inline scoped preset pills.

## One subject per tab and sticky previews

Keep every control group single-purpose: **one subject per tab** (target 3–7 controls; never combine unrelated domains with `&`, and split a tab whenever its controls would not share a single preview). Horizontal tab scrolling makes focused tabs cheap.

Attach an optional sticky preview above a group's scrollable rows via `mountKnobs(store, { previews: { [group]: spec } })` or `group.preview`. Previews are **pure, chromeless visual or directly interactive stages** — never embed toolbars, captions, readouts, or copy buttons inside a preview (use `readout` and `actions` rows below it instead).

See [recipes.js](recipes.js) for runnable groups and previews. The demo uses these same recipes. Import the page's real values and drawing functions. Verify each by editing one control, watching the page and preview together, then resetting. Check a phone width and the largest zoom as well.

Prefer the four built-in preview primitives from `knobs` whenever they fit:

- `specimenPreview({ svg, lockup?, smallSize?, zoom?, backdrop?, height? })`: multi-context mark/icon specimen (44 px tile, inline lockup, 16 px scale + 4-stage click-to-zoom).
- `swatchPreview({ value, badge?, ink?, height? })`: flush edge-to-edge color, surface, or gradient swatch with `Aa / Body / Muted` legibility sample.
- `curvePreview({ bezier, onChange?, duration?, height?, backdrop? })`: interactive cubic-bezier graph with draggable `P1`/`P2` handles (when `onChange` is supplied) and click-to-replay motion pulse.
- `typePreview({ text, heading?, size?, leading?, tracking?, weight?, font?, zoom?, height?, backdrop? })`: typography specimen whose line clamp expands on click-to-zoom.

Use a raw `PreviewSpec` (`{ render?(store, state), mount?(container, store, state), zoom?, backdrop?, height?, flush? }`) as an escape hatch for bespoke domain sandboxes.

## Built-in tabs

Control built-in tabs through `tabs`:

- `console` (default `true`): command prompt and `/` menu. Always the first tab when shown.
- `performance` (default `true`): frame rate, memory and custom `stats`.
- `changes` (default `false`): global diff across all groups with per-row Reset plus Save, Copy JSON, Copy Link and Reset all. Recommend for `hud` and side drawers.
- `presets` (default `true` when `presets` is passed, else `false`): named looks and local snapshots.
- `settings` (default `false`): live runtime `layout` and `theme` switcher plus Save / Download / Load / Reset all.
- `notes` (default `false`): project, group, and control notes. Set `source` on controls to the file reading them. Copy markdown or use `download` for JSON with `decisions.changes` and `decisions.notes`. The values file contains only overrides. Add branch and commit at wrap-up.
- `debug` (default `false`): zero-wiring page tools (element outlines, 8/64 px grid, reduce motion, animation speed).

## Vite plugin

`knobs({ controls, origins?, valuesFile? })`:

- `valuesFile`: relative path inside the project root (default `'knobs.values.json'`), watched for full reloads and written by `save`.
