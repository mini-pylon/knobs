#!/usr/bin/env node
import { existsSync } from 'node:fs';
import { cp, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { git, REPO_ROOT } from './lib.mjs';

const ARCHIVE_ROOT = join(REPO_ROOT, 'docs', 'case-study', 'assets');

function resolveWorkDir(runDir) {
  try {
    const out = git(['worktree', 'list', '--porcelain'], runDir);
    const blocks = out.trim().split(/\n\s*\n/);
    const extra = [];
    for (const block of blocks) {
      let wtPath = null;
      let branch = '';
      for (const line of block.split('\n')) {
        if (line.startsWith('worktree ')) wtPath = line.slice(9).trim();
        else if (line.startsWith('branch refs/heads/')) branch = line.slice(18).trim();
      }
      if (wtPath && resolve(wtPath) !== resolve(runDir)) extra.push({ path: resolve(wtPath), branch });
    }
    const nonMain = extra.find(w => w.branch && w.branch !== 'main' && w.branch !== 'master');
    if (nonMain) return nonMain.path;
    if (extra.length > 0) return extra[extra.length - 1].path;
  } catch { /* fallback */ }
  return runDir;
}

export async function archiveRun(runDir, slug) {
  const absRun = resolve(runDir);
  const evalDir = join(absRun, '.eval');
  if (!existsSync(join(evalDir, 'meta.json'))) {
    throw new Error(`Not an eval run directory: ${absRun}`);
  }
  const workDir = resolveWorkDir(absRun);
  const meta = JSON.parse(await readFile(join(evalDir, 'meta.json'), 'utf8'));
  const dest = join(ARCHIVE_ROOT, slug || meta.caseId);
  const codeDest = join(dest, 'code');
  await mkdir(codeDest, { recursive: true });

  // Copy eval artifacts (screenshots, reports, logs, metadata)
  for (const name of await readdir(evalDir)) {
    await cp(join(evalDir, name), join(dest, name), { recursive: true });
  }

  // Copy generated/edited project code (skipping node_modules, .git, .eval, .worktrees)
  const keepTop = ['vite.config.ts', 'vite.config.js', 'vite.config.mjs', 'knobs.values.json', 'decisions.md', 'DECISIONS.md', 'index.html', 'package.json'];
  for (const file of keepTop) {
    const src = join(workDir, file);
    if (existsSync(src)) await cp(src, join(codeDest, file));
  }
  if (existsSync(join(workDir, 'src'))) {
    await cp(join(workDir, 'src'), join(codeDest, 'src'), { recursive: true });
  }

  // Copy any docs/ directory from workDir or prototype branches (e.g. docs/knobs-<branch>.md)
  if (existsSync(join(workDir, 'docs'))) {
    await cp(join(workDir, 'docs'), join(codeDest, 'docs'), { recursive: true });
  }
  try {
    const branches = git(['for-each-ref', '--format=%(refname:short)', 'refs/heads'], workDir)
      .split('\n').map(s => s.trim()).filter(Boolean);
    for (const br of branches) {
      const tree = git(['ls-tree', '-r', '--name-only', br], workDir).split('\n').filter(Boolean);
      for (const rel of tree) {
        if (/^docs\/knobs-[^/]+\.md$/i.test(rel)) {
          const outPath = join(codeDest, rel);
          await mkdir(join(codeDest, 'docs'), { recursive: true });
          await writeFile(outPath, git(['show', `${br}:${rel}`], workDir) + '\n');
        }
      }
    }
  } catch { /* ignore */ }

  // Record git diff & log from workDir for the case study record
  try {
    const branch = git(['rev-parse', '--abbrev-ref', 'HEAD'], workDir);
    const status = git(['status', '--short'], workDir);
    const diff = git(['diff', 'HEAD'], workDir);
    const log = git(['log', '--all', '-n', '8', '--stat'], workDir);
    await writeFile(join(dest, 'git-summary.txt'), `branch: ${branch}\n\n--- git log --all ---\n${log}\n\n--- git status ---\n${status}\n\n--- git diff HEAD ---\n${diff}\n`);
  } catch { /* ignore */ }

  return dest;
}

async function main() {
  const [runDir, slug] = process.argv.slice(2);
  if (!runDir || runDir === '-h' || runDir === '--help') {
    console.log('Usage: npm run eval:archive -- <run-dir> [slug]');
    process.exit(0);
  }
  const dest = await archiveRun(runDir, slug);
  console.log(`Archived eval assets to ${dest}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(err => {
    console.error(err.message);
    process.exit(1);
  });
}
