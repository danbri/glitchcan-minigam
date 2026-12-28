// SHIPPED=1 npm run build && node scripts/ana-live-layers.mjs dist
// Step the same 84-path reach, while switching layers through the real panel.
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
      p.scale = 0.4
      p.paused = true
      cancelAnimationFrame(p.loop)
    } })
  })
  await page.goto('https://ana.test/index.html?offscreen&renderer=webgpu#ana?do=bin&solver=paths&panel=person&layer=Muscles')
  await page.waitForFunction(() => window.ready && window.lucidGoose?.compositor, null, { timeout: 180000 })
  const result = await page.evaluate(async () => {
    const route = player.world.atlas, ana = route.ana
    const soft = await ana.layers.softly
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
    const sheet = document.getElementById('person-layers')
    const closed = sheet.hidden
    const muscles = !!ana.layers.bodyMuscles
    document.getElementById('layers').click()
    const cut = () => !!lucidGoose.compositor.person('ana').find(l => l.id === 'fat').ops.cut
    sheet.querySelector('[value="Cutaway"]').click()
    const sliced = cut()
    sheet.querySelector('[value="Fat"]').click()
    const whole = !cut()
    sheet.querySelector('.person-head button:last-child').click()
    await frame()
    await frame()
    let peak = 0
    for (let i = 0; i < 48; i++) {
      ana.advance(1 / 60)
      ana.pose({ eye: [2.5, 1.1, 0.6], rt: [0, 0, -1], up: [0, 1, 0], fw: [-1, 0, 0], f: 0.3 }, 100, 160)
      const d = await soft.gpu.read()
      for (let j = 0; j < d.length; j += 4) peak = Math.max(peak, Math.hypot(d[j], d[j + 1], d[j + 2]))
    }
    await frame()
    return { closed, muscles, sliced, whole, peak, fat: ana.nodes.drawn.fat, paths: ana.state.network.paths.length }
  })
  console.log(result)
  assert.deepEqual(errors, [])
  assert.ok(result.closed && result.muscles && result.sliced && result.whole && result.fat)
  assert.equal(result.paths, 84)
  assert.ok(result.peak > 0 && result.peak < 0.08)
} finally {
  await browser.close()
}
