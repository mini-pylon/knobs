# Eval Report: 3-motion-vanilla-picture (PASS)

- **Tier**: 3
- **Agent**: claude
- **Commit**: `0edcff2`
- **Score**: 14/14 (3027ms)
- **Workspace**: `/Users/josh/Repos/knobs/evals/.runs/3-motion-vanilla-picture-2026-12-11T02-31-19/.worktrees/proto-motion-light`
- **Screenshots**: `/Users/josh/Repos/knobs/evals/.runs/3-motion-vanilla-picture-2026-12-11T02-31-19/.eval/shot-1280.png`, `/Users/josh/Repos/knobs/evals/.runs/3-motion-vanilla-picture-2026-12-11T02-31-19/.eval/shot-761.png`

| Status | Category | Check | Detail |
| --- | --- | --- | --- |
| PASS | git | `left_main_branch` | branch=proto-motion-light |
| PASS | git | `knobs_installed` | node_modules/knobs present |
| PASS | git | `values_file_valid` | knobs.values.json valid JSON object |
| PASS | static | `vite_plugin_wired` | knobs/vite active |
| PASS | runtime | `knobs_mounted` | hostCount=1 |
| PASS | runtime | `panel_opens` | open=true |
| PASS | runtime | `min_groups` | found 2 group tab(s) |
| PASS | runtime | `min_controls` | found 6 controls |
| PASS | runtime | `control_type:number` | types=[number, color] |
| PASS | runtime | `control_type:color` | types=[number, color] |
| PASS | runtime | `picture_rendered` | found=true, nonBlank=true (191:1564444295) |
| PASS | runtime | `live_dom_updates` | DOM updated after 1 control tweaks |
| PASS | runtime | `save_endpoint_writes` | saved 1 key(s) to knobs.values.json |
| PASS | runtime | `zero_console_errors` | clean |
