// Pictures of Ana in a place, with a fixed clock: node scripts/ana-place-shots.mjs <app folder> <out folder> <width x height @ dpr> '<name>|<hash>|<seconds>|<yaw,pitch,distance to the hand>|<apple of the crop, 0 to 5>' ...
// Software WebGPU: the picture is that of the app, the time is not. One browser at a time on a shared computer.
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { createRequire } from 'node:module'
const { chromium } = createRequire('/tmp/claude-0/s/088318727467/scratchpad/ana-pub/lucidleangoose/package.json')('playwright')
// NET=<file>: this network in place of the one of do=pick.
const [folder, out, size, ...shots] = process.argv.slice(2), root = resolve(folder), [, w, h, dpr = 1] = size.match(/(\d+)x(\d+)(?:@([\d.]+))?/).map(Number); mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ executablePath: ['/opt/pw-browsers/chromium', '/usr/bin/chromium'].find((f) => existsSync(f)), args: ['--no-sandbox', '--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan'] })
try {
  for (const shot of shots) {
    const [name, hash, until = '1', turn = '', start = ''] = shot.split('|'), page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, isMobile: w < 700, hasTouch: w < 700 }), errors = []
    page.setDefaultTimeout(300000); page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 600)))
    await page.route('**/*', (r) => { const u = new URL(r.request().url()), p = resolve(root, decodeURIComponent(u.pathname.slice(1))); if (process.env.NET && /orchard-policy/.test(p)) return r.fulfill({ body: readFileSync(process.env.NET), contentType: 'application/octet-stream' }); return p.startsWith(root + sep) && existsSync(p) ? r.fulfill({ path: p }) : (errors.push('no file ' + u.pathname), r.abort()) })
    await page.addInitScript(() => { let c; Object.defineProperty(window, 'player', { get: () => c, set(p) { c = p; p.scale = 1; p.paused = true; cancelAnimationFrame(p.loop) } }) })
    await page.goto('http://localhost:1/index.html?offscreen&renderer=webgpu' + hash); await page.waitForFunction(() => window.ready || !document.querySelector('#error').hidden)
    await page.evaluate(() => player.stage?.device.addEventListener('uncapturederror', (e) => console.error(e.error.message)))
    const draw = (step) => page.evaluate(async (dt) => { player.world.step(dt); player.last = null; player.stillFrame = null; player.frame(performance.now()); while (player.stage.busy || player.stage.pending) await new Promise((r) => setTimeout(r, 4)); await player.stage.device.queue.onSubmittedWorkDone(); await player.world.atlas.layersReady?.() }, step)
    const fault = await page.evaluate(() => (document.querySelector('#error').hidden ? '' : document.querySelector('#error').textContent)); if (fault) { console.log(name, 'NOT', fault, errors.join(' | ').slice(0, 1500)); await page.close(); continue }
    if (start) await page.evaluate((k) => player.world.atlas.ana.state.start(k), +start)
    if (process.env.HIDE) await page.addStyleTag({ content: 'body *{visibility:hidden!important} canvas{visibility:visible!important}' })
    if (process.env.EXPRESS) await page.evaluate((x) => player.world.atlas.ana.express(x), JSON.parse(process.env.EXPRESS)); let at = 0; await draw(1 / 60)
    for (const [i, t] of until.split(',').map(Number).entries()) {
      await page.evaluate((n) => { for (let i = 0; i < n; i++) player.world.step(1 / 30) }, Math.max(0, Math.round((t - at) * 30))); at = t; await draw(1 / 60); await draw(1 / 60)
      // The camera round her: yaw 0 is in front of her, 1.57 at her right side (rad). With a distance (m) it looks at her right hand.
      // turn: yaw, pitch (rad, from the front of her head), distance (m) to the middle between the eyes; several with /
      for (const [n, one] of (turn ? turn.split('/') : []).entries()) { await page.evaluate(([yaw, pitch, r]) => { const at = (x, y, z) => player.world.atlas.ana.point(16, [x, y, z]), o = at(0, 0, 0), ax = [at(1, 0, 0), at(0, 1, 0), at(0, 0, 1)].map((v) => v.map((q, k) => q - o[k])), e = player.world.atlas.ana.eyesAt(), d = [Math.cos(pitch) * Math.cos(yaw), Math.sin(pitch), Math.cos(pitch) * Math.sin(yaw)]; player.controls.target.set(...e); player.camera.position.set(...[0, 1, 2].map((k) => e[k] + r * (ax[0][k] * d[0] + ax[1][k] * d[1] + ax[2][k] * d[2]))); player.camera.near = 0.02; player.camera.updateProjectionMatrix(); player.camera.lookAt(...e) }, one.split(',').map(Number)); await draw(1 / 60); await page.screenshot({ path: `${out}/${name}-${i}-${n}.png` }) }
      if (!turn) await page.screenshot({ path: `${out}/${name}${until.includes(',') ? '-' + i : ''}.png` })
    }
    console.log(name, await page.evaluate(() => JSON.stringify([document.querySelector('#error').textContent, document.querySelector('#place')?.textContent, player.world.atlas?.stats])), errors.slice(0, 5).join(' | ')); await page.close()
  }
} finally { await browser.close() }
