#!/usr/bin/env node
// Lucid Goose's #titancity as the `drift` WORLD beside Drift City's stories (`# WORLD: drift`): Per Aspera and The
// Lamplighter (drift-city/story/*.fink.js, unchanged) play in the foafos runner, and the world is Lucid Goose with
// ?drift=1 (lucidleangoose/src/fink-drift.js), speaking the protocol inklet/finkapp/apps/drift.jsonld documents:
// `# place:`, `# prop:`, `# hotspot:`, `# scene:`, `# time:`, `# weather:` tags; want_time in; here, hour, snowing
// out; a clue found in the world written to the story, then the scene re-entered (story:steer).
//
//   node inklet/finkapp/test/e2e-titancity-drift.mjs [--dist <built Lucid Goose app>] [--shots <folder>] [--route] [--only peraspera|lamplighter]
// Env: CHROMIUM, MOGLOB_DIR (default /home/user/moglob: Moglob's tiles served locally)
//
// --route: serve the registry with the drift row's url set to Lucid Goose (it is, since 2026-12-15; kept for older checkouts).
// The city's glides are frame-bound (a frame advances at most 0.2 s, engine/player.js): on SwiftShader with the shell
// and the runner a 340 m glide can take minutes, so the first place of a story waits up to 10 minutes.
// With no --dist it builds lucidleangoose into a temporary folder (vite). Chromium headless shell with WebGPU on
// SwiftShader. Slow: several minutes. Docs: lucidleangoose/docs/titan-world-20261214.md section 11.12.4.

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
const shots = arg('shots');
const reroute = process.argv.includes('--route');
const MOGLOB = process.env.MOGLOB_DIR || '/home/user/moglob';
const only = arg('only'); // peraspera or lamplighter: one story
// --viewport 390x844: a phone's screen for the captures (default 1100x800)
const [VW, VH] = (arg('viewport') ?? '1100x800').split('x').map(Number);
let dist = arg('dist');
if (!dist) {
  dist = fs.mkdtempSync(path.join(os.tmpdir(), 'titan-drift-'));
  execFileSync('npx', ['vite', 'build', '--outDir', dist, '--emptyOutDir', '--logLevel', 'error'], { cwd: path.join(repoRoot, 'lucidleangoose'), stdio: 'inherit' });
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
  args: ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--use-vulkan=swiftshader', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-features=Vulkan', '--autoplay-policy=no-user-gesture-required'],
});
const errors = [];
const notices = [];
const missing = [];   // the addresses answered 404, for a 'Failed to load resource' error

async function open(story) {
  const page = await browser.newPage({ viewport: { width: VW, height: VH } });
  page.on('pageerror', (e) => errors.push(story + ' shell: ' + String(e.message).slice(0, 200)));
  await page.context().route('**/*', (r) => {
    const u = new URL(r.request().url());
    const p = decodeURIComponent(u.pathname);
    let file = null;
    if (u.hostname === 'goose.test' && p.startsWith(`/${REPO}/lucidleangoose/app/`)) file = path.join(dist, p.slice(`/${REPO}/lucidleangoose/app/`.length));
    else if (u.hostname === 'goose.test' && p.startsWith(`/${REPO}/`)) file = path.join(repoRoot, p.slice(REPO.length + 2));
    // Moglob's tiles and features from a local checkout (the session's network may not reach moglob.github.io)
    else if (u.hostname === 'moglob.github.io') file = path.join(MOGLOB, p);
    if (file && fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    if (!file || !fs.existsSync(file)) {
      missing.push(story + ': ' + u.href.slice(0, 160));
      return r.fulfill({ status: 404, body: '' });
    }
    let body = fs.readFileSync(file);
    if (reroute && p.endsWith('/inklet/finkapp/foafos-apps-data.js'))
      body = Buffer.from(String(body).replace('"../../drift-city/dist/city.html"', '"../../lucidleangoose/app/index.html?drift=1"'));
    return r.fulfill({ status: 200, body, headers: { 'access-control-allow-origin': '*', 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' } });
  });
  await page.goto(`https://goose.test/${REPO}/inklet/finkapp/?story=/${REPO}/drift-city/story/${story}.fink.js`);
  const runner = await until(() => page.frames().find((f) => /apps\/storyrunner\/index\.html/.test(f.url())), 60000, 250);
  check(story + ': the story runner opens on the story', !!runner);
  await runner.waitForFunction(() => window.__storyrunner?.ready?.() && window.__storyrunner.state.choices.length > 0, null, { timeout: 60000 });
  const city = await until(() => page.frames().find((f) => /lucidleangoose\/app\/index\.html/.test(f.url())), 60000, 250);
  check(story + ': the shell opens Lucid Goose with drift=1 and world=1', !!city && /drift=1/.test(city.url()) && /world=1/.test(city.url()), city?.url() ?? page.frames().map((f) => f.url()));
  city.page().on('console', (m) => m.type() === 'error' && errors.push(story + ' city: ' + m.text().slice(0, 200)))
  // the engine's own notices (a lost WebGPU device and its recovery: engine/player.js stageLost), for the failed state
  city.page().on('console', (m) => /\[Lucid Goose\]/.test(m.text()) && notices.push(story + ': ' + m.text().slice(0, 200)));
  // the companions a world opens (a face for a line: FoafOS.guestOpenApp), and their refusals
  await page.evaluate(() => { window.__companions = []; FoafOS.bus.subscribe('*', (e) => /^app\.companion/.test(e.topic) && window.__companions.push({ topic: e.topic, ...e.data, frame: document.querySelector('.act-face iframe')?.getAttribute('src') ?? null })); });
  const ready = await until(() => city.evaluate(() => !!(window.ready && window.player?.world?.titanCity && window.lucidGoose?.finkWorld?.sdk)), 400000, 1000);
  check(story + ': #titancity loads and connects the SDK', ready && (await city.evaluate(() => location.hash)).startsWith('#titancity'), await city.evaluate(() => location.hash));
  const v = (name) => runner.evaluate((n) => window.__storyrunner.varOf(n), name);
  const choices = () => runner.evaluate(() => [...window.__storyrunner.state.choices]);
  async function choose(part) {
    const ok = await until(async () => (await choices()).some((c) => c.includes(part)), 60000, 250);
    if (!ok) throw Error('no choice "' + part + '" in ' + JSON.stringify(await choices()));
    await runner.evaluate((t) => { const cs = window.__storyrunner.state.choices; window.__storyrunner.choose(cs.findIndex((c) => c.includes(t))); }, part);
  }
  const world = () => city.evaluate(() => {
    const fw = window.lucidGoose.finkWorld;
    const s = window.player.world.titanCity.stats();
    return { place: fw.story.place, scene: fw.story.scene, hot: fw.story.hot.map((h) => h.v), props: fw.story.props.length, drawn: s.props, rooms: s.rooms.loaded, look: window.player.world.titanCity.clock.look,
      snow: s.snow, faces: fw.faces ?? [], opened: fw.opened ?? [], here: fw.here, sent: fw.sent, found: fw.found, posts: fw.posts.length, speech: fw.speech.length, errors: fw.errors, skipped: [...new Set(fw.story.skipped)],
      menuSent: fw.menuSent ?? 0, paused: !!window.player.paused, missed: window.player.missedFrames, pending: window.player.stage?.pending, suspended: !!window.player.suspended, immersive: !!window.player.immersive, stamp: window.player.last, stage: !!window.player.stage, recovering: !!window.player.recovering, renderer: window.player.renderer?.state, info: window.__gooseInfo ?? [], eye: window.player.world.driftEye?.(), done: fw.done.length, queue: fw.queue.length, visible: document.visibilityState, raf: (window.__rafN ??= (requestAnimationFrame(function c() { window.__rafN++; requestAnimationFrame(c); }), 0)), status: fw.status ?? [], chimes: fw.chimes ?? 0, soundOn: !!window.player.world.titanSound?.on };
  });
  // look at a clue as a reader would: turn the view toward it and hold it (Drift's 0.8 s dwell)
  async function lookAt(clue) {
    const dir = await until(() => city.evaluate((c) => window.lucidGoose.finkWorld.hotDir(c), clue), 60000);
    if (!dir) return false;
    await until(() => city.evaluate(() => !window.lucidGoose.finkWorld.story || !window.player.world.driftEye().moving), 240000);
    await city.evaluate((d) => {
      const cam = window.player.camera, t = window.player.controls.target;
      t.set(cam.position.x + d[0] * 10 * 0.1, cam.position.y + d[1] * 10 * 0.1, cam.position.z + d[2] * 10 * 0.1);
      cam.lookAt(t);
    }, await city.evaluate((c) => window.lucidGoose.finkWorld.hotDir(c), clue));
    return true;
  }
  return { page, runner, city, v, choices, choose, world, lookAt };
}

try {
  // ---- Per Aspera: the street, a clue found by looking, the Low Orbit, the Lantern Cellar's band, want_time ----
  if (!only || only === 'peraspera') {
    const S = await open('peraspera');
    check('peraspera: # place: street_1 brings the view there and here comes back to the story', await until(async () => (await S.v('here')) === 'street_1', 600000), { here: await S.v('here'), world: await S.world() });
    check('peraspera: hour and snowing come back', ['day', 'dusk', 'night', 'snow'].includes(await S.v('hour')) && typeof (await S.v('snowing')) === 'boolean', { hour: await S.v('hour'), snowing: await S.v('snowing') });
    const w0 = await S.world();
    check('peraspera: the street scene\'s props and the voucher clue are drawn', w0.props > 0 && w0.drawn.story === w0.props && w0.hot.includes('voucher'), w0);
    if (shots) await S.page.screenshot({ path: path.join(shots, 'drift-peraspera-street.jpg'), type: 'jpeg', quality: 80 });
    await S.lookAt('voucher');
    const found = await until(async () => (await S.v('voucher')) === true && (await S.choices()).some((c) => c.includes('emigration gate')), 60000);
    check('peraspera: looking at the voucher finds it: voucher true, the scene re-entered ("Go to the emigration gate")', found, { voucher: await S.v('voucher'), choices: await S.choices(), world: await S.world() });
    const wm = await S.world();
    check('peraspera: the city\'s menu goes to the shell as actions, and its readout (time, Titan position) as status', wm.menuSent > 0 && wm.status.some((i) => i.id === 'time') && wm.status.some((i) => i.id === 'at'), { menuSent: wm.menuSent, status: wm.status });
    const mapOn = await S.city.evaluate(async () => { if (!window.lucidGoose.finkWorld.runAction) return false; await window.lucidGoose.finkWorld.runAction('menu/map'); return window.lucidGoose.compositor.get().outputs.some((o) => o.type === 'minimap'); });
    const mapOff = await S.city.evaluate(async () => { if (!window.lucidGoose.finkWorld.runAction) return false; await window.lucidGoose.finkWorld.runAction('menu/map'); return !window.lucidGoose.compositor.get().outputs.some((o) => o.type === 'minimap'); });
    check('peraspera: the menu\'s City map opens the shared minimap and closes it', mapOn && mapOff, { mapOn, mapOff });
    console.log('  (chime on the found voucher: ' + wm.chimes + ', sound on: ' + wm.soundOn + ')');
    await S.choose('Low Orbit');
    check('peraspera: the Low Orbit: here low_orbit_bar, its room loaded', await until(async () => (await S.v('here')) === 'low_orbit_bar' && (await S.world()).rooms.includes('low_orbit_bar'), 240000), await S.world());
    if (shots) await S.page.screenshot({ path: path.join(shots, 'drift-peraspera-low-orbit.jpg'), type: 'jpeg', quality: 80 });
    // (the Lantern Cellar's first visit opens its graphic-novel page, `# APP: cellar`, in place of the world)
    await S.choose('Back to Ferry Street');
    await S.choose('ask Mags');
    check('peraspera: the Cold Tap: here cold_tap; Mags\'s recorded lines go to the shell, with her name', await until(async () => { const w = await S.world(); return (await S.v('here')) === 'cold_tap' && w.speech > 0 && w.posts > 0; }, 240000), await S.world());
    const faces = await until(async () => { const w = await S.world(); const c = await S.page.evaluate(() => window.__companions); return w.opened.some((o) => o.ok) && c.some((e) => e.topic === 'app.companion' && e.app === 'talkinghead' && /^mags-/.test(e.args?.line ?? '') && e.args?.voice === 'shell' && /drift-city\/feed\/index\.html\?line=mags-[^&]+&voice=shell/.test(e.frame ?? '')) && { w: w.opened, c }; }, 60000);
    check('peraspera: Mags\'s face: the world opens the talkinghead app as its companion (app:companion), in the Activity window, line=mags-*, voice=shell', !!faces, faces || { world: (await S.world()).opened, bus: await S.page.evaluate(() => window.__companions) });
    if (shots && faces) {
      // the capture when a face is drawn (its avatar loaded), while one of her lines still plays
      const feed = await until(async () => {
        for (const f of S.page.frames()) {
          if (!/drift-city\/feed\//.test(f.url())) continue;
          const st = await f.evaluate(() => ({ av: !!window.__feed?.HEADS?.av, fail: !!window.__feed?.HEADS?.fail, t: window.__feed?.audio?.currentTime ?? 0 })).catch(() => null);
          if (st && (st.av || st.fail)) return st;
        }
        return null;
      }, 120000, 250);
      console.log('  face frame: ' + JSON.stringify(feed));
      await S.page.screenshot({ path: path.join(shots, 'drift-peraspera-face.jpg'), type: 'jpeg', quality: 80 });
    }
    const shut = await until(async () => { const c = await S.page.evaluate(() => window.__companions); const n = c.filter((e) => e.topic === 'app.companion').length; return n > 0 && c.filter((e) => e.topic === 'app.companion.closed').length >= n && !(await S.page.evaluate(() => !!document.querySelector('.act-face'))) && c; }, 120000);
    check('peraspera: each face closes when its line ends (the talkinghead app completes)', !!shut, await S.page.evaluate(() => ({ bus: window.__companions.map((e) => e.topic + ' ' + (e.args?.line ?? e.instance)), faces: document.querySelectorAll('.act-face').length })));
    await S.choose('Thank her');
    await S.choose('Warmhouse');
    await S.choose('Ride up');
    check('peraspera: the Warmhouse club: here warmhouse_club, the band on its stand', await until(async () => { const w = await S.world(); return (await S.v('here')) === 'warmhouse_club' && w.drawn.band === 3; }, 240000), await S.world());
    if (shots) await S.page.screenshot({ path: path.join(shots, 'drift-peraspera-club.jpg'), type: 'jpeg', quality: 80 });
    await S.runner.evaluate(() => window.__storyrunner.setVar('want_time', 'night'));
    check('peraspera: want_time night turns the city to night, and hour night comes back', await until(async () => (await S.world()).look === 'night' && (await S.v('hour')) === 'night', 60000), { world: await S.world(), hour: await S.v('hour') });
    await S.runner.evaluate(() => window.__storyrunner.setVar('want_weather', 'snow'));
    check('peraspera: want_weather snow brings the snow, and snowing true comes back', await until(async () => (await S.world()).snow && (await S.v('snowing')) === true, 60000), { world: await S.world(), snowing: await S.v('snowing') });
    const w = await S.world();
    check('peraspera: the adapter ran every command with no error', w.errors.length === 0, w.errors);
    console.log('  posts ' + w.posts + ', recorded lines ' + w.speech + ', tags not carried out: ' + (w.skipped.join(', ') || 'none'));
    await S.page.close();
  }
  // ---- The Lamplighter: the market stall, the ticket clue, the river ----
  if (!only || only === 'lamplighter') {
    const S = await open('lamplighter');
    check('lamplighter: # place: market_3 and here market_3', await until(async () => (await S.v('here')) === 'market_3', 600000), { here: await S.v('here'), world: await S.world() });
    const w0 = await S.world();
    check('lamplighter: the stall scene\'s props and the ticket clue are drawn', w0.props > 0 && w0.hot.includes('ticket'), w0);
    await S.lookAt('ticket');
    check('lamplighter: looking at the ticket finds it, and the scene offers the river', await until(async () => (await S.v('ticket')) === true && (await S.choices()).some((c) => c.includes('river')), 60000), { ticket: await S.v('ticket'), choices: await S.choices() });
    await S.choose('river');
    check('lamplighter: the river: here riverbank', await until(async () => (await S.v('here')) === 'riverbank', 240000), await S.world());
    if (shots) await S.page.screenshot({ path: path.join(shots, 'drift-lamplighter-river.jpg'), type: 'jpeg', quality: 80 });
    const w = await S.world();
    check('lamplighter: the adapter ran every command with no error', w.errors.length === 0, w.errors);
    await S.page.close();
  }
  // not faults of the page: the headset permission in a frame, and Chromium's notice when a frame focuses a button
  // (it came once in five runs, 2026-12-15, from the Lamplighter city)
  const xr = (e) => /Permissions policy violation: xr-spatial-tracking|Blocked autofocusing on a <button> element in a cross-origin subframe/.test(e);
  check('no page errors', errors.filter((e) => !xr(e)).length === 0, [...errors.filter((e) => !xr(e)).slice(0, 8), ...(errors.some((e) => /404/.test(e)) ? ['404: ' + missing.slice(-12).join(' ')] : [])]);
} catch (e) {
  failed++;
  console.log('✖ ' + (e?.stack || e));
} finally {
  if (notices.length) console.log('  engine notices: ' + JSON.stringify(notices.slice(0, 12)))
  await browser.close();
}
console.log(failed ? `${failed} check(s) failed` : 'all checks passed');
process.exit(failed ? 1 : 0);
