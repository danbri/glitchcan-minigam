// The head of Ana from distance functions in #ana, with and without the legacy form flag, on the built app: node scripts/ana-head-browser.mjs
// SITE_ROOT=<dist>, CHROMIUM=<path>, CAPTURE=<folder for pictures>, SCALE=<of the picture, 0.5>, TURNS=<yaw angles from her front, -0.4,0.6,1.5>, FACE=<JSON of muscle activations>.
// The picture layer node asks for it (skin, operation form). Times are of the software GPU of this machine.
import assert from 'node:assert/strict'
import { existsSync, writeFileSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { chromium } from 'playwright'

const root = resolve(process.env.SITE_ROOT || 'dist'), origin = 'https://ana.test'
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || ['/opt/pw-browsers/chromium', '/usr/bin/chromium'].find((f) => existsSync(f)), args: ['--no-sandbox', '--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan'] })
try {
  const page = await browser.newPage({ viewport: { width: 480, height: 600 } }), errors = []
  page.setDefaultTimeout(400000)
  page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 900)) })
  await page.route('**/*', (route) => { const url = new URL(route.request().url()), path = resolve(root, decodeURIComponent(url.pathname.slice(1))); if (url.origin !== origin || !path.startsWith(root + sep) || !existsSync(path)) { errors.push('missing ' + url.pathname); return route.abort() } return route.fulfill({ path }) })
  await page.addInitScript((scale) => { let current; Object.defineProperty(window, 'player', { get: () => current, set(p) { current = p; p.scale = scale; p.paused = true; cancelAnimationFrame(p.loop) } }) }, +(process.env.SCALE || 0.5))
  await page.goto(origin + '/index.html?offscreen&renderer=webgpu#ana?do=push&view=face')
  await page.waitForFunction(() => window.ready || !document.querySelector('#error').hidden)
  assert.ok(await page.locator('#error').evaluate((e) => e.hidden), errors.join('\n'))
  await page.evaluate(() => player.stage.device.addEventListener('uncapturederror', (e) => console.error(e.error.message)))
  await page.evaluate((face) => { const r = player.world.atlas; if (face) r.ana.express(face); for (let i = 0; i < 40; i++) player.world.step(1 / 30)
    // not in a blink: go on until the upper lids (up: share closed) are as open as at any time in the last 3 s
    const lid = () => r.ana.face.head.face.eyes[0].up, seen = []; for (let i = 0; i < 90; i++) { player.world.step(1 / 30); seen.push(lid()) }
    const low = Math.min(...seen); for (let i = 0; i < 90 && lid() > low + 0.02; i++) player.world.step(1 / 30)
    window.lids = { now: lid(), least: low, all: seen.filter((_, i) => i % 6 === 0).map((v) => +v.toFixed(2)) } }, JSON.parse(process.env.FACE || 'null'))
  /** One picture from an angle; the time of the second of two equal pictures. */
  const shot = async (turn, name) => {
    const out = await page.evaluate(async (turn) => {
      const r = player.world.atlas, p = r.pose(), far = Math.hypot(...p.camera.map((v, i) => v - p.target[i])), a = r.ana.heading + turn; let ms = 0
      player.camera.position.set(p.target[0] + far * Math.cos(a), p.target[1] + 0.01, p.target[2] - far * Math.sin(a)); player.controls?.target?.set(...p.target); player.camera.lookAt(...p.target); player.camera.updateMatrixWorld()
      for (let i = 0; i < 2; i++) { const t = performance.now(); player.last = null; player.stillFrame = null; player.frame(performance.now()); await player.stage.device.queue.onSubmittedWorkDone(); while (player.stage.busy || player.stage.pending) await new Promise((r) => setTimeout(r, 5)); ms = performance.now() - t }
      const f = r.ana.face.head.face; return { ms: Math.round(ms), jaw: f && +f.jaw.open.toFixed(3), size: [player.outputCanvas.width, player.outputCanvas.height], url: player.outputCanvas.toDataURL('image/png') }
    }, turn)
    assert.deepEqual(errors, []); if (process.env.CAPTURE) writeFileSync(resolve(process.env.CAPTURE, name + '.png'), Buffer.from(out.url.split(',')[1], 'base64'))
    delete out.url; return out
  }
  const turns = (process.env.TURNS || '-0.4,0.6,1.5').split(',').map(Number), times = {}
  for (const form of ['default', 'analytic']) {
    await page.evaluate(async (on) => { const c = window.lucidGoose.compositor; c.setPart('ana', 'skin', 'light', on ? null : { front: 0.01 }); c.setPart('ana', 'skin', 'form', on ? { analytic: 1 } : null); player.last = null; player.stillFrame = null; player.frame(performance.now()); await player.world.atlas.layersReady() }, form === 'analytic')
    assert.equal(await page.evaluate(() => player.world.atlas.stats.layersError ?? null), null)
    assert.equal(await page.evaluate(() => player.world.atlas.ana.skinForm), 'analytic')
    for (const [i, t] of turns.entries()) times[form + ' ' + t] = await shot(t, form + '-' + i)
  }
  const head = await page.evaluate(() => { const { numbers, bytes } = player.world.atlas.ana.analytic; return { numbers, bytes } })
  // The number of field values of each ray, from the picture of the steps (red is steps / 64).
  await page.evaluate(async () => { const r = player.world.atlas; window.lucidGoose.compositor.setPart('ana', 'skin', 'form', null); player.last = null; player.stillFrame = null; player.frame(performance.now()); await r.layersReady(); if (r.ana.skinForm !== 'analytic') throw Error('Head changed on reset'); r.ana.analytic.look({ steps: true }); r.ana.layers.set('hair', 0) })
  await shot(turns[0], 'steps')
  head.steps = await page.evaluate(() => { const c = player.outputCanvas, d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, n = []; for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] + d[i + 2] - 255) < 3 && Math.abs(d[i + 1] - 255 + Math.abs(2 * d[i] - 255)) < 4) n.push(d[i] / 255 * 64); n.sort((a, b) => a - b); return { rays: n.length, mean: +(n.reduce((a, b) => a + b, 0) / n.length).toFixed(1), p95: Math.round(n[Math.floor(n.length * 0.95)]) } })
  console.log('Lids', JSON.stringify(await page.evaluate(() => window.lids)))
  console.log('Head', JSON.stringify({ ...head, times }))
} finally { await browser.close() }
