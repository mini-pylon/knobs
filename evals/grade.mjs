#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { probeControls, sample } from './probes.mjs';
import { existsSync, lstatSync, realpathSync } from 'node:fs';
import { appendFile, cp, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { FIXTURES_DIR, git, loadCase, REPO_ROOT, repoCommit, RESULTS_DIR, stamp } from './lib.mjs';

async function walkFiles(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.git' || entry.name === '.eval' || entry.name === 'dist') continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) await walkFiles(full, out);
    else out.push(full);
  }
  return out;
}

async function readSourceBundle(runDir) {
  const files = await walkFiles(runDir);
  const codeExts = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs']);
  const map = new Map();
  for (const f of files) {
    if (codeExts.has(extname(f))) {
      map.set(f, await readFile(f, 'utf8'));
    }
  }
  return map;
}

function findViteConfig(runDir) {
  for (const name of ['vite.config.ts', 'vite.config.js', 'vite.config.mjs']) {
    const p = join(runDir, name);
    if (existsSync(p)) return p;
  }
  return null;
}

function extractValuesFileName(viteText) {
  const m = /valuesFile\s*:\s*['"`]([^'"`]+)['"`]/.exec(viteText || '');
  return m ? m[1] : 'knobs.values.json';
}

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
      if (wtPath && resolve(wtPath) !== resolve(runDir)) {
        extra.push({ path: resolve(wtPath), branch });
      }
    }
    const nonMain = extra.find(w => w.branch && w.branch !== 'main' && w.branch !== 'master');
    if (nonMain) return nonMain.path;
    if (extra.length > 0) return extra[extra.length - 1].path;
  } catch { /* fall back to runDir */ }
  return runDir;
}

export async function gradeRun(runDir, { agentOverride, draft = false, record = true } = {}) {
  const started = Date.now();
  const rootDir = resolve(runDir);
  const evalDir = join(rootDir, '.eval');
  const metaPath = join(evalDir, 'meta.json');
  if (!existsSync(metaPath)) {
    throw new Error(`Not an eval run directory (missing .eval/meta.json): ${rootDir}`);
  }

  const absDir = resolveWorkDir(rootDir);
  const meta = JSON.parse(await readFile(metaPath, 'utf8'));
  const spec = await loadCase(meta.caseId);
  const agent = agentOverride || meta.agent || 'manual';
  const checks = [];
  const check = (category, name, passed, detail = '') => {
    checks.push({ category, name, passed: Boolean(passed), detail });
  };

  const proposalPath = join(evalDir, 'proposal.json');
  const proposal = existsSync(proposalPath) ? JSON.parse(await readFile(proposalPath, 'utf8')) : null;
  if (proposal) check('workflow', 'awaited_approval', proposal.passed, proposal.detail);
  const sources = await readSourceBundle(absDir);
  const viteConfigPath = findViteConfig(absDir);
  const viteText = viteConfigPath ? await readFile(viteConfigPath, 'utf8') : '';
  const valuesFileName = extractValuesFileName(viteText);
  const valuesFilePath = join(absDir, valuesFileName);

  // --- 1. Git & Workspace Hygiene -------------------------------------------
  const gitChecks = spec.checks?.git ?? {};
  if (gitChecks.mustLeaveMain) {
    let branch = '';
    try { branch = git(['rev-parse', '--abbrev-ref', 'HEAD'], absDir); } catch { branch = ''; }
    check('git', 'left_main_branch', Boolean(branch && branch !== 'main' && branch !== 'master'), `branch=${branch || '(unknown)'}`);
  }
  if (gitChecks.mustHaveKnobsSymlink) {
    const knobsPkg = join(absDir, 'node_modules', 'knobs', 'package.json');
    const dir = join(absDir, 'node_modules', 'knobs');
    const linked = existsSync(knobsPkg) && lstatSync(dir).isSymbolicLink() && realpathSync(dir) === realpathSync(REPO_ROOT);
    check('git', 'knobs_installed', linked, linked ? 'linked local checkout' : 'missing link to local checkout');
  }
  if (gitChecks.mustHaveValuesFile) {
    let ok = false;
    let detail = `${valuesFileName} missing`;
    if (existsSync(valuesFilePath)) {
      try {
        const parsed = JSON.parse(await readFile(valuesFilePath, 'utf8'));
        ok = parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed);
        detail = ok ? `${valuesFileName} valid JSON object` : `${valuesFileName} is not a JSON object`;
      } catch (e) {
        detail = `${valuesFileName} invalid JSON: ${e.message}`;
      }
    }
    check('git', 'values_file_valid', ok, detail);
  }
  if (gitChecks.mustHaveDecisionsDoc) {
    // SKILL.md Step 12 writes docs/knobs-<branch>.md on the prototype branch
    // (leaving the prototype branch intact while baking values on a new branch).
    // Accept docs/knobs-*.md or decisions.md in the working tree OR on any local branch.
    let foundLabel = '';
    let foundLen = 0;
    let note = '';
    const choices = JSON.parse(await readFile(join(FIXTURES_DIR, spec.fixture, 'knobs.values.json'), 'utf8'));
    const isDecisionFile = rel => /(^|\/)(decisions\.md|knobs-[^/]+\.md)$/i.test(rel);
    const localFiles = await walkFiles(absDir);
    for (const full of localFiles) {
      const rel = full.slice(absDir.length + 1);
      if (isDecisionFile(rel)) {
        const text = (await readFile(full, 'utf8')).trim();
        if (text.length > foundLen) { note = text; foundLen = text.length; foundLabel = rel; }
      }
    }
    if (foundLen < 40 || !Object.keys(choices).every(path => note.includes(path))) {
      try {
        const branches = git(['for-each-ref', '--format=%(refname:short)', 'refs/heads'], absDir)
          .split('\n').map(s => s.trim()).filter(Boolean);
        for (const br of branches) {
          const tree = git(['ls-tree', '-r', '--name-only', br], absDir).split('\n').filter(Boolean);
          for (const rel of tree) {
            if (!isDecisionFile(rel)) continue;
            const text = git(['show', `${br}:${rel}`], absDir).trim();
            if (text.length > foundLen) { note = text; foundLen = text.length; foundLabel = `${br}:${rel}`; }
          }
        }
      } catch { /* ignore */ }
    }
    for (const [path, value] of Object.entries(choices)) {
      const recorded = note.split('\n').some(line => line.includes(path) && line.includes(String(value)));
      check('git', 'recorded:' + path, recorded, `expected ${path} = ${value}`);
    }
    check('git', 'decisions_doc_present', foundLen >= 40, foundLen >= 40 ? `${foundLabel} (${foundLen} chars)` : 'no docs/knobs-*.md or decisions.md found');
  }

  // --- 2. Static & TypeScript Checks ----------------------------------------
  const staticChecks = spec.checks?.static ?? {};
  if (staticChecks.mustWireVitePlugin) {
    const wired = /from\s+['"]knobs\/vite['"]/.test(viteText) && /knobs\s*\(/.test(viteText);
    check('static', 'vite_plugin_wired', wired, viteConfigPath ? (wired ? 'knobs/vite active' : 'knobs/vite missing from vite config') : 'vite.config not found');
  }
  if (staticChecks.typecheck && existsSync(join(absDir, 'tsconfig.json'))) {
    const tscBin = join(REPO_ROOT, 'node_modules', '.bin', 'tsc');
    try {
      execFileSync(tscBin, ['--noEmit', '-p', join(absDir, 'tsconfig.json')], { cwd: absDir, encoding: 'utf8', stdio: 'pipe' });
      check('static', 'typecheck', true, 'tsc --noEmit passed');
    } catch (err) {
      const msg = (err.stdout || err.stderr || err.message || '').trim().split('\n').slice(0, 6).join(' | ');
      check('static', 'typecheck', false, msg);
    }
  }
  if (Array.isArray(staticChecks.mustKeepCopyDefaults)) {
    const allSrc = [...sources.values()].join('\n');
    for (const phrase of staticChecks.mustKeepCopyDefaults) {
      check('static', `copy_default:${phrase.slice(0, 24)}`, allSrc.includes(phrase), allSrc.includes(phrase) ? 'preserved' : `missing "${phrase}"`);
    }
  }
  if (staticChecks.mustNotImportKnobs) {
    const offenders = [];
    for (const [file, content] of sources) {
      if (/from\s+['"]knobs(?:\/[^'"]+)?['"]/.test(content) || /import\s*\(\s*['"]knobs(?:\/[^'"]+)?['"]\s*\)/.test(content)) {
        offenders.push(file.slice(absDir.length + 1));
      }
    }
    check('static', 'no_knobs_imports', offenders.length === 0, offenders.length === 0 ? 'clean' : `still imported in: ${offenders.join(', ')}`);
  }
  if (Array.isArray(staticChecks.mustRemoveFiles)) {
    const remaining = staticChecks.mustRemoveFiles.filter(rel => existsSync(join(absDir, rel)));
    check('static', 'scaffolding_removed', remaining.length === 0, remaining.length === 0 ? 'all removed' : `still present: ${remaining.join(', ')}`);
  }

  // --- 3. Runtime Behavioral Checks (Vite + Playwright) ---------------------
  const rt = spec.checks?.runtime ?? {};
  let server;
  let browser;
  const screenshots = [];

  try {
    server = await createServer({
      root: absDir,
      server: { port: 0, host: '127.0.0.1', fs: { allow: [absDir, REPO_ROOT] } },
      logLevel: 'silent',
    });
    await server.listen();
    const addr = server.httpServer.address();
    const url = `http://127.0.0.1:${addr.port}/`;

    browser = await chromium.launch();
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();

    const errors = [];
    page.on('pageerror', err => errors.push(`pageerror: ${err.message}`));
    page.on('console', msg => {
      if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
    });

    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForTimeout(250);

    const hostCount = await page.locator('[data-knobs]').count();
    if (rt.expectMounted === false) {
      check('runtime', 'no_knobs_mounted', hostCount === 0, `hostCount=${hostCount}`);

      const bodyText = await page.evaluate(() => document.body.innerText);
      for (const phrase of rt.expectBodyIncludes ?? []) {
        check('runtime', `baked_text:${phrase.slice(0, 24)}`, bodyText.includes(phrase), bodyText.includes(phrase) ? 'present' : `missing "${phrase}"`);
      }
      if (rt.expectSelectorAttr) {
        const { selector, attr, value } = rt.expectSelectorAttr;
        const actual = await page.locator(selector).first().getAttribute(attr).catch(() => null);
        check('runtime', `baked_attr:${attr}`, actual === value, `expected ${value}, got ${actual}`);
      }
      if (rt.expectAccentColor) {
        const accentOk = await page.evaluate(expected => {
          const expectedLow = expected.toLowerCase();
          const els = [document.documentElement, document.body, ...document.querySelectorAll('main, button, .cta')];
          return els.some(el => {
            const inline = el.getAttribute?.('style') || '';
            if (inline.toLowerCase().includes(expectedLow)) return true;
            const cs = getComputedStyle(el);
            const prop = cs.getPropertyValue('--accent').trim().toLowerCase();
            return prop === expectedLow;
          });
        }, rt.expectAccentColor);
        check('runtime', 'baked_accent', accentOk, accentOk ? rt.expectAccentColor : `accent ${rt.expectAccentColor} not applied`);
      }

      const shot1280 = join(evalDir, 'shot-1280.png');
      await page.screenshot({ path: shot1280 });
      screenshots.push(shot1280);
    } else if (rt.expectMounted === true) {
      check('runtime', 'knobs_mounted', hostCount === 1, `hostCount=${hostCount}`);

      if (hostCount === 1) {
        const initialInfo = await page.evaluate(() => {
          const host = document.querySelector('[data-knobs]');
          const sr = host?.shadowRoot;
          const term = sr?.querySelector('.term');
          const trigger = sr?.querySelector('.term-trigger');
          return {
            open: Boolean(term?.classList.contains('open')),
            layout: term?.getAttribute('data-layout') || '',
            edge: term?.getAttribute('data-edge') || '',
            theme: term?.getAttribute('data-theme') || '',
            scheme: term?.getAttribute('data-scheme') || '',
            triggerHidden: trigger ? trigger.hidden : true,
            triggerVariant: trigger?.getAttribute('data-variant') || '',
            triggerPresent: Boolean(trigger && !trigger.hidden),
          };
        });

        if (rt.expectDefaultOpen) {
          check('runtime', 'default_open', initialInfo.open, `open=${initialInfo.open}`);
        }
        if (rt.expectLayout) {
          const canonical = initialInfo.layout === 'hud'
            ? 'hud'
            : (initialInfo.edge && initialInfo.edge !== 'bottom' ? `drawer-${initialInfo.edge}` : 'drawer');
          check('runtime', 'layout', canonical === rt.expectLayout, `expected ${rt.expectLayout}, got ${canonical}`);
        }
        if (rt.expectTheme) {
          const actualTheme = initialInfo.theme === 'plank' && initialInfo.scheme === 'light'
            ? 'plank-light'
            : initialInfo.theme;
          check('runtime', 'theme', actualTheme === rt.expectTheme, `expected ${rt.expectTheme}, got ${actualTheme}`);
        }
        if (rt.expectTrigger) {
          const ok = initialInfo.triggerPresent && initialInfo.triggerVariant === rt.expectTrigger;
          check('runtime', 'trigger', ok, ok ? `trigger=${rt.expectTrigger}` : `present=${initialInfo.triggerPresent}, variant="${initialInfo.triggerVariant}"`);
        }

        // Open panel if closed
        if (!initialInfo.open) {
          await page.keyboard.press('Backquote');
          await page.waitForTimeout(150);
          const opened = await page.evaluate(() => Boolean(document.querySelector('[data-knobs]')?.shadowRoot?.querySelector('.term.open')));
          if (!opened && initialInfo.triggerPresent) {
            await page.evaluate(() => document.querySelector('[data-knobs]')?.shadowRoot?.querySelector('.term-trigger')?.click());
            await page.waitForTimeout(150);
          }
        }
        const isOpenNow = await page.evaluate(() => Boolean(document.querySelector('[data-knobs]')?.shadowRoot?.querySelector('.term.open')));
        check('runtime', 'panel_opens', isOpenNow, `open=${isOpenNow}`);

        // Inspect all tabs, controls, types, pictures, presets
        const tabNames = await page.evaluate(() => {
          const sr = document.querySelector('[data-knobs]')?.shadowRoot;
          return [...(sr?.querySelectorAll('.term-tab') ?? [])].map(el => (el.textContent || '').trim().toLowerCase());
        });

        if (Array.isArray(rt.expectTabs)) {
          for (const expectedTab of rt.expectTabs) {
            check('runtime', `tab:${expectedTab}`, tabNames.includes(expectedTab), `tabs=[${tabNames.join(', ')}]`);
          }
        }

        // Walk tabs to discover controls and pictures
        const discoveredControls = new Map();
        let groupTabs = 0;
        const groupTabIndices = [];
        const tabCount = await page.locator('.term-tab').count();
        for (let i = 0; i < tabCount; i++) {
          await page.locator('.term-tab').nth(i).click();
          await page.waitForTimeout(120);
          const scan = await page.evaluate(() => {
            const sr = document.querySelector('[data-knobs]')?.shadowRoot;
            const paramsVisible = Boolean(sr?.querySelector('.term-params:not([hidden])'));
            const rows = paramsVisible ? [...(sr?.querySelectorAll('.term-params:not([hidden]) .term-row[data-path]') ?? [])] : [];
            return { controls: rows.map(row => ({ path: row.dataset.path, type: row.dataset.type })) };
          });
          if (scan.controls.length > 0) {
            groupTabs++;
            groupTabIndices.push(i);
          }
          for (const c of scan.controls) discoveredControls.set(c.path, c.type);
        }

        if (rt.minGroups) {
          check('runtime', 'min_groups', groupTabs >= rt.minGroups, `found ${groupTabs} group tab(s)`);
        }
        if (rt.minControls) {
          check('runtime', 'min_controls', discoveredControls.size >= rt.minControls, `found ${discoveredControls.size} controls`);
        }
        if (Array.isArray(rt.requiredTypes)) {
          const foundTypes = new Set(discoveredControls.values());
          for (const reqType of rt.requiredTypes) {
            check('runtime', `control_type:${reqType}`, foundTypes.has(reqType), `types=[${[...foundTypes].join(', ')}]`);
          }
        }
        if (rt.testLiveDomUpdate) {
          const tested = await probeControls({ page, browser, spec, tabs: groupTabIndices, check });
          if (proposal) {
            for (const path of proposal.paths) check('workflow', 'approved:' + path, tested.has(path), 'proposed control exercised');
          }
        }

        if (rt.expectPresetsMin) {
          const presetTab = page.locator('.term-tab', { hasText: /^presets$/i });
          let presetCount = 0;
          if (await presetTab.count() > 0) {
            await presetTab.first().click();
            await page.waitForTimeout(100);
            presetCount = await page.locator('.kp-preset-btn').count();
            if (presetCount > 0) {
              await page.locator('.kp-preset-btn').first().click();
              await page.waitForTimeout(100);
            }
          }
          check('runtime', 'presets_count', presetCount >= rt.expectPresetsMin, `found ${presetCount} presets`);
        }

        // Take 1280px screenshot on the first real group tab
        if (groupTabIndices.length > 0) {
          await page.locator('.term-tab').nth(groupTabIndices[0]).click();
          await page.waitForTimeout(100);
        }
        const shot1280 = join(evalDir, 'shot-1280.png');
        await page.screenshot({ path: shot1280 });
        screenshots.push(shot1280);

        if (rt.expectUrlSync) {
          const shared = new URL(page.url()).searchParams.get('knobs');
          const receiver = await browser.newPage({ viewport: page.viewportSize() });
          try {
            await receiver.goto(page.url(), { waitUntil: 'networkidle' });
            const sent = await sample(page);
            const received = await sample(receiver);
            const same = Object.keys(sent).every(key => received[key] === sent[key]);
            check('runtime', 'url_sync', shared && Object.keys(JSON.parse(shared)).length > 0 && same,
              same ? 'shared design restored in a fresh browser context' : 'recipient sees a different design');
          } finally {
            await receiver.close();
          }
        }

        if (rt.testSaveEndpoint) {
          const consoleTab = page.locator('.term-tab[data-tab="console"]');
          await consoleTab.click({ timeout: 2000 });
          const prompt = page.locator('.term-prompt input');
          await prompt.fill('save');
          const [response] = await Promise.all([
            page.waitForResponse(r => new URL(r.url()).pathname === '/__knobs/save', { timeout: 5000 }),
            prompt.press('Enter'),
          ]);
          const expected = response.request().postDataJSON().values;
          const saved = JSON.parse(await readFile(valuesFilePath, 'utf8'));
          const keys = Object.keys(expected);
          check('runtime', 'save_endpoint_writes', response.ok() && keys.length && keys.length === Object.keys(saved).length
            && keys.every(key => saved[key] === expected[key]), `${keys.length} edits compared to ${valuesFileName}`);
          await page.waitForLoadState('networkidle');
        }

        // Narrow viewport screenshot (761px)
        await page.setViewportSize({ width: 761, height: 800 });
        await page.waitForTimeout(120);
        const shot761 = join(evalDir, 'shot-761.png');
        await page.screenshot({ path: shot761 });
        screenshots.push(shot761);
      }
    }

    check('runtime', 'zero_console_errors', errors.length === 0, errors.length === 0 ? 'clean' : errors.slice(0, 4).join(' | '));
  } catch (err) {
    check('runtime', 'vite_and_browser_boot', false, err.message);
  } finally {
    await browser?.close().catch(() => {});
    await server?.close().catch(() => {});
  }

  // Optional --draft export into playground/drafts/
  let draftDir = null;
  if (draft) {
    draftDir = join(REPO_ROOT, 'playground', 'drafts', `${spec.id}-${stamp()}`);
    await mkdir(draftDir, { recursive: true });
    for (const rel of ['src/controls.ts', 'src/controls.js', 'src/Knobs.tsx', valuesFileName]) {
      const src = join(absDir, rel);
      if (existsSync(src)) await cp(src, join(draftDir, rel.replace(/^src\//, '')));
    }
  }

  const passedCount = checks.filter(c => c.passed).length;
  const totalCount = checks.length;
  const passed = passedCount === totalCount && totalCount > 0;
  const durationMs = Date.now() - started;

  const report = {
    timestamp: new Date().toISOString(),
    commit: repoCommit(),
    caseId: spec.id,
    tier: spec.tier,
    agent,
    runDir: rootDir,
    ...(absDir !== rootDir ? { workDir: absDir } : {}),
    passed,
    score: { passed: passedCount, total: totalCount },
    durationMs,
    screenshots,
    ...(draftDir ? { draftDir } : {}),
    checks,
  };

  await writeFile(join(evalDir, 'report.json'), `${JSON.stringify(report, null, 2)}\n`);

  const md = [
    `# Eval Report: ${spec.id} (${passed ? 'PASS' : 'FAIL'})`,
    '',
    `- **Tier**: ${spec.tier}`,
    `- **Agent**: ${agent}`,
    `- **Commit**: \`${report.commit}\``,
    `- **Score**: ${passedCount}/${totalCount} (${durationMs}ms)`,
    `- **Workspace**: \`${absDir}\``,
    ...(screenshots.length ? [`- **Screenshots**: ${screenshots.map(s => `\`${s}\``).join(', ')}`] : []),
    '',
    '| Status | Category | Check | Detail |',
    '| --- | --- | --- | --- |',
    ...checks.map(c => `| ${c.passed ? 'PASS' : 'FAIL'} | ${c.category} | \`${c.name}\` | ${c.detail.replace(/\|/g, '\\|')} |`),
    '',
  ].join('\n');
  await writeFile(join(evalDir, 'report.md'), md);

  if (record) {
    await mkdir(RESULTS_DIR, { recursive: true });
    const logFile = join(RESULTS_DIR, `${agent}-${report.commit}.jsonl`);
    await appendFile(logFile, `${JSON.stringify(report)}\n`);
  }

  return report;
}

async function main() {
  const args = process.argv.slice(2);
  if (args.length === 0 || args.includes('-h') || args.includes('--help')) {
    console.log('Usage: npm run eval:grade -- <run-dir> [--agent <name>] [--draft] [--no-record]');
    process.exit(0);
  }
  const runDir = args[0];
  const agentIdx = args.indexOf('--agent');
  const agentOverride = agentIdx !== -1 ? args[agentIdx + 1] : undefined;
  const draft = args.includes('--draft');
  const record = !args.includes('--no-record');

  const report = await gradeRun(runDir, { agentOverride, draft, record });
  console.log(`\n${report.passed ? 'PASS' : 'FAIL'}  ${report.caseId}  (${report.score.passed}/${report.score.total})  [${report.durationMs}ms]`);
  for (const c of report.checks) {
    const mark = c.passed ? '✓' : '✗';
    console.log(`  ${mark} [${c.category}] ${c.name}${c.detail ? ` — ${c.detail}` : ''}`);
  }
  console.log(`\nReport: ${join(report.runDir, '.eval', 'report.md')}`);
  if (report.draftDir) console.log(`Draft:  ${report.draftDir}`);
  process.exit(report.passed ? 0 : 1);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(err => {
    console.error(err.message);
    process.exit(1);
  });
}
