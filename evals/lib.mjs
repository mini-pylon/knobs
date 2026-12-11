import { execFileSync } from 'node:child_process';
import { readdir, readFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const EVALS_DIR = dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = resolve(EVALS_DIR, '..');
export const CASES_DIR = join(EVALS_DIR, 'cases');
export const FIXTURES_DIR = join(EVALS_DIR, 'fixtures');
export const RUNS_DIR = join(EVALS_DIR, '.runs');
export const RESULTS_DIR = join(EVALS_DIR, 'results');
export const SKILL_PATH = join(REPO_ROOT, 'skills', 'knobs', 'SKILL.md');

export async function listCases() {
  const entries = (await readdir(CASES_DIR)).filter(f => f.endsWith('.json')).sort();
  const cases = [];
  for (const file of entries) {
    cases.push(JSON.parse(await readFile(join(CASES_DIR, file), 'utf8')));
  }
  return cases;
}

export async function loadCase(id) {
  const cases = await listCases();
  const found = cases.find(c => c.id === id);
  if (!found) {
    const names = cases.map(c => c.id).join(', ');
    throw new Error(`Unknown eval case "${id}". Available cases: ${names}`);
  }
  return found;
}

export function git(args, cwd) {
  return execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    env: {
      ...process.env,
      GIT_CONFIG_GLOBAL: '/dev/null',
      GIT_AUTHOR_NAME: 'knobs-eval',
      GIT_AUTHOR_EMAIL: 'eval@knobs.local',
      GIT_COMMITTER_NAME: 'knobs-eval',
      GIT_COMMITTER_EMAIL: 'eval@knobs.local',
    },
  }).trim();
}

export function repoCommit() {
  try {
    return git(['rev-parse', '--short', 'HEAD'], REPO_ROOT);
  } catch {
    return 'nogit';
  }
}

export function stamp() {
  return new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
}
