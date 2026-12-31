// SHIPPED=1 npm run build && node scripts/ana-live-layers.mjs dist
// Step the same 84-path reach, checking visible inertia on the dressed body.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { chromium } from 'playwright'

const root = resolve(process.argv[2] || 'dist')
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan'],
})
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.route('**/*', route => {
    const file = resolve(root, new URL(route.request().url()).pathname.slice(1))
    return file.startsWith(root + sep) && existsSync(file) ? route.fulfill({ path: file }) : route.abort()
  })
  await page.addInitScript(() => {
    let current
    Object.defineProperty(window, 'player', { get: () => current, set(p) {
      current = p
      p.scale = 1
      p.paused = true
      cancelAnimationFrame(p.loop)
    } })
  })
  await page.goto('https://ana.test/index.html?offscreen&renderer=webgpu#ana?do=bin&solver=paths')
  await page.waitForFunction(() => window.ready && window.lucidGoose?.compositor, null, { timeout: 180000 })
  const result = await page.evaluate(async () => {
    const route = player.world.atlas, ana = route.ana
    const soft = await ana.layers.softly
    const step = soft.gpu.step.bind(soft.gpu)
    let recruitment = 0
    soft.gpu.step = (dt, palette, options) => {
      if (dt > 0 && options.work) recruitment = Math.max(recruitment, ...options.work)
      return step(dt, palette, options)
    }
    async function frame() {
      player.last = null
      player.stillFrame = null
      player.frame(performance.now())
      while (player.stage.busy || player.stage.pending) await new Promise(r => setTimeout(r, 10))
      await player.stage.device.queue.onSubmittedWorkDone()
      await route.layersReady()
      if (route.stats.layersError) throw Error(route.stats.layersError)
    }
    await frame()
    const closed = document.getElementById('person-layers').hidden
    const split = !!document.querySelector('.person-quick [value="Cutaway"]')
    const dressed = () => lucidGoose.compositor.person('ana')
      .filter(l => ['skin', 'shirt', 'trousers'].includes(l.id) && l.clear === 1).length === 3
    const start = dressed()
    let peak = 0
    for (let i = 0; i < 48; i++) {
      player.world.step(1 / 60)
      ana.pose({ eye: [2.5, 1.1, 0.6], rt: [0, 0, -1], up: [0, 1, 0], fw: [-1, 0, 0], f: 0.3 }, 100, 160)
      if (i % 4 !== 3) continue
      const d = await soft.gpu.read()
      for (let j = 0; j < d.length; j += 4) peak = Math.max(peak, Math.hypot(d[j], d[j + 1], d[j + 2]))
    }
    // Compare the same dressed pose with and without simulated tissue lag.
    // This test only changes the render buffer, never the actor's state.
    const c = player.outputCanvas
    const pixels = () => c.getContext('2d').getImageData(0, 0, c.width, c.height).data
    const difference = (a, b) => {
      let n = 0
      for (let i = 0; i < a.length; i += 4) {
        if (Math.abs(a[i]-b[i]) + Math.abs(a[i+1]-b[i+1]) + Math.abs(a[i+2]-b[i+2]) > 12) n++
      }
      return n
    }
    const render = async displacement => {
      player.stage.device.queue.writeBuffer(soft.gpu.way, 0, displacement)
      soft.gpu.again()
      await frame()
      return pixels()
    }
    const d = await soft.gpu.read()
    const rigid = await render(d.map((x,i) => i % 4 === 3 ? x : 0))
    await frame()
    const still = difference(rigid, pixels())
    const moved = difference(rigid, await render(d))
    return { closed, split, recruitment, dressed: start && dressed(), peak, still, moved, paths: ana.state.network.paths.length }
  })
  console.log(result)
  if (process.env.CAPTURE) {
    await page.addStyleTag({ content: 'body *{visibility:hidden!important} canvas{visibility:visible!important}' })
    await page.screenshot({ path: process.env.CAPTURE })
  }
  assert.deepEqual(errors, [])
  assert.ok(result.closed && !result.split && result.dressed)
  assert.equal(result.paths, 84)
  assert.ok(result.recruitment > 0 && result.recruitment <= 1)
  assert.ok(result.peak > 0 && result.peak < 0.08)
  assert.ok(result.moved > result.still)
} finally {
  await browser.close()
}
