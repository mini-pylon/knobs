#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { reviewProposal } from './proposal.mjs';
import { git, listCases, REPO_ROOT, SKILL_PATH } from './lib.mjs';
import { prepareRun } from './prepare.mjs';
import { gradeRun } from './grade.mjs';

function buildAgentPrompt(meta, runDir) {
  return [
    `Read the knobs skill instructions at ${SKILL_PATH} (and any referenced files in that same directory like options.md or pictures.md if relevant).`,
    `KNOBS_DIR is already set to ${REPO_ROOT} in your environment.`,
    `Work inside the current directory (${runDir}).`,
    '',
    `User request: ${meta.prompt}`,
  ].join('\n');
}

function runAgentCli(agent, prompt, cwd, { timeoutMs = 600000, model } = {}) {
  return new Promise((resolve, reject) => {
    let cmd;
    let args;
    if (agent === 'claude') {
      cmd = 'claude';
      args = [
        '-p', prompt,
        '--permission-mode', 'acceptEdits',
        '--allowedTools', 'Bash,Read,Edit,Write,Glob,Grep',
        '--add-dir', REPO_ROOT,
        '--no-session-persistence',
        ...(model ? ['--model', model] : []),
      ];
    } else if (agent === 'codex') {
      cmd = 'codex';
      args = ['exec', '--full-auto', ...(model ? ['-m', model] : []), prompt];
    } else {
      reject(new Error(`Unsupported agent "${agent}". Use --agent claude or --agent codex.`));
      return;
    }

    const child = spawn(cmd, args, {
      cwd,
      env: { ...process.env, KNOBS_DIR: REPO_ROOT },
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    let stdout = '';
    let stderr = '';
    child.stdout.on('data', chunk => { stdout += chunk.toString(); });
    child.stderr.on('data', chunk => { stderr += chunk.toString(); });

    const timer = setTimeout(() => {
      child.kill('SIGTERM');
    }, timeoutMs);

    child.on('error', err => {
      clearTimeout(timer);
      reject(new Error(`Failed to spawn "${cmd}": ${err.message}`));
    });
    child.on('close', code => {
      clearTimeout(timer);
      resolve({ code, stdout, stderr });
    });
  });
}

function parseArgs(argv) {
  const opts = { caseId: null, agent: 'claude', model: null, runs: 1, draft: false, timeoutSec: 600 };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--case' || a === '-c') opts.caseId = argv[++i];
    else if (a === '--agent' || a === '-a') opts.agent = argv[++i];
    else if (a === '--model' || a === '-m') opts.model = argv[++i];
    else if (a === '--runs' || a === '-n') opts.runs = Math.max(1, Number(argv[++i]) || 1);
    else if (a === '--timeout') opts.timeoutSec = Math.max(30, Number(argv[++i]) || 600);
    else if (a === '--draft') opts.draft = true;
    else if (a === '--help' || a === '-h') opts.help = true;
    else if (!opts.caseId) opts.caseId = a;
  }
  return opts;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help || !opts.caseId) {
    const cases = await listCases();
    console.log('Usage: npm run eval:run -- --case <case-id|all> [--agent claude|codex] [--runs 1] [--draft]\n');
    console.log('Available cases:');
    for (const c of cases) {
      console.log(`  [T${c.tier}] ${c.id.padEnd(28)} ${c.title}`);
    }
    process.exit(0);
  }

  const targetCases = opts.caseId === 'all'
    ? (await listCases()).map(c => c.id)
    : [opts.caseId];

  const summaries = [];
  for (const id of targetCases) {
    for (let r = 1; r <= opts.runs; r++) {
      const label = opts.runs > 1 ? `${id} (run ${r}/${opts.runs})` : id;
      console.log(`\n==> Preparing ${label} [agent=${opts.agent}]`);
      const { runDir, meta } = await prepareRun(id, { agent: opts.agent });
      let prompt = buildAgentPrompt(meta, runDir);
      const t0 = Date.now();
      console.log(`==> Running ${opts.agent} in ${runDir} ...`);
      const run = text => runAgentCli(opts.agent, text, runDir, { timeoutMs: opts.timeoutSec * 1000, model: opts.model });
      let cli;
      if (meta.mode === 'wire') {
        const base = git(['rev-parse', 'HEAD'], runDir);
        const proposal = await run(prompt + '\nWhen proposing controls, include one plain line "CONTROL group.key" per path after your proposal.');
        const result = reviewProposal(runDir, base, proposal.stdout);
        if (proposal.code !== 0) result.passed = false;
        await writeFile(join(runDir, '.eval', 'proposal.json'), JSON.stringify({ ...result, ...proposal }, null, 2));
        if (result.passed) {
          prompt += '\nYour previous proposal was:\n' + proposal.stdout +
            '\nUser reply: Go ahead with these controls on the prototype branch you prepared. Verify each one.';
        } else {
          cli = proposal;
        }
      } else {
        prompt += '\nYou have approval to commit the fixture and its decisions note separately. Bake values on a different branch.';
      }
      cli ??= await run(prompt);
      await writeFile(join(runDir, '.eval', 'agent.log'), `EXIT=${cli.code}\n--- STDOUT ---\n${cli.stdout}\n--- STDERR ---\n${cli.stderr}\n`);
      console.log(`==> Agent exited ${cli.code} in ${((Date.now() - t0) / 1000).toFixed(1)}s. Grading...`);
      const report = await gradeRun(runDir, { agentOverride: opts.agent, draft: opts.draft, record: true });
      summaries.push(report);
      console.log(`    ${report.passed ? 'PASS' : 'FAIL'}  ${report.caseId}  (${report.score.passed}/${report.score.total})`);
      for (const c of report.checks.filter(x => !x.passed)) {
        console.log(`      ✗ [${c.category}] ${c.name} — ${c.detail}`);
      }
    }
  }

  const totalPassed = summaries.filter(s => s.passed).length;
  console.log(`\n=== Eval Summary (${opts.agent}) ===`);
  console.log(`Passed: ${totalPassed}/${summaries.length} (${Math.round((totalPassed / Math.max(1, summaries.length)) * 100)}%)`);
  process.exit(totalPassed === summaries.length ? 0 : 1);
}

main().catch(err => {
  console.error(err.message);
  process.exit(1);
});
