// The agent skill shipped in skills/knobs: installable by `npx skills add`,
// and free of anything that only works on one machine.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const dir = join(root, 'skills', 'knobs');
const skillPath = join(dir, 'SKILL.md');
const exemplarsDir = join(dir, 'exemplars');

const words = text => text.split(/\s+/).filter(Boolean).length;

function exemplarFolders() {
  if (!existsSync(exemplarsDir)) return [];
  return readdirSync(exemplarsDir, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
}

// Every text file the skill ships: SKILL.md, the templates, the step files
// and the exemplars. Screenshots are left out.
function skillFiles() {
  return readdirSync(dir, { recursive: true })
    .map((f) => join(dir, f))
    .filter((f) => statSync(f).isFile() && !f.endsWith('.png'));
}

function frontmatter(text) {
  const m = text.match(/^---\n([\s\S]*?)\n---\n/);
  assert.ok(m, 'SKILL.md starts with a --- frontmatter block');
  return Object.fromEntries(
    m[1].split('\n').map((line) => {
      const i = line.indexOf(':');
      return [line.slice(0, i).trim(), line.slice(i + 1).trim()];
    }),
  );
}

test('the skill has a name matching its folder and a trigger description', () => {
  const fm = frontmatter(readFileSync(skillPath, 'utf8'));
  assert.equal(fm.name, 'knobs');
  assert.match(fm.description, /^Use when /);
  assert.ok(fm.description.length <= 1024, 'description fits the spec limit');
});

test('every template the skill names exists, and every template is named', () => {
  const text = readFileSync(skillPath, 'utf8');
  const named = [...text.matchAll(/templates\/([\w.-]+)/g)].map((m) => m[1]);
  assert.ok(named.length > 0, 'the skill names its templates');
  for (const f of named) assert.ok(existsSync(join(dir, 'templates', f)), `templates/${f} exists`);
  for (const f of readdirSync(join(dir, 'templates'))) assert.ok(named.includes(f), `templates/${f} is named in SKILL.md`);
});

test('nothing in the skill depends on one machine or one person', () => {
  const files = skillFiles();
  assert.ok(files.includes(skillPath), 'the scan reads SKILL.md');
  for (const f of files) {
    const text = readFileSync(f, 'utf8');
    assert.doesNotMatch(text, /\/home\/|~\/linda|\bJosh\b|wings-home|git-branch|git-commit|file-issue|sharing-dev-servers/, f);
    assert.doesNotMatch(text, /wings-vdb|mini-pylon\/tools|cloud|bird/i, f);
  }
});

test('the skill installs the package from $KNOBS_DIR or a tagged GitHub release', () => {
  const text = readFileSync(skillPath, 'utf8');
  assert.match(text, /file:\$KNOBS_DIR/);
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  const install = 'github:mini-pylon/knobs#semver:^' + pkg.version;
  assert.ok(text.includes(install));
  assert.ok(readFileSync(join(root, 'README.md'), 'utf8').includes(install));
});

test('each exemplar README is at most 250 words', () => {
  for (const name of exemplarFolders()) {
    const text = readFileSync(join(exemplarsDir, name, 'README.md'), 'utf8');
    assert.ok(words(text) <= 250, `${name}/README.md has ${words(text)} words`);
  }
});

// A `## ` section of a markdown file, as its lines, or null.
function section(text, heading) {
  const lines = text.split('\n');
  const start = lines.indexOf(`## ${heading}`);
  if (start < 0) return null;
  const end = lines.findIndex((line, i) => i > start && line.startsWith('## '));
  return lines.slice(start + 1, end < 0 ? undefined : end);
}

// The text of numbered step n of SKILL.md, up to the next step or section.
function step(text, n) {
  const m = text.match(new RegExp(`^${n}\\. ([\\s\\S]*?)(?=^\\d+\\. |^## )`, 'm'));
  return m ? m[1].replace(/\s+/g, ' ').trim() : null;
}

test('SKILL.md is at most 1,000 words and names options.md, pictures.md and share.md, which exist', () => {
  const text = readFileSync(skillPath, 'utf8');
  assert.ok(words(text) <= 1000, `SKILL.md has ${words(text)} words`);
  for (const f of ['options.md', 'pictures.md', 'share.md']) {
    assert.ok(text.includes(f), `SKILL.md names ${f}`);
    assert.ok(existsSync(join(dir, f)), `${f} exists`);
  }
});

test('options.md documents every layout, theme, built-in tab and setup option', () => {
  const options = readFileSync(join(dir, 'options.md'), 'utf8');
  for (const token of [
    'drawer-top', 'drawer-left', 'drawer-right', 'hud', 'anchor',
    'terminal', 'plank', 'plank-light', 'auto', 'dial', 'dial-light', 'dial-auto',
    'defaultOpen', 'trigger', 'shortcut', 'persist', 'urlSync', 'initialTab', 'presets', 'valuesFile',
    'changes', 'settings', 'notes', 'debug',
  ]) {
    assert.ok(options.includes(token), `options.md documents ${token}`);
  }
});

test('the description fires on pictures and drawer commands', () => {
  const fm = frontmatter(readFileSync(skillPath, 'utf8'));
  assert.match(fm.description, /or when a control group needs a picture or a drawer command/);
});

test('the exemplar index ends SKILL.md and names every exemplar folder and nothing else', () => {
  const text = readFileSync(skillPath, 'utf8');
  const lines = section(text, 'Exemplars');
  assert.ok(lines, 'SKILL.md has an ## Exemplars section');
  assert.equal([...text.matchAll(/^## (.+)$/gm)].pop()[1], 'Exemplars', 'the index is the last section');
  const entries = lines.filter((line) => line.startsWith('- ')).map((line) => {
    const m = line.match(/^- `([\w-]+)` \((picture|extension)\): (.+)$/);
    assert.ok(m, `an index line is "- \`name\` (kind): When sentence", not: ${line}`);
    return { name: m[1], kind: m[2], when: m[3] };
  });
  assert.deepEqual(entries.map((entry) => entry.name).sort(), exemplarFolders());
  for (const entry of entries) {
    const folder = join(exemplarsDir, entry.name);
    assert.equal(entry.kind, existsSync(join(folder, 'visual.js')) ? 'picture' : 'extension', `${entry.name} is listed as its kind`);
    const when = section(readFileSync(join(folder, 'README.md'), 'utf8'), 'When').join(' ').replace(/\s+/g, ' ').trim();
    assert.equal(entry.when, when, `${entry.name}: the index line is its README's When sentence`);
  }
});

test('the skill has the Pictures and Share steps and the two new Never lines', () => {
  const text = readFileSync(skillPath, 'utf8');
  assert.match(step(text, 8) ?? '', /^\*\*Pictures\.\*\* .*pictures\.md/);
  assert.match(step(text, 9) ?? '', /^\*\*Hand over\.\*\*/);
  assert.match(step(text, 12) ?? '', /^\*\*Decisions note\.\*\*/);
  assert.match(step(text, 13) ?? '', /^\*\*Share\.\*\* .*share\.md/);
  const never = (section(text, 'Never') ?? []).join(' ').replace(/\s+/g, ' ');
  assert.ok(never.includes('- Hand over a picture that has not been checked against its exemplar.'), 'Never: an unchecked picture');
  assert.ok(never.includes("- Send anything about the user's project anywhere without their yes."), 'Never: sending without a yes');
});

test('pictures.md and share.md carry the facts their steps rely on', () => {
  const pictures = readFileSync(join(dir, 'pictures.md'), 'utf8');
  assert.match(pictures, /761/, 'pictures.md names the narrowest width that shows pictures');
  assert.match(pictures, /\.agents\/skills\/knobs/, 'pictures.md warns about the installed copy');
  const share = readFileSync(join(dir, 'share.md'), 'utf8');
  assert.match(share, /https:\/\/github\.com\/mini-pylon\/knobs\/issues\/new\?template=exemplar\.yml/);
  assert.match(share, /6,000/, 'share.md caps the link length');
});

test('pictures.md step 4 merges an extension, with an example and the clash rule', () => {
  const pictures = readFileSync(join(dir, 'pictures.md'), 'utf8');
  const four = pictures.match(/^4\. [\s\S]*?(?=^5\. )/m)?.[0] ?? '';
  assert.ok(four, 'pictures.md has a step 4 followed by a step 5');
  assert.doesNotMatch(pictures, /spread the extension/i, 'pictures.md no longer says to spread an extension');
  assert.match(four, /merge/i, 'step 4 says to merge');
  for (const word of ['`commands`', '`pages`', '`status`']) assert.ok(four.includes(word), `step 4 names ${word}`);
  assert.match(four, /commands: /, 'the example merges commands');
  assert.match(four, /pages: \[/, 'the example joins pages');
  assert.match(four, /\.filter\(Boolean\)/, 'the example drops empty statuses');
  for (const name of ['help', 'reset', 'console', 'params', 'performance']) assert.ok(four.includes(`\`${name}\``), `step 4 names the built-in ${name}`);
});

test('each extension README says to merge commands, pages and status', () => {
  const kinds = JSON.parse(readFileSync(join(root, 'tests', 'browser', 'exemplars.json'), 'utf8'));
  const extensions = Object.keys(kinds).filter((name) => kinds[name] === 'extension');
  assert.ok(extensions.length >= 2, 'at least two extensions');
  for (const name of extensions) {
    const adapting = readFileSync(join(exemplarsDir, name, 'README.md'), 'utf8').split(/^## Adapting$/m)[1] ?? '';
    for (const word of ['`commands`', '`pages`', '`status`']) assert.ok(adapting.includes(word), `${name}: Adapting names ${word}`);
  }
});

// Numbered top-level list items (`<n>. ` at the start of a line), in order.
const numbers = text => [...text.matchAll(/^(\d+)\. /gm)].map((m) => Number(m[1]));
const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

test('SKILL.md has each section once, in order, and steps 1 to 14 once each', () => {
  const text = readFileSync(skillPath, 'utf8');
  assert.deepEqual([...text.matchAll(/^## (.+)$/gm)].map((m) => m[1]), ['Overview', 'Start', 'Wire', 'Wrap up', 'Never', 'Exemplars']);
  assert.deepEqual(numbers(text), range(1, 14));
});

test('the exemplar index holds one lead-in line and then only index lines', () => {
  const lines = section(readFileSync(skillPath, 'utf8'), 'Exemplars').filter((line) => line.trim());
  assert.ok(!lines[0].startsWith('- '), 'the index starts with a lead-in line');
  for (const line of lines.slice(1)) assert.match(line, /^- `[\w-]+` \((picture|extension)\): /);
  assert.equal(lines.length - 1, exemplarFolders().length, 'one index line per exemplar folder');
});

test('pictures.md numbers steps 1 to 6 and share.md steps 1 to 5, each once', () => {
  assert.deepEqual(numbers(readFileSync(join(dir, 'pictures.md'), 'utf8')), range(1, 6));
  const share = readFileSync(join(dir, 'share.md'), 'utf8');
  assert.deepEqual(numbers(share), range(1, 5));
  assert.match(share, /never files the issue/, 'share.md says the agent never files the issue');
});

test('pictures.md step 4 holds the merge example exactly and every built-in name, and each extension README says to merge', () => {
  const four = readFileSync(join(dir, 'pictures.md'), 'utf8').match(/^4\. [\s\S]*?(?=^5\. )/m)?.[0] ?? '';
  const block = four.match(/^ *```js\n([\s\S]*?)\n *```$/m)?.[1].split('\n').map((line) => line.replace(/^ {3}/, ''));
  assert.deepEqual(block, [
    'const looks = presets(store);',
    'const renders = rendersTab(store);',
    'mountKnobs(store, {',
    '  name,',
    '  commands: { ...ownCommands, ...looks.commands, ...renders.commands },',
    '  pages: [...ownPages, ...renders.pages],',
    "  status: () => [ownStatus(), renders.status()].filter(Boolean).join('  '),",
    '});',
  ], 'step 4 holds the merge example word for word');
  const builtins = ['help', 'ls', 'get', 'set', 'reset', 'save', 'download', 'load', 'export', 'import', 'on', 'clear', 'close', 'console', 'params', 'performance'];
  for (const name of builtins) assert.ok(four.includes(`\`${name}\``), `step 4 names the built-in ${name}`);
  const kinds = JSON.parse(readFileSync(join(root, 'tests', 'browser', 'exemplars.json'), 'utf8'));
  for (const name of Object.keys(kinds).filter((item) => kinds[item] === 'extension')) {
    const adapting = (readFileSync(join(exemplarsDir, name, 'README.md'), 'utf8').split(/^## Adapting$/m)[1] ?? '').replace(/\s+/g, ' ');
    assert.ok(adapting.includes("so merge this extension's into the project's: one command map, one page list, one status function"), `${name}: Adapting says to merge all three`);
  }
});
