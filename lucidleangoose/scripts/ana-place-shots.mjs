// Pictures of Ana in a place, with a fixed clock: node scripts/ana-place-shots.mjs <app folder> <out folder> <width x height @ dpr> '<name>|<hash>|<seconds>|<yaw,pitch,distance to the hand>|<apple of the crop, 0 to 5>' ...
// Software WebGPU: the picture is that of the app, the time is not. One browser at a time on a shared computer.
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { chromium } from 'playwright'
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
    let at = 0; await draw(1 / 60)
    for (const [i, t] of until.split(',').map(Number).entries()) {
      await page.evaluate((n) => { for (let i = 0; i < n; i++) player.world.step(1 / 30) }, Math.max(0, Math.round((t - at) * 30))); at = t; await draw(1 / 60); await draw(1 / 60)
      // The camera round her: yaw 0 is in front of her, 1.57 at her right side (rad). With a distance (m) it looks at her right hand.
      if (turn) { await page.evaluate(([yaw, pitch = 0.08, near = 0]) => { const c = player.camera.position, t = player.controls.target; if (near) { const h = player.world.atlas.ana.point(4, [0.02, -0.09, 0]); t.set(...h) } const r = near || c.distanceTo(t); c.set(t.x + r * Math.cos(pitch) * Math.cos(yaw), t.y + r * Math.sin(pitch), t.z + r * Math.cos(pitch) * Math.sin(yaw)); player.controls.update?.() }, turn.split(',').map(Number)); await draw(1 / 60) }
      for (let k = 0; k < 9 && (await page.evaluate(() => player.world.atlas.stats?.place?.pending)); k++) await draw(0) // the full picture of the scenery
      await page.screenshot({ path: `${out}/${name}${until.includes(',') ? '-' + i : ''}.png` })
    }
    console.log(name, await page.evaluate(() => JSON.stringify([document.querySelector('#error').textContent, document.querySelector('#place')?.textContent, player.world.atlas?.stats])), errors.slice(0, 5).join(' | ')); await page.close()
  }
} finally { await browser.close() }
