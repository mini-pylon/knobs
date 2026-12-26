// The playground's Vite server: knobs resolved to src/, so an edit to the
// library reloads the playground, @drafts resolved to the drafts folder
// (playground/drafts/, or KNOBS_DRAFTS, or the drafts option), and @captures
// to the captures folder (playground/captures/, or KNOBS_CAPTURES, or the
// captures option). A captured project's own page is served from that
// folder, and wings-vdb's faces come from the fonts option, KNOBS_WINGS_FONTS,
// or public/fonts in the wings-vdb checkout. Shared by serve.mjs, shots.mjs
// and the tests.
//
// POST /__playground/draft { name, files: { 'controls.js', 'visual.js' | 'extension.js' } }
// writes a draft the shell's paste form sends. Same-origin only.
//
// allowedHosts names the hostnames a proxy in front may use (Vite refuses
// any other than localhost); serve.mjs takes them as --allow-host.
import { existsSync, mkdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { aliases, repo, serve } from '../tests/browser/lib/harness.mjs';
import { drainBeforeClose } from './drain.mjs';
import * as wingsVdb from './adapters/wings-vdb.mjs';
import { fixturesPlugin } from './fixtures/routes.mjs';
import { PREFIXES } from './fixtures/source-side.js';

export const DRAFT_ROUTE = '/__playground/draft';
const DRAFT_FILES = ['controls.js', 'visual.js', 'extension.js'];
const NAME = /^[A-Za-z0-9][\w-]{0,63}$/;
const LIMIT = 1_000_000;

// The reason a draft post is refused, or null.
function refusal(body) {
  if (!body || typeof body !== 'object') return 'the body must be a JSON object';
  if (typeof body.name !== 'string' || !NAME.test(body.name)) return 'name: letters, digits, - and _ only';
  const prefix = PREFIXES.find(entry => `${body.name}:`.startsWith(entry));
  if (prefix) return `${body.name}: a draft cannot use the source storage prefix ${prefix}`;
  const files = body.files;
  if (!files || typeof files !== 'object') return 'files must be an object';
  for (const [file, text] of Object.entries(files)) {
    if (!DRAFT_FILES.includes(file)) return `unknown file: ${file}`;
    if (typeof text !== 'string') return `${file} must be text`;
  }
  if (!files['controls.js']?.trim()) return 'controls.js is required';
  if (files['visual.js']?.trim() && files['extension.js']?.trim()) return 'a draft has a visual.js or an extension.js, not both';
  return null;
}

function draftPlugin(drafts) {
  return {
    name: 'knobs-playground-drafts',
    configureServer(server) {
      // A draft added on disk reaches the scenario list, even outside the root.
      server.watcher.add(drafts);
      server.middlewares.use(DRAFT_ROUTE, (req, res) => {
        const reply = (status, message, close) => {
          if (res.headersSent || res.writableEnded) return;
          res.statusCode = status;
          res.setHeader('content-type', 'application/json');
          if (close) res.setHeader('connection', 'close');
          res.end(JSON.stringify(status === 200 ? { ok: true, ...message } : { error: message }));
        };
        if (req.method !== 'POST') return reply(405, 'POST only');
        // Same host, either scheme: a proxy in front may serve it over https.
        let originHost = null;
        try { originHost = new URL(req.headers.origin).host; } catch { /* no or bad origin */ }
        if (!originHost || originHost !== req.headers.host) return reply(403, 'same origin only');
        const declared = Number(req.headers['content-length']);
        if (Number.isFinite(declared) && declared > LIMIT) {
          return drainBeforeClose(req, () => reply(400, 'the body is over 1 MB', true));
        }
        let size = 0;
        const chunks = [];
        let over = false;
        req.on('data', chunk => {
          if (over) return;
          size += chunk.length;
          if (size > LIMIT) {
            over = true;
            chunks.length = 0;
            return drainBeforeClose(req, () => reply(400, 'the body is over 1 MB', true));
          }
          chunks.push(chunk);
        });
        req.on('end', () => {
          if (over) return;
          let text;
          try {
            text = new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks));
          } catch {
            return reply(400, 'the body is not JSON');
          }
          let body;
          try { body = JSON.parse(text); } catch { return reply(400, 'the body is not JSON'); }
          const why = refusal(body);
          if (why) return reply(400, why);
          const dir = join(drafts, body.name);
          mkdirSync(dir, { recursive: true });
          for (const file of DRAFT_FILES) {
            const text = body.files[file];
            if (text?.trim()) writeFileSync(join(dir, file), text);
            else rmSync(join(dir, file), { force: true });
          }
          // The scenario list globs the drafts folder: re-read it on the next load.
          for (const mod of server.moduleGraph.getModulesByFile(join(repo, 'playground', 'scenarios.js')) ?? []) {
            server.moduleGraph.invalidateModule(mod);
          }
          reply(200, { scenario: `draft:${body.name}` });
        });
      });
    },
  };
}

// Optional local font (gitignored): inject preload + @font-face only when present on disk.
const LOCAL_FONT = 'ABCArealSuperfamilyVariable.ttf';
function localFontPlugin() {
  const fontPath = join(repo, 'playground', 'public', LOCAL_FONT);
  return {
    name: 'knobs-playground-local-font',
    transformIndexHtml() {
      if (!existsSync(fontPath)) return [];
      return [
        { tag: 'link', attrs: { rel: 'preload', href: `/${LOCAL_FONT}`, as: 'font', type: 'font/ttf', crossorigin: '' }, injectTo: 'head' },
        {
          tag: 'style',
          children: `@font-face { font-family: "ABC Areal"; src: url("/${LOCAL_FONT}") format("truetype"); font-weight: 100 900; font-style: normal; font-display: swap; }`,
          injectTo: 'head',
        },
      ];
    },
  };
}

export async function servePlayground({ host = '127.0.0.1', port = 0, drafts, captures, fonts, logLevel = 'info', allowedHosts = [] } = {}) {
  const draftsResolved = resolve(drafts ?? process.env.KNOBS_DRAFTS ?? join(repo, 'playground', 'drafts'));
  const capturesResolved = resolve(captures ?? process.env.KNOBS_CAPTURES ?? join(repo, 'playground', 'captures'));
  mkdirSync(draftsResolved, { recursive: true });
  mkdirSync(capturesResolved, { recursive: true });
  // Real paths, so a symlinked captures folder matches Vite's real importer and fs.allow.
  const draftsDir = realpathSync(draftsResolved);
  const capturesDir = realpathSync(capturesResolved);
  const fontsDir = resolve(fonts ?? process.env.KNOBS_WINGS_FONTS ?? join(wingsVdb.defaultCheckout, 'public', 'fonts'));
  const fixtures = fixturesPlugin({ captures: capturesDir, fonts: fontsDir, allowedHosts, logLevel });
  const site = await serve(join(repo, 'playground'), {
    cacheDir: join(repo, 'tests', '.tmp', 'playground-vite'),
    logLevel,
    // A capture written after the server started reaches the scenario list too.
    plugins: [
      localFontPlugin(),
      draftPlugin(draftsDir),
      { name: 'knobs-playground-captures', configureServer: server => { server.watcher.add(capturesDir); } },
      fixtures,
    ],
    beforeListen() {
      if (fixtures.boot.error) throw fixtures.boot.error;
    },
    resolve: { alias: [...aliases(), { find: '@drafts', replacement: draftsDir }, { find: '@captures', replacement: capturesDir }], dedupe: ['react', 'react-dom'] },
    server: { host, port, strictPort: port !== 0, allowedHosts, fs: { allow: [realpathSync(repo), draftsDir, capturesDir] } },
  });
  return { ...site, captures: capturesDir };
}
