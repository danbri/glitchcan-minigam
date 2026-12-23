// The body in a plain suit in #ana, on the built app, with its cost: node scripts/ana-suit-browser.mjs
// SITE_ROOT=<dist>, CHROMIUM=<path>, CAPTURE=<folder for pictures>, TURNS=<yaw angles from her front, 0.5>, ONLY=<names of the cases>, SCALE=<of the picture, 1>, HEAD=1: with the head from distance functions.
// The suit shows when no layer of the inside shows, so muscles and bones are away here. Each case is drawn with the suit and without it; the difference is the cost. Numbers are ms of CPU time of the software GPU, the second lowest of four pictures.
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { chromium } from 'playwright'

const CASES = { dressed: [], shirt: ['shirt'], all: ['shirt', 'trousers', 'belt', 'shoes'], shirt50: ['shirt=.5'], shirt80: ['shirt=.8'], skin: ['skin'], noskin: ['skin', 'shirt', 'trousers', 'shoes'] } // name=share that stays
// CPU time of the GPU process of this browser, ms (the software GPU runs there): less noise than the clock when other programs run.
const gpu = () => { for (const p of readdirSync('/proc')) try { const line = readFileSync(`/proc/${p}/cmdline`, 'latin1'); if (line.includes('--type=gpu-process') && line.includes(mark)) { const f = readFileSync(`/proc/${p}/stat`, 'latin1').split(') ')[1].split(' '); return 10 * (+f[11] + +f[12]) } } catch { /* the process ended */ } return NaN }
const mark = 'suit-' + process.pid, root = resolve(process.env.SITE_ROOT || 'dist'), origin = 'https://ana.test'
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || ['/opt/pw-browsers/chromium', '/usr/bin/chromium'].find((f) => existsSync(f)), args: ['--no-sandbox', '--gpu-startup-dialog-off=' + mark, '--user-agent=' + mark, '--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan'] })
try {
  const page = await browser.newPage({ viewport: { width: 480, height: 720 } }), errors = []
  page.setDefaultTimeout(600000)
  page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 900)) })
  await page.route('**/*', (route) => { const url = new URL(route.request().url()), path = resolve(root, decodeURIComponent(url.pathname.slice(1))); if (url.origin !== origin || !path.startsWith(root + sep) || !existsSync(path)) { errors.push('missing ' + url.pathname); return route.abort() } return route.fulfill({ path }) })
  await page.addInitScript((scale) => { let current; Object.defineProperty(window, 'player', { get: () => current, set(p) { current = p; p.scale = scale; p.paused = true; cancelAnimationFrame(p.loop) } }) }, +(process.env.SCALE || 1))
  await page.goto(origin + '/index.html?offscreen&renderer=webgpu#ana?do=push&view=body')
  await page.waitForFunction(() => window.ready || !document.querySelector('#error').hidden)
  assert.ok(await page.locator('#error').evaluate((e) => e.hidden), errors.join('\n'))
  await page.evaluate(() => { player.stage.device.addEventListener('uncapturederror', (e) => console.error(e.error.message)); for (let i = 0; i < 60; i++) player.world.step(1 / 30) })
  const set = (away, suit) => page.evaluate(async ([away, suit]) => { const c = window.lucidGoose.compositor; for (const k of ['shirt', 'trousers', 'belt', 'shoes', 'skin']) { const x = away.find((a) => a.split('=')[0] === k); c.setPart('ana', k, 'show', x ? { clear: +(x.split('=')[1] ?? 0) } : null) }; for (const k of ['muscles', 'sinew', 'bones', 'joints']) c.setPart('ana', k, 'show', { clear: 0 }); c.setPart('ana', 'form', 'show', suit ? null : { clear: 0 }); player.last = null; player.stillFrame = null; player.frame(performance.now()); await player.world.atlas.layersReady(); return player.world.atlas.stats.layersError ?? null }, [away, suit])
  if (process.env.HEAD) await page.evaluate(() => window.lucidGoose.compositor.setPart('ana', 'skin', 'form', { analytic: 1 }))
  const shot = async (turn, name) => {
    await page.evaluate((turn) => {
      const r = player.world.atlas, p = r.pose(), far = Math.hypot(...p.camera.map((v, i) => v - p.target[i])), a = r.ana.heading + turn
      player.camera.position.set(p.target[0] + far * Math.cos(a), p.target[1] + 0.1, p.target[2] - far * Math.sin(a)); player.controls?.target?.set(...p.target); player.camera.lookAt(...p.target); player.camera.updateMatrixWorld()
    }, turn)
    const frame = () => page.evaluate(async () => { player.last = null; player.stillFrame = null; player.frame(performance.now()); await player.stage.device.queue.onSubmittedWorkDone(); while (player.stage.busy || player.stage.pending) await new Promise((r) => setTimeout(r, 5)) })
    await frame(); const all = []; for (let i = 0; i < 4; i++) { const t = gpu(); await frame(); all.push(gpu() - t) }
    assert.deepEqual(errors, []); if (process.env.CAPTURE && name) writeFileSync(resolve(process.env.CAPTURE, name + '.png'), Buffer.from((await page.evaluate(() => player.outputCanvas.toDataURL('image/png'))).split(',')[1], 'base64'))
    return all.sort((x, y) => x - y)[1]
  }
  for (const n of process.env.ONLY?.split(',') ?? ['dressed', 'shirt', 'all']) for (const [i, turn] of (process.env.TURNS || '0.5').split(',').map(Number).entries()) {
    assert.equal(await set(CASES[n], false), null); const without = await shot(turn, null); assert.equal(await set(CASES[n], true), null); const ms = await shot(turn, 'suit-' + n + '-' + i)
    console.log(n, 'turn', turn, JSON.stringify({ without, with: ms, more: Math.round((100 * (ms - without)) / without) + ' %' }))
  }
} finally { await browser.close() }
