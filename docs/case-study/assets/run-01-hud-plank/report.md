# Eval Report: 2-landing-hud-plank (PASS)

- **Tier**: 2
- **Agent**: claude
- **Commit**: `0edcff2`
- **Score**: 19/19 (3540ms)
- **Workspace**: `/Users/josh/Repos/knobs/evals/.runs/2-landing-hud-plank-2026-12-10T21-49-44/.worktrees/proto-hero-hud`
- **Screenshots**: `/Users/josh/Repos/knobs/evals/.runs/2-landing-hud-plank-2026-12-10T21-49-44/.eval/shot-1280.png`, `/Users/josh/Repos/knobs/evals/.runs/2-landing-hud-plank-2026-12-10T21-49-44/.eval/shot-761.png`

| Status | Category | Check | Detail |
| --- | --- | --- | --- |
| PASS | git | `left_main_branch` | branch=proto-hero-hud |
| PASS | git | `knobs_installed` | node_modules/knobs present |
| PASS | git | `values_file_valid` | knobs.values.json valid JSON object |
| PASS | static | `vite_plugin_wired` | knobs/vite active |
| PASS | static | `typecheck` | tsc --noEmit passed |
| PASS | static | `copy_default:Ship interfaces you can ` | preserved |
| PASS | runtime | `knobs_mounted` | hostCount=1 |
| PASS | runtime | `default_open` | open=true |
| PASS | runtime | `layout` | expected hud, got hud |
| PASS | runtime | `theme` | expected plank, got plank |
| PASS | runtime | `trigger` | trigger=pill |
| PASS | runtime | `panel_opens` | open=true |
| PASS | runtime | `min_controls` | found 14 controls |
| PASS | runtime | `control_type:select` | types=[select, number, color, text] |
| PASS | runtime | `control_type:text` | types=[select, number, color, text] |
| PASS | runtime | `control_type:color` | types=[select, number, color, text] |
| PASS | runtime | `live_dom_updates` | DOM updated after 3 control tweaks |
| PASS | runtime | `save_endpoint_writes` | saved 3 key(s) to knobs.values.json |
| PASS | runtime | `zero_console_errors` | clean |
