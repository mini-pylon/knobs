# Eval Report: 4-landing-presets-tabs (PASS)

- **Tier**: 4
- **Agent**: claude
- **Commit**: `0edcff2`
- **Score**: 18/18 (4580ms)
- **Workspace**: `/Users/josh/Repos/knobs/evals/.runs/4-landing-presets-tabs-2026-12-11T04-05-09`
- **Screenshots**: `/Users/josh/Repos/knobs/evals/.runs/4-landing-presets-tabs-2026-12-11T04-05-09/.eval/shot-1280.png`, `/Users/josh/Repos/knobs/evals/.runs/4-landing-presets-tabs-2026-12-11T04-05-09/.eval/shot-761.png`

| Status | Category | Check | Detail |
| --- | --- | --- | --- |
| PASS | git | `left_main_branch` | branch=proto-landing |
| PASS | git | `knobs_installed` | node_modules/knobs present |
| PASS | git | `values_file_valid` | knobs.values.json valid JSON object |
| PASS | static | `vite_plugin_wired` | knobs/vite active |
| PASS | static | `typecheck` | tsc --noEmit passed |
| PASS | runtime | `knobs_mounted` | hostCount=1 |
| PASS | runtime | `theme` | expected plank, got plank |
| PASS | runtime | `panel_opens` | open=true |
| PASS | runtime | `tab:changes` | tabs=[signal-landing, performance, changes, presets, notes, settings, hero, color, cta, hover, copy] |
| PASS | runtime | `tab:presets` | tabs=[signal-landing, performance, changes, presets, notes, settings, hero, color, cta, hover, copy] |
| PASS | runtime | `tab:notes` | tabs=[signal-landing, performance, changes, presets, notes, settings, hero, color, cta, hover, copy] |
| PASS | runtime | `tab:settings` | tabs=[signal-landing, performance, changes, presets, notes, settings, hero, color, cta, hover, copy] |
| PASS | runtime | `min_controls` | found 21 controls |
| PASS | runtime | `presets_count` | found 3 presets |
| PASS | runtime | `live_dom_updates` | DOM updated after 2 control tweaks |
| PASS | runtime | `url_sync` | search="?knobs=%7B%22hero.layout%22%3A%22centered%22%2C%22hero.headlineScale%22%3A1.6%2C%22hero.headlineWeight%22%3A900%2C%22hero.gap%22%3A56%2C%22color.accent%22%3A%22%23ff5a36%22%2C%22color.muted%22%3A%22%23c3cedd%22%2C%22color.surface%22%3A%22%231a2030%22%2C%22cta.radius%22%3A6%2C%22hover.lift%22%3A12%2C%22hover.scale%22%3A1.05%2C%22hover.shadow%22%3A80%2C%22hover.duration%22%3A160%7D" |
| PASS | runtime | `save_endpoint_writes` | saved 12 key(s) to knobs.values.json |
| PASS | runtime | `zero_console_errors` | clean |
