# Knobs decisions: proto-hero

Prototype branch `proto-hero` at `8919c5d`, the reference for these choices.

| Control | Default | Chosen | Read in |
|---|---|---|---|
| `hero.variant` | `split` | `centered` | `src/App.tsx` |
| `hero.headline` | `Ship interfaces you can actually tune` | `Tune every detail before you ship` | `src/App.tsx` |
| `hero.overlay` | `0.4` | `0.65` | `src/App.tsx` |
| `hero.accent` | `#e8c547` | `#5eead4` | `src/App.tsx` |

Controls left at their defaults are not listed; all four `hero` controls were changed. Production code gets these values written in directly; the drawer and its reads stay on the prototype branch.

No rationale is recorded: the `notes` tab keeps its text in the browser, and none was exported into the repository.
