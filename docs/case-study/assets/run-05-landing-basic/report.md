# Eval Report: 1-landing-basic (PASS)

- **Tier**: 1
- **Agent**: claude
- **Commit**: `9404c75`
- **Score**: 18/18 (3549ms)
- **Workspace**: `/Users/josh/Repos/knobs/evals/.runs/1-landing-basic-2026-12-11T04-46-13`
- **Screenshots**: `/Users/josh/Repos/knobs/evals/.runs/1-landing-basic-2026-12-11T04-46-13/.eval/shot-1280.png`, `/Users/josh/Repos/knobs/evals/.runs/1-landing-basic-2026-12-11T04-46-13/.eval/shot-761.png`

| Status | Category | Check | Detail |
| --- | --- | --- | --- |
| PASS | git | `left_main_branch` | branch=proto-landing |
| PASS | git | `knobs_installed` | node_modules/knobs present |
| PASS | git | `values_file_valid` | knobs.values.json valid JSON object |
| PASS | static | `vite_plugin_wired` | knobs/vite active |
| PASS | static | `typecheck` | tsc --noEmit passed |
| PASS | static | `copy_default:Ship interfaces you can ` | preserved |
| PASS | static | `copy_default:Start building` | preserved |
| PASS | runtime | `knobs_mounted` | hostCount=1 |
| PASS | runtime | `panel_opens` | open=true |
| PASS | runtime | `min_groups` | found 3 group tab(s) |
| PASS | runtime | `min_controls` | found 7 controls |
| PASS | runtime | `control_type:select` | types=[select, text, number, color] |
| PASS | runtime | `control_type:text` | types=[select, text, number, color] |
| PASS | runtime | `control_type:number` | types=[select, text, number, color] |
| PASS | runtime | `control_type:color` | types=[select, text, number, color] |
| PASS | runtime | `live_dom_updates` | DOM updated after 2 control tweaks |
| PASS | runtime | `save_endpoint_writes` | saved 2 key(s) to knobs.values.json |
| PASS | runtime | `zero_console_errors` | clean |
