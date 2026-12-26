import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm, symlink, unlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { git, REPO_ROOT } from '../../evals/lib.mjs';
import { prepareRun } from '../../evals/prepare.mjs';
import { reviewProposal } from '../../evals/proposal.mjs';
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

  const base = git(['rev-parse', 'HEAD'], runDir);
  const proposal = 'Proposal\nCONTROL hero.headline\nCONTROL hero.cta';
  assert.equal(reviewProposal(runDir, base, proposal).passed, true);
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
  const app = join(runDir, 'src', 'App.tsx');
  const original = await readFile(app, 'utf8');
  const wired = "import { useControl } from './controls';\n" + original
    .replace('const [hovered', `const variant = useControl('hero.variant');
  const lift = useControl('hero.lift');
  const [hovered`)
    .replace("'#e8c547'", "useControl('hero.accent')")
    .replace('className="hero hero-split"', 'className={"hero hero-" + variant}')
    .replace('Ship interfaces you can actually tune', "{useControl('hero.headline')}")
    .replace('Start building', "{useControl('hero.cta')}")
    .replace("'translateY(-6px) scale(1.02)'", "'translateY(-' + lift + 'px) scale(1.02)'");
  assert.equal(reviewProposal(runDir, base, proposal).passed, false);
  await writeFile(app, wired.replace("{useControl('hero.cta')}", 'Start building'));
  const partial = await gradeRun(runDir, { record: false });
  assert.ok(partial.checks.some(c => c.name === 'live:hero.cta' && !c.passed));
  await writeFile(join(runDir, 'knobs.values.json'), '{}');
  await writeFile(app, wired);

  const after = await gradeRun(runDir, { record: false });
  assert.equal(after.passed, true, `Expected pass, failed checks: ${JSON.stringify(after.checks.filter(c => !c.passed), null, 2)}`);
  assert.ok(existsSync(join(runDir, '.eval', 'report.json')));
  assert.ok(existsSync(join(runDir, '.eval', 'report.md')));
  assert.ok(existsSync(join(runDir, '.eval', 'shot-1280.png')));
  assert.ok(existsSync(join(runDir, '.eval', 'shot-761.png')));

  // Verify a shared URL away from the sender's storage and before saving.
  const metaPath = join(runDir, '.eval', 'meta.json');
  const meta = JSON.parse(await readFile(metaPath, 'utf8'));
  await writeFile(metaPath, JSON.stringify({ ...meta, caseId: '4-landing-presets-tabs' }));
  await writeFile(join(runDir, 'knobs.values.json'), '{}');
  const panel = join(runDir, 'src', 'Knobs.tsx');
  const config = (await readFile(panel, 'utf8')).replace("name: 'signal'", `name: 'signal', theme: 'plank',
    tabs: { changes: true, presets: true, settings: true, notes: true }, urlSync: true,
    presets: { red: { values: { 'hero.accent': '#ff0011' } }, green: { values: { 'hero.accent': '#00ff11' } } }`);
  await writeFile(panel, config);
  const shared = await gradeRun(runDir, { record: false });
  assert.deepEqual(shared.checks.filter(c => !c.passed), []);
  assert.ok(shared.checks.some(c => c.name === 'url_sync' && c.passed));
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
  await writeFile(join(runDir, 'decisions.md'), `# Prototype Decisions
hero.variant centered
hero.accent #5eead4
hero.overlay 0.65
hero.headline Tune every detail before you ship
`);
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

test('eval harness checks motion timing, canvas changes, and a live curve preview', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'knobs-eval-motion-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  await prepareRun('3-motion-vanilla-picture', { dir, agent: 'selftest' });
  git(['checkout', '-b', 'proto-motion'], dir);
  await symlink(REPO_ROOT, join(dir, 'node_modules', 'knobs'), 'dir');
  await writeFile(join(dir, 'knobs.values.json'), '{}');
  await writeFile(join(dir, 'vite.config.js'), `import knobs from 'knobs/vite';
export default { plugins: [knobs({ controls: 'controls.js' })] };`);
  await writeFile(join(dir, 'controls.js'), `import { defineControls } from 'knobs';
import file from './knobs.values.json';
const number = (key, value, max, step) => ({ key, type: 'number', min: 0, value, max, step });
export const knobs = defineControls([
  { name: 'motion', controls: [number('duration', 420, 900, 10), number('overshoot', 1.12, 2, .01), number('delay', 60, 200, 5)] },
  { name: 'light', controls: [number('angle', 35, 360, 1), number('intensity', .72, 1, .01), { key: 'tint', type: 'color', value: '#66d9ef' }] },
], file);`);
  const app = join(dir, 'src', 'main.js');
  const wired = await readFile(app, 'utf8') + `
import { mountKnobs, curvePreview } from 'knobs';
import { knobs } from '../controls.js';
knobs.subscribe((value, path) => {
  state[path.split('.')[1]] = value;
  if (path.startsWith('motion.')) playEntrance();
  else drawLight();
});
mountKnobs(knobs, { name: 'study', previews: { motion: curvePreview({
  bezier: s => [.22, s.control('motion.overshoot'), .36, 1],
  duration: s => s.control('motion.duration'),
}) } });`;
  await writeFile(app, wired);
  const result = await gradeRun(dir, { record: false });
  assert.deepEqual(result.checks.filter(c => !c.passed), []);
  assert.ok(result.checks.some(c => c.name === 'preview:motion' && c.passed));
});
