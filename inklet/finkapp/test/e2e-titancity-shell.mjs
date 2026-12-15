#!/usr/bin/env node
// The `drift` stage app in the foafos shell, as Lucid Goose's #titancity (lucidleangoose/src/fink-drift.js): what
// e2e-drift.mjs checked on Drift City's own page (drift-city/dist/city.html), checked on the shared engine. The
// story protocol of the world beside a story (tags, clues, faces, places) is e2e-titancity-drift.mjs; this file is
// the shell's side: the row's arguments, `story.launch drift tale=`, the node and its powers, the Task Manager,
// pause, the master volume, the snapshot, the window manager's layouts, variables both ways, a refused re-entry,
// the menu and the readout as the shell's, closing and reopening the world, the kept world restored, and the host's
// sticks (on-screen and a gamepad) moving the view (navigation.js, engine/nav-drive.js).
//
//   node inklet/finkapp/test/e2e-titancity-shell.mjs [--dist <built Lucid Goose app>]
// Env: CHROMIUM, MOGLOB_DIR (default /home/user/moglob)
//
// One phone page (390 x 844, touch), so the on-screen sticks show. With no --dist it builds lucidleangoose into a
// temporary folder (vite). Chromium headless shell with WebGPU on SwiftShader. Slow: several minutes (the city
// loads twice). Docs: lucidleangoose/docs/titan-world-20261214.md section 11.15.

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
const MOGLOB = process.env.MOGLOB_DIR || '/home/user/moglob';
let dist = arg('dist');
if (!dist) {
  dist = fs.mkdtempSync(path.join(os.tmpdir(), 'titan-shell-'));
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
const missing = [];
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
await context.route('**/*', (r) => {
  const u = new URL(r.request().url());
  const p = decodeURIComponent(u.pathname);
  let file = null;
  if (u.hostname === 'goose.test' && p.startsWith(`/${REPO}/lucidleangoose/app/`)) file = path.join(dist, p.slice(`/${REPO}/lucidleangoose/app/`.length));
  else if (u.hostname === 'goose.test' && p.startsWith(`/${REPO}/`)) file = path.join(repoRoot, p.slice(REPO.length + 2));
  else if (u.hostname === 'moglob.github.io') file = path.join(MOGLOB, p);
  if (file && fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (!file || !fs.existsSync(file)) {
    missing.push(u.href.slice(0, 160));
    return r.fulfill({ status: 404, body: '' });
  }
  return r.fulfill({ status: 200, body: fs.readFileSync(file), headers: { 'access-control-allow-origin': '*', 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' } });
});

const runnerOf = (page) => until(() => page.frames().find((f) => /apps\/storyrunner\/index\.html/.test(f.url())), 60000, 250);
const cityOf = (page) => until(() => page.frames().find((f) => /lucidleangoose\/app\/index\.html\?drift=1/.test(f.url()) && /world=1/.test(f.url())), 120000, 250);
const cityReady = (city) => until(() => city.evaluate(() => !!(window.ready && window.player?.world?.titanCity && window.lucidGoose?.finkWorld?.sdk && window.lucidGoose.finkWorld.story?.scene)), 400000, 1000);
const nodeOf = (page) => page.evaluate(() => {
  const n = [...FoafOS.apps.nodes.values()].find((x) => x.appId === 'drift');
  const win = document.querySelector('.foafos-window iframe[src*="storyrunner"]')?.closest('.foafos-window');
  return n ? { id: n.id, parent: FoafOS.apps.get(n.parentId)?.surface, caps: [...n.capabilities].join(), args: n.scopes?.args || null, yielded: !!win?.classList.contains('foafos-yielded') } : null;
});
const choices = (runner) => runner.evaluate(() => [...window.__storyrunner.state.choices]);

try {
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push('shell: ' + String(e.message).slice(0, 200)));
  // console errors of every frame (the shell, the runner, the city)
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 200)));
  await page.goto(`https://goose.test/${REPO}/inklet/finkapp/?story=/${REPO}/drift-city/foafos-entry.fink.js`);
  await page.waitForFunction(() => window.FoafOS?.launchArgs, null, { timeout: 30000 });

  // 1. the shell's filter on the drift row: declared keys pass, the host's own are taken out, anything else dropped
  const filt = await page.evaluate(() => FoafOS.launchArgs(FoafOS.stageApp('drift'),
    { tale: 'peraspera', mode: 'night', controls: 'sideways', bogus: '1', evil: 'a/../b c' }));
  check('the drift row passes only its declared key (tale); mode goes to the stage host; a bad controls value, an undeclared key and a value with a space are dropped',
    JSON.stringify(filt.app) === '{"tale":"peraspera"}' && filt.host.mode === 'night' && !filt.host.controls && filt.dropped.join() === 'controls,bogus,evil', filt);

  // 2. `# APP: drift tale=peraspera` (story.launch): the shell answers with the tale's story, not a city page with its
  // own ink client (titan-world doc 11.14.5; the runner following it as a dream is e2e-app-tag.mjs). Then the hub's
  // Per Aspera, read as a dream: its own `# WORLD: drift` opens #titancity beside it.
  const runner = await runnerOf(page);
  await runner.waitForFunction(() => window.__storyrunner?.ready?.() && window.__storyrunner.state.choices.length > 0, null, { timeout: 60000 });
  const launched = await runner.evaluate(() => window.foafos.storyRequest('story.launch', { game: 'drift', args: { tale: 'peraspera' } }).catch((e) => ({ error: String(e) })));
  check('story.launch drift tale=peraspera answers with the tale\'s story (drift-city/story/peraspera.fink.js, rel godeeper), opening no page of its own',
    launched?.ok === true && /drift-city\/story\/peraspera\.fink\.js$/.test(launched.story || '') && launched.rel === 'godeeper', launched);
  await until(async () => (await choices(runner)).includes('Per Aspera'), 30000, 250);
  await runner.evaluate(() => window.__storyrunner.choose(window.__storyrunner.state.choices.indexOf('Per Aspera')));
  await runner.waitForFunction(() => /peraspera\.fink\.js$/.test(window.__storyrunner.state.storyUrl || '') && window.__storyrunner.state.choices.length > 0, null, { timeout: 60000 });
  const st = await runner.evaluate(() => ({ file: window.__storyrunner.state.storyUrl.split('/').pop(), depth: window.__storyrunner.depth(), world: window.__storyrunner.state.world }));
  const city = await cityOf(page);
  check('the hub reads Per Aspera as a dream in the runner; its # WORLD: drift opens Lucid Goose with drift=1 and world=1',
    st.file === 'peraspera.fink.js' && st.depth === 1 && st.world === 'drift' && !!city, { st, frames: page.frames().map((f) => f.url().slice(0, 120)) });
  check('#titancity loads, connects the SDK and takes the first beat (scene street)', !!(await cityReady(city)), await city.evaluate(() => ({ hash: location.hash, scene: window.lucidGoose?.finkWorld?.story?.scene })));

  // 3. the node: under the dream session, with the row's powers; the story window stays on screen
  const dn = await nodeOf(page);
  check('the city is a node under the story session holding audio, vars, story:steer and app:companion; the story window is not yielded',
    dn && dn.parent === 'story' && dn.caps === 'audio,vars:read,vars:write,story:steer,app:companion' && !dn.yielded, dn);

  // 4. the Task Manager lists it
  const tm = await page.evaluate(() => {
    FoafOS.openSwitcher();
    const row = [...document.querySelectorAll('#foafos-switcher tr.foafos-switch-row')].find((r) => r.querySelector('.ttl')?.textContent === 'Drift City');
    const txt = row ? row.textContent.replace(/\s+/g, ' ').trim() : null;
    FoafOS.openSwitcher();
    return txt;
  });
  check('the Task Manager has a Drift City row', !!tm, tm);

  // 5. pause and resume reach the city (player.paused, the sound held)
  await page.evaluate((id) => FoafOS.setSubtreeSuspended(id, true), dn.id);
  const paused = await until(() => city.evaluate(() => window.player.paused === true), 15000, 200);
  await page.evaluate((id) => FoafOS.setSubtreeSuspended(id, false), dn.id);
  const resumed = await until(() => city.evaluate(() => window.player.paused === false), 15000, 200);
  check('pausing the node pauses the city; resuming restarts it', paused && resumed, { paused, resumed });

  // 6. the master volume
  await page.evaluate(() => FoafOS.audio.setVolume?.(0.3));
  const lvl = await until(async () => { const v = await city.evaluate(() => window.lucidGoose.finkWorld.level); return Math.abs(v - 0.3) < 0.01 && v; }, 15000, 200);
  await page.evaluate(() => FoafOS.audio.setVolume?.(1));
  check(`the master volume reaches the city's sound level (${lvl})`, !!lvl, lvl);

  // 7. the snapshot contract: an empty save list (the runner keeps the story's saves)
  await page.waitForFunction(() => FinkMinigames.windowInstance?.contracts?.has('snapshot'), null, { timeout: 60000 }).catch(() => {});
  const snap = await page.evaluate(() => FinkMinigames._requestSnapshot(FinkMinigames.windowInstance, 20000));
  check('the city answers the snapshot contract ({ v: 1, saves: {} }: the story saves are the runner\'s)', snap && snap.v === 1 && snap.saves && Object.keys(snap.saves).length === 0, snap);

  // 8. the window manager places the world on a phone: split, full, pip; its toolbar on top
  const lay = [];
  for (const mode of ['split', 'full', 'pip']) {
    await page.evaluate((m) => window.FinkWM.setMode(m), mode);
    await wait(600);
    lay.push(await page.evaluate(() => {
      const R = (el) => { const r = el.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom)]; };
      const win = document.querySelector('.foafos-window iframe[src*="storyrunner"]').closest('.foafos-window');
      const chrome = document.getElementById('wm-chrome');
      return { mode: document.body.dataset.stageMode, stage: R(document.getElementById('minigame-view')), story: R(win),
        shown: getComputedStyle(win).visibility === 'visible',
        stageOver: +getComputedStyle(document.getElementById('minigame-view')).zIndex > +getComputedStyle(win).zIndex,
        toolbar: +getComputedStyle(chrome).zIndex > +getComputedStyle(win).zIndex };
    }));
  }
  await page.evaluate(() => window.FinkWM.setMode('split'));
  const [sl, fu, pp] = lay;
  const apart = sl.story[1] <= sl.stage[0] + 1 || sl.stage[1] <= sl.story[0] + 1;
  check(`on a phone the window manager places the world: split (story ${sl.story.join('-')}, city ${sl.stage.join('-')}), full hides the story, pip floats the city over it; the toolbar stays on top`,
    sl.mode === 'split' && sl.shown && apart && sl.toolbar && fu.mode === 'full' && !fu.shown && pp.mode === 'pip' && pp.shown && pp.stageOver, lay);

  // 9. a world may re-enter only the scene the story's last # scene: named
  await page.evaluate(() => { window.__rw = []; FoafOS.bus.subscribe('app.storyrunner.world', (e) => window.__rw.push(e.data)); });
  const before = await choices(runner);
  await city.evaluate(() => window.lucidGoose.finkWorld.sdk.reenterScene('mags'));
  const wrong = await until(() => page.evaluate(() => window.__rw.find((x) => x.reenter === 'mags') || null), 15000, 200);
  check('the city asks to enter "mags" while the reader is on the street: refused, the story unchanged', wrong && wrong.ok === false && JSON.stringify(await choices(runner)) === JSON.stringify(before), { wrong, before });

  // 10. variables both ways: want_time in (only the row's read list goes), hour out
  const sent = await runner.evaluate(() => window.foafos.storyRequest('story.world', { op: 'vars', values: { want_time: 'dusk', heard_mags: true } }));
  const hour = await until(() => runner.evaluate(() => window.__storyrunner.varOf('hour') === 'dusk' && 'dusk'), 60000);
  check('want_time=dusk reaches the city (the shell sends only the row\'s read list: 1 of 2), and the city answers hour=dusk', sent?.sent === 1 && hour === 'dusk', { sent, hour: await runner.evaluate(() => window.__storyrunner.varOf('hour')) });

  // 11. the menu is the shell's: the city's rows as actions; one chosen there runs; a forged id runs nothing
  const acts = await until(() => page.evaluate(() => (window.FinkWM?._appActions || []).length > 2 && FinkWM._appActions.map((a) => a.label)), 30000);
  const ran = await page.evaluate(() => FinkMinigames.runAction('menu/time/night'));
  const night = await until(() => city.evaluate(() => window.player.world.titanCity.clock.look === 'night'), 30000);
  const forged = await page.evaluate(() => FinkMinigames.runAction('menu/Developer/Forget the saved story (not offered)'));
  check(`the city's menu is the shell's (${(acts || []).join(' · ')}); Time of day › Moonglow night chosen there turns the city to night; a forged id runs nothing`,
    acts && acts.includes('Time of day') && acts.includes('Go to') && ran !== false && night && !forged, { acts, ran, night, forged });

  // 12. the readout is the shell's status: the time and where the eye is on Titan
  const status = await until(() => page.evaluate(() => { const it = FoafOS.bus.retained('app.drift.status')[0]?.data?.items || []; return it.some((i) => i.id === 'at') && it; }), 30000);
  check(`the city's readout is the shell's status (${(status || []).map((i) => i.value).join(' · ')})`, status && status.some((i) => i.id === 'at' && /°[NS] .*°[EW]$/.test(i.value)) && status.some((i) => i.id === 'time'), status);

  // 13. the host's sticks: the shell shows two sticks over the city; the right stick turns the view, the left moves it
  const pad = await page.evaluate(() => {
    const p = document.getElementById('foaf-pad');
    return { hidden: p.hidden, sticks: p.classList.contains('sticks'), dir: getComputedStyle(p.querySelector('.foaf-pad-dir')).display,
      contract: !!FinkMinigames.windowInstance?.contracts?.has('sticks') && !!FinkMinigames.windowInstance?.contracts?.has('controls'),
      retracted: !!FinkMinigames.windowInstance?.inputRetracted, mode: window.FinkWM?.mode };
  });
  check('the foafos pad shows two sticks over the city (the drift row\'s controls: sticks), and the city takes them (the sticks contract)', !pad.hidden && pad.sticks && pad.dir === 'none' && pad.contract, pad);
  const view = () => city.evaluate(() => ({ eye: window.player.camera.position.toArray(), target: window.player.controls.target.toArray(), drive: window.lucidGoose.navigation.drive, story: window.lucidGoose.finkWorld.sticks ?? null }));
  const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  // a story's glide wins over the sticks (titan-city.js trip): wait for the first place
  await until(() => city.evaluate(() => !window.player.world.driftEye()?.moving), 600000, 1000);
  const box = (side) => page.evaluate((s) => { const r = document.querySelector('#foaf-pad .foaf-stick-' + s).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, h: r.height }; }, side);
  async function thumb(side, dx, dy, ms) {
    const b = await box(side);
    await page.mouse.move(b.x, b.y);
    await page.mouse.down();
    await page.mouse.move(b.x + b.h * dx, b.y + b.h * dy, { steps: 4 });
    const at = await until(async () => { const v = await view(); return v.drive.host && (Math.abs(v.drive.host.l[1]) > 0.5 || Math.abs(v.drive.host.r[0]) > 0.5) && v; }, 10000, 100);
    await wait(ms);
    const held = await view();
    await page.mouse.up();
    const zero = await until(async () => { const v = await view(); return v.drive.host && !v.drive.host.l[0] && !v.drive.host.l[1] && !v.drive.host.r[0] && !v.drive.host.r[1] && !v.drive.moving && v; }, 20000, 100);
    return { at, held, zero };
  }
  const v0 = await view();
  const turn = await thumb('r', 0.45, 0, 3000);
  const v1 = await view();
  const yaw = (v) => Math.atan2(v.eye[0] - v.target[0], v.eye[2] - v.target[2]);
  check('a thumb right on the right stick reaches the city as a value and turns the view; lifting it sends zeros and the view stops',
    turn.at && turn.at.drive.host.r[0] > 0.5 && Math.abs(yaw(v1) - yaw(v0)) > 0.01 && turn.zero, { host: turn.at?.drive?.host, turned: yaw(v1) - yaw(v0), zero: !!turn.zero });
  const fwd = await thumb('l', 0, -0.45, 3000);
  const v2 = await view();
  const v2b = await (async () => { await wait(500); return view(); })();
  check('a thumb up on the left stick moves the view forward over the ground, speeding up gently (rate-limited), and it stops when lifted',
    fwd.at && fwd.at.drive.host.l[1] > 0.5 && gap(v1.eye, v2.eye) > 0 && fwd.held.drive.v.fwd > 0 && fwd.zero && gap(v2.eye, v2b.eye) < 1e-9 && fwd.at.story?.l?.[1] > 0.5,
    { host: fwd.at?.drive?.host, moved: gap(v1.eye, v2.eye), speed: fwd.held?.drive?.v, after: gap(v2.eye, v2b.eye), story: fwd.at?.story });

  // 14. a gamepad on the shell: both sticks reach the city as values (its up is +), and the on-screen pad retires;
  // unplugged, zeros, and the pad comes back
  await page.evaluate(() => {
    const gp = { index: 0, id: 'Test Pad (Standard)', connected: true, mapping: 'standard', buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0.6, 0, 0, -0.9] };
    navigator.getGamepads = () => [gp];
    const ev = new Event('gamepadconnected');
    ev.gamepad = gp;
    window.dispatchEvent(ev);
  });
  const gp = await until(async () => { const v = await view(); return v.drive.host && v.drive.host.l[0] > 0.4 && v.drive.host.r[1] > 0.8 && v; }, 15000, 100);
  const retired = await page.evaluate(() => document.getElementById('foaf-pad').hidden);
  await page.evaluate(() => { navigator.getGamepads = () => []; window.dispatchEvent(new Event('gamepaddisconnected')); });
  const gz = await until(async () => { const v = await view(); return v.drive.host && !v.drive.host.l[0] && !v.drive.host.r[1] && !v.drive.moving && v; }, 20000, 100);
  const padBack = await until(() => page.evaluate(() => !document.getElementById('foaf-pad').hidden), 5000, 100);
  check('a gamepad\'s two sticks reach the city (lx 0.6, ry 0.9: up is +), and the on-screen pad retires; unplugged, zeros, and the pad comes back', gp && retired && gz && padBack, { host: gp?.drive?.host, retired, zero: !!gz, padBack });

  // 15. closing the city tells the story, which goes on as text; the reader can have it back
  await page.evaluate((id) => FoafOS.apps.close(id), dn.id);
  const told = await until(() => runner.evaluate(() => window.__storyrunner.state.world === null), 15000, 200);
  const still = await choices(runner);
  const fullAgain = await page.evaluate(() => !document.querySelector('.foafos-window iframe[src*="storyrunner"]')?.closest('.foafos-window')?.classList.contains('foafos-with-world'));
  check('closing the city tells the story (world.closed); the story goes on as text, with its choices, and has the whole screen again', told && still.length > 0 && fullAgain, { told, still, fullAgain });
  const offer = await runner.evaluate(() => { const b = document.getElementById('world-open'); return b && !b.hidden ? b.getAttribute('aria-label') : null; });
  await runner.evaluate(() => document.getElementById('world-open')?.click());
  const back = await until(() => runner.evaluate(() => window.__storyrunner.state.world === 'drift'), 15000, 200);
  const city2 = back ? await cityOf(page) : null;
  const rebuilt = city2 && (await cityReady(city2)) && (await city2.evaluate(() => window.lucidGoose.finkWorld.story.scene));
  check(`a closed world can be opened again from the story ("${offer}"); the city comes back in the scene ${rebuilt}`, offer && back && rebuilt === 'street', { offer, back, rebuilt });

  // 16. the kept place holds the world: closing the story window closes the city; reopening resumes both
  await page.evaluate(() => document.querySelector('.foafos-window iframe[src*="storyrunner"]')?.closest('.foafos-window')?.querySelector('.foafos-window-close')?.click());
  const gone = await until(() => page.evaluate(() => ![...FoafOS.apps.nodes.values()].some((n) => n.appId === 'drift')), 15000, 200);
  await wait(1500);
  const saved = await page.evaluate(() => { const raw = (FoafOS.store.snapshot(FoafOS.snapshotNs) || {})['app:storyrunner']; try { return JSON.parse(raw); } catch { return null; } });
  check('closing the story window closes its city too, and the kept place holds the world: its tag and the lines sent, up to the street scene',
    gone && saved?.world?.tag === 'drift' && (saved.world.lines || []).some((l) => (l.tags || []).some((t) => /^scene:\s*street/.test(t))), { gone, world: saved?.world ? { tag: saved.world.tag, lines: saved.world.lines?.length } : null });
  await page.evaluate(() => FoafOS.launchApp('storyrunner'));
  const r2 = await runnerOf(page);
  const resumedSave = r2 && (await until(() => r2.evaluate(() => window.__storyrunner?.state?.resumedFromSave), 30000));
  const city3 = await cityOf(page);
  const restored = city3 && (await cityReady(city3)) && (await city3.evaluate(() => window.lucidGoose.finkWorld.story.scene));
  check('reopening the story resumes it and reopens its world; the replay puts the city back on the street', resumedSave && restored === 'street', { resumedSave, restored });

  // Not faults of the page: the headset permission in a frame; Chromium's notice when the runner's frame focuses a
  // choice; and 404s for off-site files this offline test does not serve (web fonts, a CDN), one per address
  const xr = (e) => /Permissions policy violation: xr-spatial-tracking|Blocked autofocusing on a <button> element in a cross-origin subframe/.test(e);
  let offsite = missing.filter((u) => !/^https:\/\/(goose\.test|moglob\.github\.io)\//.test(u)).length;
  const errs = errors.filter((e) => !xr(e)).filter((e) => !(/Failed to load resource: .* 404/.test(e) && offsite-- > 0));
  check('no page errors', errs.length === 0, [...errs.slice(0, 8), ...(errs.some((e) => /404/.test(e)) ? ['404: ' + missing.filter((u) => /^https:\/\/(goose\.test|moglob\.github\.io)\//.test(u)).slice(-12).join(' ')] : [])]);
} catch (e) {
  failed++;
  console.log('✖ ' + (e?.stack || e));
} finally {
  await browser.close();
}
console.log(failed ? `${failed} check(s) failed` : 'all checks passed');
process.exit(failed ? 1 : 0);
