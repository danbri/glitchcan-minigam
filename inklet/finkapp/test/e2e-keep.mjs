#!/usr/bin/env node
// Kept state in the real shell (FoafKeep, packages/foafos/src/keep.mjs): the One Earth story
// (lucidleangoose/story/one-earth.fink.js) sets earth1_righted, the page is reloaded, and the story
// has it again. Two runs in one browser profile:
//
//   A. no pod that lasts (a new shell's built-in pod is kept for one visit only): this browser,
//      and the line under the story says so; SHOW, CLEAR, and a reload after CLEAR.
//   B. a pod: an https pod at http://127.0.0.1:8787/ whose requests the test answers with the
//      REAL Factoidal LWS engine (@factoidal/core/lws, in this process). The kept copy goes to
//      apps/goose/kept-state.jsonld and comes back after a reload, with nothing in this browser.
//
// The goose world is a stub page with the real finkgame SDK (it records the variables it is
// sent): this test is about the shell, not the 3D world, and needs no WebGPU, no Moglob data and
// no build. e2e-goose.mjs runs the real world.
//
//   node inklet/finkapp/test/e2e-keep.mjs
//
// Design: docs/pod-achievements-20261216.md.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { openLwsStorage } from '@factoidal/core/lws';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.join(here, '..', '..', '..');
const REPO = 'glitchcan-minigam';
const HOST = 'https://goose.test';
const POD = 'http://127.0.0.1:8787/';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json',
  '.jsonld': 'application/ld+json', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.webp': 'image/webp', '.ttl': 'text/turtle', '.wasm': 'application/wasm' };

function findChromium() {
  if (process.env.CHROMIUM) return process.env.CHROMIUM;
  const base = '/opt/pw-browsers';
  for (const d of fs.readdirSync(base).sort().reverse()) {
    const f = path.join(base, d, 'chrome-headless-shell-linux64/chrome-headless-shell');
    if (d.startsWith('chromium_headless_shell-') && fs.existsSync(f)) return f;
  }
  for (const d of fs.readdirSync(base).sort().reverse()) {
    const f = path.join(base, d, 'chrome-linux/chrome');
    if (d.startsWith('chromium-') && fs.existsSync(f)) return f;
  }
}

let failed = 0;
const check = (name, ok, detail) => {
  if (!ok) failed++;
  console.log((ok ? '✔ ' : '✖ ') + name + (ok ? '' : ' ' + JSON.stringify(detail ?? null)));
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, ms = 60000, every = 250) {
  const t0 = Date.now();
  let v;
  while (Date.now() - t0 < ms) {
    try { v = await fn(); } catch { v = undefined; }
    if (v) return v;
    await wait(every);
  }
  return v;
}

// The world stub: the real SDK, and a record of what the shell sent.
const STUB = `<!doctype html><meta charset="utf-8"><title>goose stub</title>
<script src="/${REPO}/packages/finkgame/src/minigame-sdk.js"></script>
<script>
  window.__seen = { init: null, changed: [] };
  const sdk = new MinigameSDK();
  sdk.onInit((config, vars) => { window.__seen.init = vars || {}; });
  sdk.onVariableChanged((n, v) => window.__seen.changed.push([n, v]));
  sdk.onStoryBeat(() => {});   // declares the 'world' contract, so the shell sends the story's variables
</script><p>goose world stub</p>`;

const podDir = fs.mkdtempSync(path.join(os.tmpdir(), 'keep-e2e-lws-'));
// The engine guards writes by Origin, as pod.mjs --cors-origin does: the shell's page is named.
const storage = await openLwsStorage({ baseIri: POD, dir: podDir, insecureNoAuth: true, cors: [HOST], allowOrigins: [HOST] });
const podLog = [];
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET, HEAD, PUT, DELETE, OPTIONS',
  'access-control-allow-headers': 'Content-Type, If-Match, If-None-Match, Accept, Link, Authorization',
  'access-control-expose-headers': 'ETag, Link, Content-Type, Location' };

const browser = await chromium.launch({ executablePath: findChromium(), args: ['--no-sandbox'] });
const errors = [];
try {
  const context = await browser.newContext({ viewport: { width: 1000, height: 800 } });
  await context.route('**/*', async (r) => {
    const req = r.request();
    const u = new URL(req.url());
    if (u.origin + '/' === POD) {
      if (req.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: CORS });
      const headers = Object.entries(req.headers());
      const a = await storage.step({ method: req.method(), target: u.pathname + u.search, headers, body: new Uint8Array(req.postDataBuffer() || []) });
      podLog.push(`${req.method()} ${u.pathname} ${a.status}`);
      // The engine's own CORS answer where it gives one; the test's otherwise.
      const h = { ...CORS };
      for (const [k, v] of a.headers) h[k.toLowerCase()] = String(v);
      return r.fulfill({ status: a.status, headers: h, body: Buffer.from(a.body) });
    }
    if (u.origin !== HOST) return r.fulfill({ status: 404, body: '' });
    const p = decodeURIComponent(u.pathname);
    if (p === `/${REPO}/lucidleangoose/app/index.html` || p === `/${REPO}/lucidleangoose/app/`) {
      return r.fulfill({ status: 200, body: STUB, headers: { 'content-type': 'text/html', 'access-control-allow-origin': '*' } });
    }
    let file = p.startsWith(`/${REPO}/`) ? path.join(repoRoot, p.slice(REPO.length + 2)) : null;
    if (file && fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    if (!file || !fs.existsSync(file)) return r.fulfill({ status: 404, body: '' });
    return r.fulfill({ status: 200, body: fs.readFileSync(file),
      headers: { 'access-control-allow-origin': '*', 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' } });
  });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(String(e.message).slice(0, 200)));
  const URL_STORY = `${HOST}/${REPO}/inklet/finkapp/?story=/${REPO}/lucidleangoose/story/one-earth.fink.js`;

  async function visit() {
    await page.goto(URL_STORY);
    const runner = await until(() => page.frames().find((f) => /apps\/storyrunner\/index\.html/.test(f.url())));
    await runner.waitForFunction(() => window.__storyrunner?.ready?.() && window.__storyrunner.state.choices.length > 0, null, { timeout: 60000 });
    const world = await until(() => page.frames().find((f) => /lucidleangoose\/app\/index\.html/.test(f.url())));
    // armed: the shell has read the kept copy and set it; the line is drawn
    await until(() => page.evaluate(() => !!FoafOS.keep.status('goose') && !!document.querySelector('.foafos-keep')), 30000);
    await wait(1800);
    return { runner, world };
  }
  const v = (runner, name) => runner.evaluate((n) => window.__storyrunner.varOf(n), name);
  const status = () => page.evaluate(() => FoafOS.keep.status('goose'));
  const line = () => page.evaluate(() => document.querySelector('.foafos-keep-line')?.textContent || '');
  const localCopy = () => page.evaluate(() => FoafOS.store.snapshot(FoafOS.snapshotNs)?.['kept:goose'] ?? null);

  // ── A. no pod that lasts: this browser ─────────────────────────────────────
  let { runner, world } = await visit();
  let st = await status();
  check('A1 a new shell: kept in this browser, because the built-in pod lasts one visit', st?.where === 'browser' && st?.reason === 'pod-not-kept', st);
  check('A1 the line under the story says so', /this browser \(not your pod: the pod in this browser lasts for this visit only/.test(await line()), await line());
  check('A1 the story starts with earth1_righted false', (await v(runner, 'earth1_righted')) === false);
  await runner.evaluate(() => window.__storyrunner.setVar('earth1_righted', true));
  const saved = await until(async () => { const t = await localCopy(); return t && t.includes('earth1_righted') ? t : null; }, 15000);
  check('A2 the change is written to this browser as a kept-state document', !!saved && JSON.parse(saved).variable.some((x) => x.name === 'earth1_righted' && x.value === true), saved);
  check('A2 the world was sent the change (variables.read)', await until(() => world.evaluate(() => window.__seen.changed.some(([n, val]) => n === 'earth1_righted' && val === true)), 10000),
    { seen: await world.evaluate(() => window.__seen).catch((e) => String(e)), inst: await page.evaluate(() => [...(window.FinkMinigames?.instances?.values() || [])].map((i) => ({ type: i.type, world: i.world, ready: i.ready }))) });

  ({ runner, world } = await visit());
  check('A3 after a reload the story has earth1_righted again', await until(async () => (await v(runner, 'earth1_righted')) === true, 15000), { v: await v(runner, 'earth1_righted') });
  check('A3 and the world was sent it', await until(() => world.evaluate(() => window.__seen.changed.some(([n, val]) => n === 'earth1_righted' && val === true) || window.__seen.init?.earth1_righted === true), 10000));
  st = await status();
  check('A3 the shell read it from this browser', st?.loaded === 'browser' && st?.values?.earth1_righted === true, st);
  await page.click('.foafos-keep-show');
  const shown = await page.textContent('.foafos-keep-doc');
  check('A4 SHOW lists the kept document (game state only)', /"@vocab"/.test(shown) && /earth1_righted/.test(shown) && !/goose_here/.test(shown), shown);
  await page.click('.foafos-keep-clear');
  check('A4 CLEAR deletes this browser\'s copy and says so', await until(async () => (await localCopy()) === null && /deleted/.test(await line()), 10000), { local: await localCopy(), line: await line() });
  ({ runner, world } = await visit());
  check('A5 after CLEAR and a reload the story starts again from false', (await v(runner, 'earth1_righted')) === false);

  // ── B. a pod (the real Factoidal LWS engine) ───────────────────────────────
  const added = await page.evaluate(async (base) => {
    FoafOS.pods.add({ id: 'home', label: 'Test pod', base, carriage: 'https' });
    FoafOS.pods.setAppsPod('home');
    const p = await FoafOS.pods.connect('home');
    return p?.status || FoafOS.pods.get('home')?.status;
  }, POD);
  check('B0 the test pod is added, chosen for apps and online', added === 'online', { added, podLog });
  ({ runner, world } = await visit());
  st = await status();
  check('B1 with a pod chosen: kept in your pod', st?.where === 'pod' && st?.label === 'Test pod', st);
  check('B1 the line names the pod', /your pod "Test pod"/.test(await line()), await line());
  await runner.evaluate(() => window.__storyrunner.setVar('earth1_righted', true));
  await runner.evaluate(() => window.__storyrunner.setVar('parkie_gate', true));
  const inPod = await until(async () => {
    const a = await storage.step({ method: 'GET', target: '/apps/goose/kept-state.jsonld', headers: [], body: new Uint8Array() });
    const t = a.status === 200 ? new TextDecoder().decode(a.body) : '';
    return t.includes('earth1_righted') && t.includes('parkie_gate') ? t : null;
  }, 15000);
  check('B2 the pod holds apps/goose/kept-state.jsonld with both values', !!inPod, podLog.slice(-8));
  check('B2 nothing was written to this browser', (await localCopy()) === null, await localCopy());
  ({ runner, world } = await visit());
  check('B3 after a reload the story has both values again, from the pod', await until(async () => (await v(runner, 'earth1_righted')) === true && (await v(runner, 'parkie_gate')) === true, 15000)
    && (await status())?.loaded === 'pod', await status());
  check('B3 every pod request stayed inside apps/goose/', podLog.filter((l) => /^(PUT|DELETE|GET) \/apps\//.test(l)).every((l) => /\/apps\/goose\//.test(l) || /\/apps\/ /.test(l)), podLog);
  check('no page errors', errors.length === 0, errors);
} finally {
  await browser.close();
  await storage.close?.();
  fs.rmSync(podDir, { recursive: true, force: true });
}
console.log(failed ? `\n${failed} FAILED` : '\nall passed');
process.exit(failed ? 1 : 0);
