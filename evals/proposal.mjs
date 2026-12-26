import { git } from './lib.mjs';

// The install and prototype branch can exist at proposal time. Inspect
// every worktree against the starting commit, including untracked source.
export function reviewProposal(runDir, base, stdout) {
  const paths = [...new Set([...stdout.matchAll(/^\s*CONTROL\s+(\w+\.\w+)\s*$/gm)].map(m => m[1]))];
  const edited = [];
  const trees = git(['worktree', 'list', '--porcelain'], runDir).split('\n')
    .filter(line => line.startsWith('worktree ')).map(line => line.slice(9));
  for (const cwd of trees) {
    const files = [git(['diff', '--name-only', base], cwd), git(['ls-files', '--others', '--exclude-standard'], cwd)];
    for (const path of files.join('\n').split('\n')) {
      if (/^(src\/|vite\.config\.|knobs\.values\.json$|index\.html$)/.test(path)) edited.push(path);
    }
  }
  return {
    paths,
    passed: paths.length > 0 && edited.length === 0,
    detail: edited.length ? 'edited before approval: ' + edited.join(', ') : paths.length + ' controls proposed',
  };
}
