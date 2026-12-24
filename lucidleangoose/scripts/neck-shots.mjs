// Pictures of the neck of Ana with the head from distance functions, underwear on, the frame ends at the collar bones: node scripts/neck-shots.mjs <app folder> <out folder> [yaw,pitch ...]
// yaw in rad: 0 in front of her, 1.57 at her right side; she turns her head to the viewer, so a view from the side also tests a turned head. FORM=0: the mesh head. MIX=one-sided-smile.100: an expression. SIZE=960x1000: size of the page. Software WebGPU, one page, view after view.
import { existsSync, mkdirSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { chromium } from 'playwright'
const [folder, out, ...views] = process.argv.slice(2), root = resolve(folder), form = process.env.FORM !== '0', [W, H] = (process.env.SIZE ?? '480x400').split('x').map(Number); mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ executablePath: ['/opt/pw-browsers/chromium', '/usr/bin/chromium'].find((f) => existsSync(f)), args: ['--no-sandbox', '--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan'] })
try {
  const errors = [], started = Date.now(), page = await browser.newPage({ viewport: { width: W, height: H } }); page.setDefaultTimeout(170000)
  page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 400)))
  await page.route('**/*', (r) => { const p = resolve(root, decodeURIComponent(new URL(r.request().url()).pathname.slice(1))); return p.startsWith(root + sep) && existsSync(p) ? r.fulfill({ path: p }) : r.abort() })
  await page.addInitScript(() => { let c; Object.defineProperty(window, 'player', { get: () => c, set(p) { c = p; p.scale = 1; p.paused = true; cancelAnimationFrame(p.loop) } }) })
  await page.goto('https://neck.test/index.html?offscreen&renderer=webgpu#ana?do=push&view=face' + (process.env.MIX ? '&mix=' + process.env.MIX : '')); await page.waitForFunction(() => window.ready && window.lucidGoose?.compositor)
  await page.evaluate((form) => { player.stage?.device.addEventListener('uncapturederror', (e) => console.error(e.error.message)); const c = lucidGoose.compositor; c.setPart('ana', 'shirt', 'show', { clear: 0 }); if (form) c.setPart('ana', 'skin', 'form', { analytic: 1 }) }, form)
  const draw = (dt) => page.evaluate(async (dt) => { player.world.step(dt); player.last = null; player.stillFrame = null; player.frame(performance.now()); while (player.stage.busy || player.stage.pending) await new Promise((r) => setTimeout(r, 4)); await player.stage.device.queue.onSubmittedWorkDone(); await player.world.atlas.layersReady?.() }, dt)
  const aim = ([yaw, pitch]) => page.evaluate(([yaw, pitch, DOWN, FAR]) => { const at = (x, y, z) => player.world.atlas.ana.point(16, [x, y, z]), o = at(0, 0, 0), ax = [at(1, 0, 0), at(0, 1, 0), at(0, 0, 1)].map((v) => v.map((q, k) => q - o[k])), e = player.world.atlas.ana.eyesAt(); e[1] -= DOWN; const d = [Math.cos(pitch) * Math.cos(yaw), Math.sin(pitch), Math.cos(pitch) * Math.sin(yaw)], h = Math.hypot(ax[0][0], ax[0][2]), f = [ax[0][0] / h, ax[0][2] / h], w = [f[0] * d[0] - f[1] * d[2], d[1], f[1] * d[0] + f[0] * d[2]]
    player.controls.target.set(...e); player.camera.position.set(...e.map((v, k) => v + FAR * w[k])); player.camera.lookAt(...e); player.camera.updateMatrixWorld() }, [yaw, pitch, +(process.env.DOWN ?? 0.13), +(process.env.FAR ?? 0.55)]) // DOWN: from the eyes to the middle of the picture, FAR: distance, m
  await draw(1 / 60); console.log('first picture', Date.now() - started, 'ms'); await page.waitForFunction(() => player.world.atlas.ana.nodes.drawn.skin || !player.world.atlas.ana.nodes.bodied).catch(() => errors.push('no skin'))
  await page.addStyleTag({ content: 'body *{visibility:hidden!important} canvas{visibility:visible!important}' })
  for (const view of views) {
    const at = view.split(',').map(Number); await aim(at); await draw(1 / 60); await page.evaluate(() => { for (let i = 0; i < 60; i++) player.world.step(1 / 30) }); await aim(at); await draw(1 / 60)
    await page.screenshot({ path: `${out}/neck_${view.replace(',', '_')}.png`, clip: { x: W / 12, y: 0, width: W / 1.2, height: 0.775 * H } })
    console.log(view, Date.now() - started, 'ms', JSON.stringify(await page.evaluate(() => player.world.atlas.ana.nodes.drawn)), errors.splice(0, 3).join(' | ') || 'no errors')
  }
} finally { await browser.close() }
