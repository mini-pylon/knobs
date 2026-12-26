# knobs

A control drawer for web prototypes. You declare controls for a page's
layout variants, the numbers and colors that shape it, and its copy. A
drawer then lets you change them live while the page runs, and saves what
you chose to `knobs.values.json`.

Knobs comes with an agent skill. You tell your coding agent "let's start a
new prototype", and it puts knobs on a prototype branch, reads the project,
proposes controls, and wires them once you say go. When you're done, it
writes down what you chose.

## Try it locally

Run `npm install` and `npm run demo`, then visit [the interactive demo](http://127.0.0.1:5381/). The page uses the [four preview recipes](skills/knobs/recipes.js). Tune it, hold backslash to compare with the original, then copy the decisions from Notes. Shift + backslash compares only the current group. The demo runs entirely in the browser.

## With an agent

```
npx skills add mini-pylon/knobs
```

This installs the `knobs` skill for Claude Code, Codex, Cursor and the
other agents [`skills`](https://github.com/vercel-labs/skills) supports.
Then, in a project, ask your agent to start a prototype or to add a control
drawer. The skill installs the package itself.

If you keep a checkout of knobs, set `KNOBS_DIR` to its path. The skill
then links the package from there, so a change to knobs reaches your
prototype on a reload.

For this checkout, use `KNOBS_DIR` until the matching Git tag is available.

## By hand

```
npm install --save-dev github:mini-pylon/knobs#semver:^0.1.1
```

1. Write a controls file. [`skills/knobs/templates/controls.ts`](skills/knobs/templates/controls.ts)
   shows every control type: `select`, `text`, `number`, `toggle` and `color`.
2. Add the Vite plugin: `knobs({ controls: 'src/controls.ts' })` from `knobs/vite`.
3. Mount the drawer once, on the client: see [`templates/Knobs.tsx`](skills/knobs/templates/Knobs.tsx),
   or call `mountKnobs(knobs, { name })` after load without React.
4. Read values with `useControl('group.key')` in React, or `control` and
   `onControl` elsewhere.

In the page, backtick opens the panel, `save` writes `knobs.values.json`,
and `~` opens the performance tab.

`mountKnobs` also supports `layout` (`drawer`, `drawer-top`, `drawer-left`,
`drawer-right`, `hud`), `theme` (`terminal`, `plank`, `plank-light`, `auto`, `dial`, `dial-light`, `dial-auto`),
`trigger`, `defaultOpen`, `persist`, `urlSync`, `presets`, and optional
built-in `tabs` (`changes`, `presets`, `settings`, `notes`, `debug`). See
[`skills/knobs/options.md`](skills/knobs/options.md).

## Requirements

- Vite 8 for `save`. Vite 7 should work but is untested. Without Vite, the
  drawer still runs, and `export` prints the values.
- React 18 or later for `knobs/react`. It's optional.

## Development

```
npm install
npm run playground
npm run test:unit
npm run test:browser
```

`npm run playground` starts the local workbench at `http://127.0.0.1:5380/`
(grid view at `/grid.html`). Pass `-- --port <port>` to change the port.

Run `npm run test:install` to pack this checkout and exercise it in an isolated project. After pushing a matching release tag, `npm run test:install -- --github` checks the GitHub install path without `KNOBS_DIR`. The tag workflow runs that check automatically.

## License

MIT
