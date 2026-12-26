import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const dir = mkdtempSync(join(tmpdir(), 'knobs-consumer-'));
const env = { ...process.env, npm_config_cache: join(dir, 'cache') };
delete env.KNOBS_DIR;
const github = process.argv.includes('--github');
try {
  writeFileSync(join(dir, 'package.json'), '{"private":true,"type":"module"}');
  const source = github ? 'github:mini-pylon/knobs#semver:^' + pkg.version :
    join(dir, execFileSync('npm', ['pack', '--silent', '--pack-destination', dir], { env, encoding: 'utf8' }).trim());
  execFileSync('npm', ['install', '--save-dev', source, '--ignore-scripts', '--no-audit', '--no-fund',
    ...github ? [] : ['--offline']], { cwd: dir, env, stdio: 'inherit' });
  const installed = JSON.parse(readFileSync(join(dir, 'node_modules/knobs/package.json'), 'utf8'));
  assert.equal(installed.version, pkg.version);
  copyFileSync('skills/knobs/recipes.js', join(dir, 'recipes.js'));
  execFileSync(process.execPath, ['--input-type=module', '-e', `
    import assert from 'node:assert/strict';
    import { defineControls, mountKnobs } from 'knobs';
    import plugin from 'knobs/vite';
    import { groups, previews } from './recipes.js';
    const store = defineControls(groups);
    assert.equal(typeof mountKnobs, 'function');
    assert.equal(typeof store.batch, 'function');
    assert.equal(plugin({ controls: 'controls.js' }).name, 'knobs');
    for (const group of groups) assert.ok(previews[group.name].render(store, { zoom: 0, backdrop: 'dark' }));
  `], { cwd: dir, env, stdio: 'inherit' });
  console.log('Verified installed knobs', installed.version);
} finally {
  rmSync(dir, { recursive: true, force: true });
}
