#!/usr/bin/env node
import { cp, mkdir, readdir, symlink, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { FIXTURES_DIR, git, listCases, loadCase, REPO_ROOT, RUNS_DIR, SKILL_PATH, stamp } from './lib.mjs';

const SHARED_PACKAGES = ['vite', 'react', 'react-dom', 'typescript', '.bin'];

export async function prepareRun(caseId, { dir, agent = 'manual' } = {}) {
  const spec = await loadCase(caseId);
  const fixtureDir = join(FIXTURES_DIR, spec.fixture);
  if (!existsSync(fixtureDir)) {
    throw new Error(`Fixture "${spec.fixture}" not found at ${fixtureDir}`);
  }

  const runDir = dir ? resolve(dir) : join(RUNS_DIR, `${spec.id}-${stamp()}`);
  await mkdir(runDir, { recursive: true });
  await cp(fixtureDir, runDir, { recursive: true, filter: path => basename(path) !== 'node_modules' });

  // Local .gitignore inside the eval workspace so node_modules and .eval metadata stay untracked.
  await writeFile(join(runDir, '.gitignore'), 'node_modules/\n.eval/\ndist/\n');

  // Link dev packages from the knobs repo so the eval workspace runs 100% offline
  // without mutating the parent repo's node_modules.
  const localNm = join(runDir, 'node_modules');
  await mkdir(localNm, { recursive: true });
  const parentNm = join(REPO_ROOT, 'node_modules');
  for (const pkg of SHARED_PACKAGES) {
    const src = join(parentNm, pkg);
    const dst = join(localNm, pkg);
    if (existsSync(src) && !existsSync(dst)) {
      await symlink(src, dst, 'dir');
    }
  }

  // Wrap-up fixtures already start with knobs wired on a prototype branch.
  if (spec.mode === 'wrapup') {
    const knobsLink = join(localNm, 'knobs');
    if (!existsSync(knobsLink)) await symlink(REPO_ROOT, knobsLink, 'dir');
  }

  // Initialize a fresh git repository in the workspace.
  git(['init', '-b', 'main'], runDir);
  git(['add', '.'], runDir);
  git(['commit', '-m', `Initial fixture: ${spec.fixture}`], runDir);

  if (spec.initialBranch && spec.initialBranch !== 'main') {
    git(['checkout', '-b', spec.initialBranch], runDir);
  }

  const evalDir = join(runDir, '.eval');
  await mkdir(evalDir, { recursive: true });
  const meta = {
    caseId: spec.id,
    tier: spec.tier,
    mode: spec.mode,
    fixture: spec.fixture,
    knobsDir: REPO_ROOT,
    skillPath: SKILL_PATH,
    agent,
    createdAt: new Date().toISOString(),
    prompt: spec.prompt,
  };
  await writeFile(join(evalDir, 'meta.json'), `${JSON.stringify(meta, null, 2)}\n`);

  return { runDir, meta, spec };
}

async function main() {
  const args = process.argv.slice(2);
  if (args.length === 0 || args.includes('--list') || args.includes('-h') || args.includes('--help')) {
    const cases = await listCases();
    console.log('Usage: npm run eval:prepare -- <case-id> [--dir <path>] [--agent <name>]\n');
    console.log('Available cases:');
    for (const c of cases) {
      console.log(`  [T${c.tier}] ${c.id.padEnd(28)} ${c.title}`);
    }
    process.exit(0);
  }

  const caseId = args[0];
  const dirIdx = args.indexOf('--dir');
  const agentIdx = args.indexOf('--agent');
  const dir = dirIdx !== -1 ? args[dirIdx + 1] : undefined;
  const agent = agentIdx !== -1 ? args[agentIdx + 1] : 'manual';

  const { runDir, meta } = await prepareRun(caseId, { dir, agent });
  console.log(`Prepared eval workspace: ${runDir}`);
  console.log(`Case:      ${meta.caseId} (tier ${meta.tier}, ${meta.mode})`);
  console.log(`KNOBS_DIR: ${meta.knobsDir}`);
  console.log(`Skill:     ${meta.skillPath}`);
  console.log(`\nPrompt:\n  ${meta.prompt}\n`);
  console.log(`Grade after agent finishes:\n  npm run eval:grade -- ${runDir}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(err => {
    console.error(err.message);
    process.exit(1);
  });
}
