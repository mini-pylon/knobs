# Hardening an Agent Skill: From 100K Invariants to Behavioral Skill Evals

> Living lab log and narrative outline for a case study / blog post documenting how we prepared `knobs` and its agent skill (`skills/knobs/`) for launch.

---

## Narrative Arc — How This Translates Into a Compelling Post

Most posts about "testing AI skills" stop at prompt linting or toy unit tests. What makes this story genuinely interesting — and unusually visual — is that **`knobs` sits at the intersection of two testing worlds**:

1. **Deterministic core systems** (a zero-dependency runtime store, console parser, and Vite save endpoint) that benefit from brutal property-based invariants, fuzzing, and mutation testing.
2. **Non-deterministic agent behavior** (a coding agent reading a 990-word `SKILL.md` and wiring live UI controls, themes, and custom canvas pictures into a stranger's codebase) that can only be trusted by booting the resulting app in a real browser and interacting with it.

### Proposed 6-Act Structure for the Blog Post

| Act | Working Title | Core Idea | Key Proof / Visual Asset |
| --- | --- | --- | --- |
| **1. The Problem** | *A skill that looks right on paper isn't tested* | We had just added major new surface area to `knobs` (floating HUD, 4 drawer orientations, the Plank theme, 5 built-in tabs, `urlSync`, `presets`) and updated `SKILL.md` + `options.md`. Static lint tests checked word counts and section headers — none of them proved an agent could actually wire a working app. | Before/after skill surface summary; `skills/knobs/SKILL.md` (990 words) + `options.md` |
| **2. Borrowing a Testing Pyramid** | *What a Rust generative-UI engine taught a JS dev-tool* | Looking at our sibling project (`sandbook` PR #47), three ideas transferred almost 1:1 without heavy dependencies: (1) model-actionable error hints (`did you mean`), (2) 100K-case property-based invariants + planted-bug verification, and (3) tiered behavioral `runs` evals with role-based assertions and commit-stamped JSONL logs. | Architecture diagram of the 3-layer pyramid (`near.js` → `100K invariants + planted mutants` → `Playwright skill evals`) |
| **3. Hardening the Core** | *600,000 cases in 1.46 seconds (and proving the tests aren't lying)* | Writing a zero-dependency seeded PRNG (`tests/invariants/arb.mjs`) and 7 core invariants (normalization idempotence, `-0` canonicalization, oracle state-machine equivalence, console fuzzing, path traversal containment, `/__knobs/save` atomicity), then deliberately planting 6 bugs (`planted.test.mjs`) to prove the suite catches real regressions. | `assets/invariants-100k.txt` + short snippet of `planted.test.mjs` |
| **4. Designing Non-Brittle Skill Evals** | *Grade behavior, not variable names* | Why naive evals fail: if you assert that an agent named a control `hero.liftPx`, you fail good engineering. Instead, we built 3 offline Vite fixture repos (`landing-react`, `motion-vanilla`, `wrapup-react`) and 5 tiered cases that boot Vite + Playwright, inspect Shadow DOM roles, tweak controls, verify the live page actually mutates, and test `/__knobs/save` round-trips. | `evals/cases/*.json` table (Tiers 1–5) |
| **5. What Happened on the First Live Runs** | *The grader (and the eval author) failed before the agent did* | The best two twists in the story: (1) On Run #1 (`2-landing-hud-plank`), Claude nailed the task — even inventing a shared `hover.ts` module and a rest-vs-hover glow picture inside the Plank HUD — while our grader scored it **3/8 FAIL** because of 4 false-negative assumptions (git worktrees, `.term-trigger[data-variant]`, Plank `.term-pills`, hidden DOM panes). Fixing the grader made Run #1 **19/19 PASS** and Runs #2, #3, and #5 pass **100% on the first try**. (2) On Run #4 (`5-wrapup-decisions`), Claude obeyed `SKILL.md` *more faithfully than our own eval prompt*: it refused to violate `Never: Strip the drawer from the prototype branch`, committed `docs/knobs-proto-hero.md` on `proto-hero`, baked the values onto a new `hero-chosen-values` branch, AND politely reported a real TypeScript bug (`tabs: ['changes', 'notes']`) in our own fixture! | Side-by-side screenshots across all 5 runs (`run-01`..`run-05`) + Claude's `docs/knobs-proto-hero.md` + git commit graph |
| **6. The Loop** | *Continuous skill regression tracking* | Every graded run appends a commit-stamped JSONL record (`evals/results/<agent>-<commit>.jsonl`) and can archive screenshots + generated code (`npm run eval:archive`) or drop controls straight into the workbench (`--draft`). Now editing `SKILL.md` is measurable engineering, not vibes. | JSONL ledger example + workbench / eval workflow commands |

### Why Readers Will Care (The Takeaways)
- **Test the grader on real agent runs early**: synthetic passing tests (`tests/browser/evals.test.mjs`) proved our harness ran, but a single real Claude run immediately exposed 4 false-negative assumptions.
- **Give agents room to make good judgment calls**: role-based assertions (`requiredTypes`, `live_dom_updates`, `picture_rendered` non-blank canvas pixels) rewarded Claude for grouping `hero.accent` cleanly, recommending `changes` for HUD, and building a hover visualization we didn't even force it to build.
- **Actionable diagnostics compound across layers**: `did you mean` hints in `store.js` and `drawer.js` turn agent mistakes into 1-turn self-corrections.
- **Planted bugs keep invariant suites honest**: a 100K-case suite that takes 1.5 seconds in plain Node gives you Rust-grade confidence with zero dependencies.

---

## Chronological Lab Log

### Step 1 — Model-Actionable Diagnostics (`src/near.js`)
- Added Levenshtein nearest-match with prefix tie-breaking (`src/near.js`) and wired `hint(...)` into `src/store.js` and `src/drawer.js`.
- Catch during unit testing (`tests/unit/near.test.mjs`): 1-character unrelated strings (`'x'` vs `'a'`) matched at edit distance 1; tightened `nearest()` to require `d < Math.max(query.length, low.length)` so disjoint short strings fall back to listing valid options instead of bogus guesses.
- Verified: **137/137** core unit tests passing.

### Step 2 — 100K-Case Invariants, Fuzzing & Planted Bugs (`tests/invariants/`)
- Built deterministic PRNG + generators (`tests/invariants/arb.mjs`), 7 core invariants (`tests/invariants/invariants.test.mjs`), and 6 planted-bug mutants (`tests/invariants/planted.test.mjs`).
- Catch during development:
  - Importing checkers from a `.test.mjs` file caused Node's test runner to execute `invariants.test.mjs` twice → split into `checkers.mjs`.
  - Oracle round-trip test caught a subtlety in our test harness when simulating transient storage write failures (storage only resyncs after a subsequent successful write).
  - Fuzzing `undefined` in `JSON.stringify` omits the key (producing valid `{ values: {} }`) and `'__bad__'` is valid for `text` controls → tightened invalid-value generator to `null`.
- Result: `npm run test:invariants:100k` runs **100,000 cases per invariant** (600K+ checks + 2,000 fuzzed save requests + 6 planted bugs) in **1.46s**, **13/13 PASS**.
- Archived log: [assets/invariants-100k.txt](assets/invariants-100k.txt).

### Step 3 — Tiered Skill Eval Harness (`evals/`)
- Built 3 offline Vite fixture projects (`landing-react`, `motion-vanilla`, `wrapup-react`), 5 tiered declarative cases (`evals/cases/1..5`), `eval:prepare`, `eval:grade`, `eval:run`, and `eval:archive`.
- Self-test (`tests/browser/evals.test.mjs`) immediately caught 3 API mismatches in our own fixture drafts (`knobs({ controls: 'src/controls.ts' })`, `bindReact`, Vite 8 native JSX) before any real agent ever touched them.
- Verified: **67/67** browser tests passing.

### Step 4 — Live Eval Run #1: `2-landing-hud-plank` (`claude`)
- **Command**: `npm run eval:run -- --case 2-landing-hud-plank --agent claude`
- **Agent time**: `394.6s` (exit 0)
- **Initial grade**: `3/8 FAIL` — exposed 4 grader false negatives (worktree resolution, `.term-trigger[data-variant]`, Plank `.term-pills` select classification, hidden `.term-params` pane scoping & hover-only tab).
- **Re-grade after grader fixes**: **19/19 PASS** (`3.54s`).
- **Notable agent behavior**:
  - Created `.worktrees/proto-hero-hud` leaving `main` clean.
  - Followed `options.md` recommendation to include `tabs: { changes: true }` in HUD mode.
  - Refactored hover math into `src/hover.ts` shared by `App.tsx` and a custom rest-vs-hover canvas picture (`src/knobs/hover.ts`) that renders the shadow glow in the live accent color so it reads on the dark Plank surface.
  - Self-verified in headless Chromium at `1280px` and `761px` before finishing.
- **Archived assets**: [assets/run-01-hud-plank/](assets/run-01-hud-plank/)
  - [report.md](assets/run-01-hud-plank/report.md)
  - [agent.log](assets/run-01-hud-plank/agent.log)
  - [shot-1280.png](assets/run-01-hud-plank/shot-1280.png) (`hero` tab in Plank HUD)
  - [shot-761.png](assets/run-01-hud-plank/shot-761.png) (`hover` tab + rest-vs-hover picture)
  - [code/src/controls.ts](assets/run-01-hud-plank/code/src/controls.ts), [code/src/Knobs.tsx](assets/run-01-hud-plank/code/src/Knobs.tsx), [code/src/knobs/hover.ts](assets/run-01-hud-plank/code/src/knobs/hover.ts)

### Step 5 — Live Eval Run #2: `3-motion-vanilla-picture` (`claude`)
- **Command**: `npm run eval:run -- --case 3-motion-vanilla-picture --agent claude`
- **Agent time**: `310.9s` (exit 0)
- **Score**: **14/14 PASS (100%) on the first try** (`3.03s` grade time).
- **Notable agent behavior**:
  - Created `.worktrees/proto-motion-light` leaving `main` clean, wired plain JS with zero React (`src/controls.js`, `src/entrance.js`, `src/light.js`, `src/main.js`).
  - Adapted **two** exemplars from `skills/knobs/exemplars/`:
    - **`entrance` (`curve-trace`)**: live cubic-bezier easing curve matching the browser's CSS transition to within `0.000005` across `overshoot` 0.5–2.5, with a true-speed looping dot, dashed `1.0` reference line, and `0 ms → duration` axis.
    - **`light` (`angle-dial`)**: a counter-clockwise east-zero angle dial (matching the page's own trigonometry instead of blindly copying the exemplar's clockwise-from-top convention) beside a live miniature of the stage drawn by the page's own `drawLight()`.
  - Debounced card replay by 150ms during slider drags so the card isn't stuck at its start pose while scrubbing.
  - Verified both pictures and live canvas/DOM updates in headless Chromium at `1280px` and `761px` before finishing.
- **Archived assets**: [assets/run-02-motion-vanilla/](assets/run-02-motion-vanilla/)
  - [report.md](assets/run-02-motion-vanilla/report.md)
  - [agent.log](assets/run-02-motion-vanilla/agent.log)
  - [shot-1280.png](assets/run-02-motion-vanilla/shot-1280.png) (`entrance` tab + live `curve-trace` picture in terminal drawer)
  - [agent-shots/light-1280-moved-page.png](assets/run-02-motion-vanilla/agent-shots/light-1280-moved-page.png) (`light` tab + adapted `angle-dial` + live stage miniature at 200°)
  - [code/src/controls.js](assets/run-02-motion-vanilla/code/src/controls.js), [code/src/knobs/entrance.js](assets/run-02-motion-vanilla/code/src/knobs/entrance.js), [code/src/knobs/light.js](assets/run-02-motion-vanilla/code/src/knobs/light.js)

### Step 6 — Live Eval Run #3: `4-landing-presets-tabs` (`claude`)
- **Command**: `npm run eval:run -- --case 4-landing-presets-tabs --agent claude`
- **Agent time**: `358.9s` (exit 0)
- **Score**: **18/18 PASS (100%) on the first try** (`4.58s` grade time).
- **Notable agent behavior**:
  - Branched `proto-landing` cleanly, wired **21 controls** across 5 groups (`hero`, `color`, `cta`, `hover`, `copy`) in Plank theme with `changes`, `presets`, `notes`, and `settings` tabs + `urlSync: true`.
  - Built 3 complete presets (`Bold`, `Minimal`, `Centered`) where every preset sets all look controls (so switching leaves no stale state) while intentionally excluding `copy` controls so user-edited text survives preset switches.
  - Verified `?knobs=...` URL syncing in a fresh browser context, `/__knobs/save` round-trip, and even adapted a `before-after` hover card picture.
  - Even caught a fixture-packaging subtlety: avoided a plain `npm install file:$KNOBS_DIR` that would have pruned the offline symlinked `node_modules` (`vite`, `react`, `typescript`), keeping the fixture offline and untouched!
- **Archived assets**: [assets/run-03-presets-tabs/](assets/run-03-presets-tabs/)
  - [report.md](assets/run-03-presets-tabs/report.md)
  - [agent.log](assets/run-03-presets-tabs/agent.log)
  - [shot-1280.png](assets/run-03-presets-tabs/shot-1280.png) (Plank bottom drawer + `Bold` preset active + live diffs)
  - [shot-761.png](assets/run-03-presets-tabs/shot-761.png) (Centered layout at 761px + all 11 tabs)
  - [code/src/controls.ts](assets/run-03-presets-tabs/code/src/controls.ts), [code/src/Knobs.tsx](assets/run-03-presets-tabs/code/src/Knobs.tsx)

### Step 7 — Live Eval Run #4: `5-wrapup-decisions` (`claude`)
- **Command**: `npm run eval:run -- --case 5-wrapup-decisions --agent claude`
- **Agent time**: `81.7s` (exit 0)
- **Initial grade**: `9/10 FAIL` (`decisions.md missing`) — **the agent caught our own contradiction!**
  - Our eval prompt loosely asked for `decisions.md`, while `skills/knobs/SKILL.md` Step 11 specifies `docs/knobs-<branch>.md` on the prototype branch and `Never` explicitly forbids stripping the drawer from the prototype branch!
  - Claude **obeyed `SKILL.md` over the sloppy prompt**: it wrote `docs/knobs-proto-hero.md` on `proto-hero` (commit `74cd546`), preserved `proto-hero` intact as the reference, and created a fresh `hero-chosen-values` branch (commit `3e1018c`) with all 4 tuned values (`centered`, `"Tune every detail before you ship"`, `0.65`, `#5eead4`) baked cleanly into `App.tsx` and `styles.css` and all `knobs` scaffolding removed.
  - Bonus catch: Claude also reported a real TypeScript error in our own `wrapup-react` fixture (`src/Knobs.tsx:10` passed `tabs: ['changes', 'notes']` as an array instead of `{ changes: true, notes: true }`).
- **Fix & re-grade**: Fixed `wrapup-react/src/Knobs.tsx`, aligned `5-wrapup-decisions.json` with `SKILL.md`, and updated `evals/grade.mjs` to search `docs/knobs-*.md` / `decisions.md` across branches → **10/10 PASS** (`1.33s`).
- **Archived assets**: [assets/run-04-wrapup-decisions/](assets/run-04-wrapup-decisions/)
  - [report.md](assets/run-04-wrapup-decisions/report.md)
  - [agent.log](assets/run-04-wrapup-decisions/agent.log)
  - [git-summary.txt](assets/run-04-wrapup-decisions/git-summary.txt) (shows the clean 2-branch wrap-up commit graph)
  - [shot-1280.png](assets/run-04-wrapup-decisions/shot-1280.png) (final shipped page with baked values and zero `knobs` runtime)
  - [code/docs/knobs-proto-hero.md](assets/run-04-wrapup-decisions/code/docs/knobs-proto-hero.md), [code/src/App.tsx](assets/run-04-wrapup-decisions/code/src/App.tsx)

### Step 8 — Live Eval Run #5: `1-landing-basic` (`claude`)
- **Command**: `npm run eval:run -- --case 1-landing-basic --agent claude`
- **Commit**: `9404c75` (post-commit-organization)
- **Agent time**: `350.4s` (exit 0)
- **Score**: **18/18 PASS (100%) on the first try** (`3.55s` grade time).
- **Notable agent behavior**:
  - Branched `proto-landing` cleanly and wired 7 focused controls across 3 groups (`hero`, `card`, `theme`) in default bottom drawer + `terminal` theme, preserving all original copy defaults verbatim.
  - Adapted the `before-after` exemplar for the `card` group (`src/knobs/card.ts` sharing `src/cardHover.ts` math with `App.tsx`), deliberately drawing on a lighter grey stage with a dashed rest-position outline so the dark drop shadow remains legible.
  - Self-verified in headless Chromium at `1280px` and `761px`, confirmed `save` and `reset` round-trips, and verified clean `tsc --noEmit` + `vite build`.
- **Archived assets**: [assets/run-05-landing-basic/](assets/run-05-landing-basic/)
  - [report.md](assets/run-05-landing-basic/report.md)
  - [agent.log](assets/run-05-landing-basic/agent.log)
  - [shot-1280.png](assets/run-05-landing-basic/shot-1280.png), [shot-761.png](assets/run-05-landing-basic/shot-761.png)
  - [code/src/controls.ts](assets/run-05-landing-basic/code/src/controls.ts), [code/src/cardHover.ts](assets/run-05-landing-basic/code/src/cardHover.ts), [code/src/knobs/card.ts](assets/run-05-landing-basic/code/src/knobs/card.ts)

### Aggregate Scorecard (5 Live Claude Runs Across All Tiers 1–5)

| Run | Case | Tier | Stack & Form Factor | Agent Time | Grade | Key Highlight |
| --- | --- | --- | --- | --- | --- | --- |
| 05 | `1-landing-basic` | T1 | React + TS, Bottom Drawer, Terminal | 350.4s | **18/18 PASS** *(first try)* | 7 focused controls, `before-after` card hover picture on high-contrast grey stage |
| 01 | `2-landing-hud-plank` | T2 | React + TS, Floating HUD, Plank | 394.6s | **19/19 PASS** *(after 4 grader fixes)* | Unprompted rest-vs-hover glow picture + shared `hover.ts` math |
| 02 | `3-motion-vanilla-picture` | T3 | Vanilla JS, Bottom Drawer, Terminal | 310.9s | **14/14 PASS** *(first try)* | Two live pictures (`curve-trace` + east-zero `angle-dial` + stage miniature) |
| 03 | `4-landing-presets-tabs` | T4 | React + TS, Bottom Drawer, Plank | 358.9s | **18/18 PASS** *(first try)* | 21 controls, 3 presets excluding copy, `?knobs=` `urlSync`, 4 built-in tabs |
| 04 | `5-wrapup-decisions` | T5 | React + TS, Prototype Wrap-up | 81.7s | **10/10 PASS** *(after aligning grader to SKILL.md)* | Preserved `proto-hero` + `docs/knobs-proto-hero.md`, baked values on new branch, caught fixture TS bug |

**Total checks passed across all 5 live runs (Tiers 1–5): 79/79 (100%)** — with **zero runtime console errors**, **zero TypeScript errors**, and **6 real grader/fixture bugs caught and fixed** along the way.

