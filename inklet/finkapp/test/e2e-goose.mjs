#!/usr/bin/env node
// Lucid Goose as the WORLD beside a story (`# WORLD: goose place=greenland-dock`): the story
// lucidleangoose/story/one-earth.fink.js plays in the foafos runner, choices go through the runner's
// window.__storyrunner hooks, and the checks read both sides: the story's VARs and the goose frame's world
// (window.player, window.lucidGoose.finkWorld). Model: the story-game-sync skill (model C); design:
// lucidleangoose/docs/multiverse-20261215.md, section 0e.
//
//   node inklet/finkapp/test/e2e-goose.mjs [--dist <built Lucid Goose app>] [--shots <folder>]
//
// With no --dist it builds lucidleangoose into a new temporary folder (vite), so it tests the source, not the
// committed app/ (the owner rebuilds that). Chromium headless shell with WebGPU on SwiftShader; requests are
// answered from this checkout, the build, and the local Moglob and londat clones (MOGLOB_DIR, LONDAT_DIR), as
// lucidleangoose/scripts/placed-browser.mjs does. Slow: several minutes.

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.join(here, '..', '..', '..');
const REPO = 'glitchcan-minigam';
const arg = (n) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : null; };
const moglob = process.env.MOGLOB_DIR || '/home/user/moglob';
const londat = process.env.LONDAT_DIR || '/home/user/londat';
const shots = arg('shots');
let dist = arg('dist');
if (!dist) {
  dist = fs.mkdtempSync(path.join(os.tmpdir(), 'goose-world-'));
  execFileSync('npx', ['vite', 'build', '--outDir', dist, '--emptyOutDir', '--logLevel', 'error'],
    { cwd: path.join(repoRoot, 'lucidleangoose'), stdio: 'inherit' });
}
function findChromium() {
  if (process.env.CHROMIUM) return process.env.CHROMIUM;
  const base = '/opt/pw-browsers';
  for (const d of fs.readdirSync(base).sort().reverse()) {
    const f = path.join(base, d, 'chrome-headless-shell-linux64/chrome-headless-shell');
    if (d.startsWith('chromium_headless_shell-') && fs.existsSync(f)) return f;
  }
}
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json',
  '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp',
  '.wasm': 'application/wasm', '.bin': 'application/octet-stream', '.mp3': 'audio/mpeg', '.glb': 'model/gltf-binary' };

let failed = 0;
const check = (name, ok, detail) => {
  if (!ok) failed++;
  console.log((ok ? '✔ ' : '✖ ') + name + (ok ? '' : ' ' + JSON.stringify(detail ?? null)));
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, ms = 240000, every = 500) {
  const t0 = Date.now();
  let v;
  while (Date.now() - t0 < ms) {
    try { v = await fn(); } catch { v = undefined; }
    if (v) return v;
    await wait(every);
  }
  return v;
}

const browser = await chromium.launch({
  executablePath: findChromium(),
  args: ['--enable-unsafe-webgpu', '--use-vulkan=swiftshader', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-features=Vulkan'],
});
try {
  const page = await browser.newPage({ viewport: { width: 1100, height: 800 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push('shell: ' + String(e.message).slice(0, 200)));
  await page.route('**/*', (r) => {
    const u = new URL(r.request().url());
    const p = decodeURIComponent(u.pathname);
    let file = null;
    if ((u.hostname === 'danbri.github.io' || u.hostname === 'goose.test') && p.startsWith('/londat/')) file = path.join(londat, p.slice(8));
    else if (u.hostname === 'goose.test' && p.startsWith(`/${REPO}/lucidleangoose/app/`)) file = path.join(dist, p.slice(`/${REPO}/lucidleangoose/app/`.length));
    else if (u.hostname === 'goose.test' && p.startsWith(`/${REPO}/`)) file = path.join(repoRoot, p.slice(REPO.length + 2));
    else if (u.hostname === 'moglob.github.io') file = path.join(moglob, p);
    if (file && fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    if (!file || !fs.existsSync(file)) return r.fulfill({ status: 404, body: '' });
    // The stage frame is sandboxed (an opaque origin): module scripts and fetches need CORS, as GitHub Pages gives.
    return r.fulfill({ status: 200, body: fs.readFileSync(file),
      headers: { 'access-control-allow-origin': '*', 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' } });
  });

  // 1. The story opens in the runner and asks for its world.
  await page.goto(`https://goose.test/${REPO}/inklet/finkapp/?story=/${REPO}/lucidleangoose/story/one-earth.fink.js`);
  const runner = await until(() => page.frames().find((f) => /apps\/storyrunner\/index\.html/.test(f.url())), 60000, 250);
  check('the story runner opens on the story', !!runner);
  await runner.waitForFunction(() => window.__storyrunner?.ready?.() && window.__storyrunner.state.choices.length > 0, null, { timeout: 60000 });
  const v = (name) => runner.evaluate((n) => window.__storyrunner.varOf(n), name);
  const choices = () => runner.evaluate(() => [...window.__storyrunner.state.choices]);
  async function choose(part) {
    const ok = await until(async () => (await choices()).some((c) => c.includes(part)), 60000, 250);
    if (!ok) throw Error('no choice "' + part + '" in ' + JSON.stringify(await choices()));
    await runner.evaluate((t) => {
      const cs = window.__storyrunner.state.choices;
      window.__storyrunner.choose(cs.findIndex((c) => c.includes(t)));
    }, part);
  }
  const goose = await until(() => page.frames().find((f) => /lucidleangoose\/app\/index\.html/.test(f.url())), 60000, 250);
  check('the shell opens the goose frame with world=1 and place=greenland-dock', !!goose && /\?(.*&)?place=greenland-dock/.test(goose.url()) && /world=1/.test(goose.url()), goose?.url());
  goose.page().on('console', (m) => m.type() === 'error' && errors.push('goose console: ' + m.text().slice(0, 200)));

  // 2. The node holds what the row grants; the world loads at the story's place.
  const node = await page.evaluate(() => {
    const n = [...FoafOS.apps.nodes.values()].find((x) => x.appId === 'goose' || x.type === 'goose' || x.game === 'goose');
    return n ? { caps: [...n.capabilities].sort(), args: n.scopes?.args || null } : null;
  });
  check('the goose node holds pod:read, pod:write, story:steer, vars:read and vars:write, and the place argument', node && node.caps.join() === 'pod:read,pod:write,story:steer,vars:read,vars:write' && node.args?.place === 'greenland-dock', node);
  const ready = await until(() => goose.evaluate(() => !!(window.ready && window.player?.world?.moglob?.placed && window.lucidGoose?.finkWorld?.sdk)), 400000, 1000);
  check('Lucid Goose opens #moglob at Greenland Dock and connects the SDK', ready && /^#moglob\?view=aerial&lon=-0\.03756/.test(await goose.evaluate(() => location.hash)), await goose.evaluate(() => ({ hash: location.hash, fw: window.lucidGoose?.finkWorld && { ...window.lucidGoose.finkWorld, sdk: !!window.lucidGoose.finkWorld.sdk } })));
  const world = () => goose.evaluate(() => {
    const w = window.player.world;
    const placed = Object.fromEntries((w.moglob?.placed?.stats() ?? []).map((s) => [s.id, s.state]));
    const cam = window.player.camera;
    return { body: w.body, earth1: { ...w.earth1 }, mirrored: !!w.mirror?.on, placed,
      fw: (({ here, scene, beats, events, errors }) => ({ here, scene, beats, events, errors }))(window.lucidGoose.finkWorld) };
  });
  const storeVar = (name) => goose.evaluate((n) => window.lucidGoose.tools.call('get_story_vars', {}).then((r) => r.vars[n]), name);

  // 3. World to story: arrival writes goose_here; the whale's breach (an event on arrival) writes saw_breach and
  // re-enters the scene, so the onward choice appears with no text-route choice taken.
  check('arrival at the dock reaches the story (goose_here)', await until(async () => (await v('goose_here')) === 'greenland-dock'), { goose_here: await v('goose_here'), world: await world() });
  check('the whale streams in at the dock', await until(async () => (await world()).placed.whale === 'active'), (await world()).placed);
  const breach = await until(async () => (await v('saw_breach')) === true && (await choices()).some((c) => c.includes('Go north')), 300000);
  check('the breach seen in the world sets saw_breach and re-enters the scene (story:steer): "Go north" is offered', breach, { saw_breach: await v('saw_breach'), choices: await choices(), world: await world() });
  if (shots) await page.screenshot({ path: path.join(shots, 'goose-world-dock.jpg'), type: 'jpeg', quality: 80 });

  // 4. Story to world: places, an event by its text route, the body.
  await choose('Go north');
  check('a # goose.place: tag moves the world to Ken Wood', await until(async () => (await v('goose_here')) === 'ken-wood', 240000), await world());
  // The bout is an event on arrival (60 m): the world may see it first and re-enter the scene; else the text route.
  const heath = await until(async () => { const c = await choices(); return c.some((x) => x.includes('Stand still')) ? 'text' : c.some((x) => x.includes('Tube')) ? 'world' : null; }, 60000);
  if (heath === 'text') await choose('Stand still');
  check('saw_bout set in the story (by ' + heath + ')', (await v('saw_bout')) === true && (heath !== 'world' || (await world()).fw.events.includes('fox-fight.bout')), { heath, world: await world() });
  check('saw_bout reaches the world (variables.read)', await until(async () => (await storeVar('saw_bout')) === true, 30000));
  await choose('Tube');
  check('the cab rank on Earth', await until(async () => (await v('goose_here')) === 'cab-rank', 240000), await world());
  await choose('limps');
  await choose('other rank');
  await choose('Go through anyway');
  const crossed = await until(async () => { const w = await world(); return w.body === 'earth-1' && w.mirrored && (await v('goose_here')) === 'cab-rank-1' && (await v('goose_body')) === 'earth-1'; }, 240000);
  check('# goose.body: earth-1 crosses to Earth -1: the view is mirrored, and goose_here and goose_body come back', crossed, { world: await world(), here: await v('goose_here'), body: await v('goose_body') });
  check('Earth -1 starts unrighted, glitched and deranged', JSON.stringify((await world()).earth1) === '{"righted":false,"clear":false,"calm":false}', (await world()).earth1);
  if (shots) await page.screenshot({ path: path.join(shots, 'goose-world-earth-1.jpg'), type: 'jpeg', quality: 80 });

  // 5. The three achievements, in steps: each story VAR turns its part of Earth -1 back behind the dip.
  await choose('number plate');
  await choose('Seventeen');
  check('earth1_righted true in the story', (await v('earth1_righted')) === true);
  check('earth1_righted rights the mirror in the world (the view is no longer mirrored), the rest unchanged',
    await until(async () => { const w = await world(); return w.earth1.righted && !w.mirrored && !w.earth1.clear && w.body === 'earth-1'; }, 120000), await world());
  await choose('Pay at the machine');
  check('earth1_clear clears the glitch look in the world', await until(async () => (await world()).earth1.clear, 120000), await world());
  await choose('Hum Parkie');
  check('earth1_calm calms the rank Parkie in the world', await until(async () => (await world()).earth1.calm, 120000), await world());
  if (shots) await page.screenshot({ path: path.join(shots, 'goose-world-earth-1-righted.jpg'), type: 'jpeg', quality: 80 });

  // 6. World to story, an achievement changed in the world (a tool): the story follows; then put it back.
  await goose.evaluate(() => window.lucidGoose.tools.call('set_story_var', { name: 'earth1_clear', value: 'false' }));
  check('an achievement changed in the world by a tool reaches the story', await until(async () => (await v('earth1_clear')) === false, 30000));
  await goose.evaluate(() => window.lucidGoose.tools.call('set_story_var', { name: 'earth1_clear', value: 'true' }));
  check('and back', await until(async () => (await v('earth1_clear')) === true, 30000));
  // A name outside the row's variables.write is refused by the broker: met_parkie stays as the story set it.
  await goose.evaluate(() => window.lucidGoose.finkWorld.sdk.setVariable('met_parkie', false));
  await wait(1500);
  check('the broker refuses a write the row does not list (met_parkie stays true)', (await v('met_parkie')) === true);

  // 7. The gate: ready_for_wizards opens the wizard battle at Canary Wharf, and the story takes the reader there.
  await choose('Go back through to Earth');
  check('ready_for_wizards true in the story and in the world', (await v('ready_for_wizards')) === true && await until(async () => (await storeVar('ready_for_wizards')) === true, 30000));
  await choose('roof of Bank East');
  check('the wizard battle streams in on the roofs of Bank East, on Earth', await until(async () => { const w = await world(); return w.body === 'earth' && !w.mirrored && w.placed['wizard-battle'] === 'active'; }, 300000), await world());
  if (shots) await page.screenshot({ path: path.join(shots, 'goose-world-wizards.jpg'), type: 'jpeg', quality: 80 });
  const fw = (await world()).fw;
  check('the adapter ran every command with no error', fw.errors.length === 0, fw.errors);
  // Known: Goose asks for WebXR, and the stage frame's permissions policy does not allow xr-spatial-tracking
  // (no capability grants it). In a world frame there is no headset mode; Chromium logs it as an error.
  const xr = (e) => /Permissions policy violation: xr-spatial-tracking/.test(e);
  if (errors.some(xr)) console.log('  note: no WebXR in the stage frame (xr-spatial-tracking is not allowed)');
  check('no page errors', errors.filter((e) => !xr(e)).length === 0, errors.filter((e) => !xr(e)).slice(0, 8));
} catch (e) {
  failed++;
  console.log('✖ ' + (e?.stack || e));
} finally {
  await browser.close();
}
console.log(failed ? `${failed} check(s) failed` : 'all checks passed');
process.exit(failed ? 1 : 0);
