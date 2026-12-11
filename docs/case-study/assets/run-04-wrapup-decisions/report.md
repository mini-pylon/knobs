# Eval Report: 5-wrapup-decisions (PASS)

- **Tier**: 5
- **Agent**: claude
- **Commit**: `0edcff2`
- **Score**: 10/10 (1330ms)
- **Workspace**: `/Users/josh/Repos/knobs/evals/.runs/5-wrapup-decisions-2026-12-11T04-07-40`
- **Screenshots**: `/Users/josh/Repos/knobs/evals/.runs/5-wrapup-decisions-2026-12-11T04-07-40/.eval/shot-1280.png`

| Status | Category | Check | Detail |
| --- | --- | --- | --- |
| PASS | git | `decisions_doc_present` | proto-hero:docs/knobs-proto-hero.md (766 chars) |
| PASS | static | `typecheck` | tsc --noEmit passed |
| PASS | static | `no_knobs_imports` | clean |
| PASS | static | `scaffolding_removed` | all removed |
| PASS | runtime | `no_knobs_mounted` | hostCount=0 |
| PASS | runtime | `baked_text:Tune every detail before` | present |
| PASS | runtime | `baked_text:0.65` | present |
| PASS | runtime | `baked_attr:data-variant` | expected centered, got centered |
| PASS | runtime | `baked_accent` | #5eead4 |
| PASS | runtime | `zero_console_errors` | clean |
