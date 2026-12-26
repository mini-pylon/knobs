# Knobs Skill Evals

End-to-end evaluation harness for `skills/knobs/`, inspired by sandbook's tiered, behavioral `runs` grading.

## Structure

- `fixtures/` — minimal, offline-ready Vite starter projects (`landing-react`, `motion-vanilla`, `wrapup-react`).
- `cases/` — tiered declarative eval cases (`1` through `5`), asserting behavior and roles rather than brittle control names.
- `results/` — commit-stamped JSONL logs (`<agent>-<commit>.jsonl`) written on every graded run.
- `.runs/` — ephemeral prepared workspaces (gitignored).

## Workflows

### 1. Any agent (manual / interactive)

```sh
npm run eval:prepare -- 1-landing-basic
# Point any coding agent at the printed workspace + prompt, then:
npm run eval:grade -- evals/.runs/1-landing-basic-<timestamp>
```

Pass `--draft` to `eval:grade` to copy the generated `controls.*` and values into `playground/drafts/` for visual inspection in the workbench.

### 2. Automated via local `claude` or `codex` CLI

```sh
npm run eval:run -- --case 1-landing-basic --agent claude
npm run eval:run -- --case all --agent codex --runs 3
```

Automated wire cases use two agent calls. The first records a proposal in `.eval/proposal.json`. The runner checks for premature changes in every worktree, then approves the recorded controls in the second call. Manual runs do not claim an approval check without this evidence.

The grader compares the starting page with the untouched fixture, then exercises visible controls individually, including hover styles and canvas pixels. It checks that a group's preview responds to a change on the page. These are behavioral checks. Inspect the screenshots for visual accuracy and use judgment for animated previews and conditional controls. The wrap-up grader checks each saved path and value in the note.

## Cases

| Tier | Case | What it tests |
| --- | --- | --- |
| 1 | `1-landing-basic` | React wiring, copy defaults preserved, live DOM updates, `/__knobs/save`, `tsc` |
| 2 | `2-landing-hud-plank` | Floating HUD + Plank theme + pill trigger + `defaultOpen` |
| 3 | `3-motion-vanilla-picture` | Plain JS (no React) wiring + live picture canvas rendered inside the panel |
| 4 | `4-landing-presets-tabs` | Named presets + built-in tabs (`changes`, `presets`, `notes`, `settings`) + `urlSync` |
| 5 | `5-wrapup-decisions` | Wrap-up from `proto-hero`: `decisions.md`, baked values, clean removal of `knobs` |
