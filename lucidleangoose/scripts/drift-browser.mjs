// Run after npm run build with node scripts/drift-browser.mjs.
// Optional SITE_ROOT points at a packaged site and CHROMIUM overrides the executable.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const root = resolve(process.env.SITE_ROOT || fileURLToPath(new URL('../dist', import.meta.url)))
assert.ok(existsSync(resolve(root, 'index.html')), 'Build dist before testing Drift Harbour')
const origin = 'https://lg.test'
// Step the real world at a fixed interval independently of SwiftShader readback.
// Each call to draw still goes through the normal player, camera and GPU queue.
function instrument() {
  window.submissions = 0
  const submit = GPUQueue.prototype.submit
  GPUQueue.prototype.submit = function (commands) {
    submit.call(this, commands)
    window.submissions++
  }
  let current
  Object.defineProperty(window, 'player', {
    get: () => current,
    set(player) {
      current = player
      const frame = player.frame.bind(player)
      player.frame = () => {}
      window.draw = () => {
        player.stillFrame = player.last = null
        frame(performance.now())
      }
    },
  })
}

function readFrame() {
  const canvas = player.outputCanvas
  const box = canvas.getBoundingClientRect()
  if (!box.width || !box.height || !canvas.checkVisibility({ opacityProperty: true }))
    throw Error('Hidden presentation canvas')
  const sample = document.createElement('canvas')
  sample.width = 96
  sample.height = 128
  const ctx = sample.getContext('2d')
  ctx.drawImage(canvas, 0, 0, 96, 128)
  const pixels = new Uint32Array(ctx.getImageData(0, 0, 96, 128).data.buffer)
  return {
    colors: new Set(pixels).size,
    hash: pixels.reduce((h, p) => Math.imul(h ^ p, 16777619), 2166136261),
  }
}

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: [
    '--enable-unsafe-webgpu',
    '--enable-unsafe-swiftshader',
    '--use-angle=swiftshader',
    '--use-vulkan=swiftshader',
    '--enable-features=Vulkan',
  ],
})
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 664 },
    deviceScaleFactor: 2,
    hasTouch: true,
    isMobile: true,
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 1200))
  })
  await page.route('**/*', (r) => {
    const url = new URL(r.request().url())
    const file = resolve(root, decodeURIComponent(url.pathname.slice(1)) || 'index.html')
    if (url.origin !== origin || !file.startsWith(root + sep) || !existsSync(file)) return r.abort()
    return r.fulfill({ path: file })
  })
  await page.addInitScript(instrument)

  async function verify() {
    assert.deepEqual(errors, [])
    assert.ok(await page.isHidden('#error'), await page.textContent('#error'))
    assert.ok(await page.isHidden('#spar-error'), await page.textContent('#spar-error'))
  }
  async function draw() {
    await verify()
    const before = await page.evaluate(() => {
      const count = window.submissions
      window.draw()
      return count
    })
    await page.waitForFunction(() => !player.stage.busy, null, { timeout: 90000 })
    await verify()
    assert.ok(await page.evaluate((n) => window.submissions > n, before), 'No WebGPU submission')
    const frame = await page.evaluate(readFrame)
    assert.ok(frame.colors > 64, 'Empty harbour frame')
    return frame.hash
  }
  async function ready() {
    await page.waitForFunction(() => window.ready, null, { timeout: 90000 })
    await page.evaluate(() => {
      player.quality.scale = 0.52
      player.resize()
    })
    await draw()
    assert.ok(await page.isHidden('#loading'))
    assert.ok(
      await page.evaluate(() =>
        Array.from(document.querySelectorAll('#worlds img')).every((i) => i.naturalWidth),
      ),
    )
  }
  const port = 'drift/130/-141'
  const address = () => page.evaluate(() => player.world.drift.selected.id)
  await page.goto(origin + '/?offscreen&quality=lite#drift')
  await ready()
  assert.equal(await address(), port)
  await page.tap('#drift-edit')
  await page.fill('#drift-height', '62')
  await page.press('#drift-height', 'Enter')
  await page.locator('#drift-height').blur()
  assert.equal(await page.evaluate(() => player.world.drift.selected.h), 62)
  assert.equal(await page.textContent('#drift-save'), 'Saved locally')
  const before = await draw()
  await page.tap('#drift-trace')
  assert.ok(await page.isVisible('#drift-legend'))
  assert.notEqual(before, await draw(), 'Trace view should shade the actual city hits')
  await page.tap('#drift-trace')
  // Select a different building, then tap the centre tower through the actual
  // camera view. The GPU returns an absolute cell ID, not its ring-buffer slot.
  await page.evaluate(() => player.world.drift.select(133, -138))
  assert.notEqual(await address(), port)
  await page.touchscreen.tap(195, 220)
  await draw()
  await page.waitForFunction((id) => player.world.drift.selected?.id === id, port)
  console.log('Touch and WebGPU picking passed')
  async function fly() {
    await page.tap('#drift-fly')
    const result = await page.evaluate(() => {
      const { world, camera, controls } = player
      const d = world.drift
      const old = [...d.cells.cells.keys()]
      if (!d.flying) throw Error('Flight did not start')
      let frames = 0
      while (d.flying && frames++ < 120) {
        world.step(0.1)
        controls.update()
        d.update(camera, controls, 0.1)
        if (d.cells.cells.size !== 1024) throw Error('Unbounded cache')
      }
      return {
        id: d.selected.id,
        overlap: old.filter((id) => d.cells.cells.has(id)).length,
        evicted: d.cells.stats.evicted,
      }
    })
    assert.equal(result.overlap, 0)
    assert.ok(result.evicted >= 1024)
    assert.notEqual(before, await draw())
    return result.id
  }
  assert.equal(await fly(), 'drift/74/-94')
  assert.equal(await fly(), port)
  assert.equal(await page.evaluate(() => player.world.drift.selected.h), 62)
  console.log('Both flights, full eviction and tower restoration passed')
  await page.reload()
  await ready()
  assert.equal(await page.evaluate(() => player.world.drift.selected.h), 62)
  // Same sky, same instant, identical camera. Compare native WebGPU output
  // with each representation on its own, both behind and in front of the tower.
  await page.evaluate(() => {
    player.paused = true
    player.scale = 0.38
    player.resize()
    player.world.objects.get('surveyFlight').visible = false
    player.camera.position.x = player.controls.target.x
    player.controls.update()
    window.shipParts = ['Shuttles', 'Flight surfaces', 'Engine trails']
  })
  async function pixels(t, part) {
    await page.evaluate(
      ([t, part]) => {
        player.world.drift.traffic.pose(t)
        for (let i = 0; i < 3; i++) player.world.show(shipParts[i], part === i)
      },
      [t, part],
    )
    await draw()
    return page.evaluate((save) => {
      const c = player.outputCanvas
      const rgb = new Uint32Array(c.getContext('2d').getImageData(0, 0, c.width, c.height).data.buffer)
      if (save) {
        window.empty = rgb
        return 0
      }
      let count = 0
      // The main view occupies the top of this fixed portrait frame. Exclude
      // its water reflection, which uses a second camera and a distinct pose.
      for (let i = 0; i < Math.floor(rgb.length * 0.58); i++) if (rgb[i] !== empty[i]) count++
      return count
    }, part === -1)
  }
  await pixels(0, -1)
  for (let i = 0; i < 3; i++) {
    const behind = await pixels(0, i),
      front = await pixels(8, i)
    console.log(['SDF', 'Mesh', 'Splats'][i], { behind, front })
    assert.equal(behind, 0)
    assert.ok(front > 0)
  }
  await page.tap('#drift-edit')
  await page.tap('#drift-restore')
  assert.equal(await page.evaluate(() => player.world.drift.cells.edits.size), 0)
  await verify()
  console.log('Shared depth, persistence across reload, and reset passed')
} finally {
  await browser.close()
}
