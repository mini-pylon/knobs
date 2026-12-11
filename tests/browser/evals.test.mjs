import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdtemp, rm, symlink, unlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { git, REPO_ROOT } from '../../evals/lib.mjs';
import { prepareRun } from '../../evals/prepare.mjs';
import { gradeRun } from '../../evals/grade.mjs';

test('eval harness: unwired landing-react fails 1-landing-basic, properly wired passes 100%', async t => {
  const tmp = await mkdtemp(join(tmpdir(), 'knobs-eval-test-'));
  t.after(() => rm(tmp, { recursive: true, force: true }));

  const runDir = join(tmp, 'run1');
  await prepareRun('1-landing-basic', { dir: runDir, agent: 'selftest' });

  // Unwired fixture should fail checks cleanly without crashing the grader.
  const before = await gradeRun(runDir, { record: false });
  assert.equal(before.passed, false);
  assert.ok(before.checks.some(c => c.name === 'left_main_branch' && !c.passed));
  assert.ok(before.checks.some(c => c.name === 'knobs_mounted' && !c.passed));

  // Simulate an agent following skills/knobs/SKILL.md cleanly.
  git(['checkout', '-b', 'proto-landing'], runDir);
  await symlink(REPO_ROOT, join(runDir, 'node_modules', 'knobs'), 'dir');
  await writeFile(join(runDir, 'knobs.values.json'), '{}\n');
  await writeFile(join(runDir, 'vite.config.ts'), `import { defineConfig } from 'vite';
import knobs from 'knobs/vite';
export default defineConfig({ plugins: [knobs({ controls: 'src/controls.ts' })] });
`);
  await writeFile(join(runDir, 'src', 'controls.ts'), `import { defineControls } from 'knobs';
import { bindReact } from 'knobs/react';
import fileValues from '../knobs.values.json';

export const knobs = defineControls([
  {
    name: 'hero',
    about: 'Hero layout, copy, and accent',
    controls: [
      { key: 'variant', type: 'select', value: 'split', options: ['split', 'centered'], about: 'hero layout' },
      { key: 'headline', type: 'text', value: 'Ship interfaces you can actually tune', about: 'main headline' },
      { key: 'cta', type: 'text', value: 'Start building', about: 'primary button copy' },
      { key: 'lift', type: 'number', value: 6, min: 0, max: 24, step: 1, about: 'hover lift px' },
      { key: 'accent', type: 'color', value: '#e8c547', about: 'brand highlight' },
    ],
  },
], fileValues);

export const { control, onControl } = knobs;
export const useControl = bindReact(knobs);
`);
  await writeFile(join(runDir, 'src', 'Knobs.tsx'), `import { useEffect } from 'react';
import { mountKnobs } from 'knobs';
import { knobs } from './controls';

export function Knobs() {
  useEffect(() => mountKnobs(knobs, { name: 'signal' }), []);
  return null;
}
`);
  await writeFile(join(runDir, 'src', 'main.tsx'), `import { createRoot } from 'react-dom/client';
import { App } from './App';
import { Knobs } from './Knobs';
import './styles.css';

createRoot(document.getElementById('root')!).render(<><App /><Knobs /></>);
`);
  await writeFile(join(runDir, 'src', 'App.tsx'), `import { useControl } from './controls';

export function App() {
  const variant = String(useControl('hero.variant'));
  const headline = String(useControl('hero.headline'));
  const cta = String(useControl('hero.cta'));
  const lift = Number(useControl('hero.lift'));
  const accent = String(useControl('hero.accent'));

  return (
    <main className="page" style={{ '--accent': accent }}>
      <section className={\`hero hero-\${variant}\`} data-variant={variant}>
        <h1 className="headline">{headline}</h1>
        <button className="cta" type="button">{cta}</button>
        <div className="preview-card" style={{ transform: \`translateY(-\${lift}px)\` }}>Card</div>
      </section>
    </main>
  );
}
`);

  const after = await gradeRun(runDir, { record: false });
  assert.equal(after.passed, true, `Expected pass, failed checks: ${JSON.stringify(after.checks.filter(c => !c.passed), null, 2)}`);
  assert.ok(existsSync(join(runDir, '.eval', 'report.json')));
  assert.ok(existsSync(join(runDir, '.eval', 'report.md')));
  assert.ok(existsSync(join(runDir, '.eval', 'shot-1280.png')));
  assert.ok(existsSync(join(runDir, '.eval', 'shot-761.png')));
});

test('eval harness: wrapup-react passes 5-wrapup-decisions after baking values and stripping knobs', async t => {
  const tmp = await mkdtemp(join(tmpdir(), 'knobs-eval-wrap-'));
  t.after(() => rm(tmp, { recursive: true, force: true }));

  const runDir = join(tmp, 'run5');
  await prepareRun('5-wrapup-decisions', { dir: runDir, agent: 'selftest' });

  // Before wrap-up, checks should fail (knobs still wired).
  const before = await gradeRun(runDir, { record: false });
  assert.equal(before.passed, false);
  assert.ok(before.checks.some(c => c.name === 'no_knobs_mounted' && !c.passed));

  // Simulate completing Steps 10–14 wrap-up.
  await writeFile(join(runDir, 'decisions.md'), '# Prototype Decisions\n\n- Kept centered hero layout (`centered`), teal accent (`#5eead4`), overlay opacity `0.65`, and updated headline `"Tune every detail before you ship"`.\n- Dropped split hero variant.\n');
  await writeFile(join(runDir, 'vite.config.ts'), `import { defineConfig } from 'vite';
export default defineConfig({});
`);
  await writeFile(join(runDir, 'src', 'main.tsx'), `import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles.css';

createRoot(document.getElementById('root')!).render(<App />);
`);
  await writeFile(join(runDir, 'src', 'App.tsx'), `export function App() {
  return (
    <main className="page" style={{ '--accent': '#5eead4', '--overlay': '0.65' }}>
      <header className="nav"><span className="brand">Signal</span></header>
      <section className="hero hero-centered" data-variant="centered">
        <div className="hero-copy">
          <h1 className="headline">Tune every detail before you ship</h1>
          <p className="subhead">Overlay opacity: <span data-overlay>0.65</span></p>
          <button className="cta" type="button">Start building</button>
        </div>
      </section>
    </main>
  );
}
`);
  await unlink(join(runDir, 'src', 'controls.ts'));
  await unlink(join(runDir, 'src', 'Knobs.tsx'));
  await unlink(join(runDir, 'knobs.values.json'));

  const after = await gradeRun(runDir, { record: false });
  assert.equal(after.passed, true, `Expected wrapup pass, failed: ${JSON.stringify(after.checks.filter(c => !c.passed), null, 2)}`);
});
