// A portrait harvest on the built app. Step the world clock between WebGPU draws
// so SwiftShader's frame rate cannot change the harvest or the wind comparison.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { chromium } from 'playwright'

const root = resolve(process.env.SITE_ROOT || 'dist')
const origin = 'https://atlas.test'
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
    viewport: { width: 390, height: 760 },
    isMobile: true,
    hasTouch: true,
  })
  page.setDefaultTimeout(120000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 500))
  })
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url())
    const path = resolve(root, decodeURIComponent(url.pathname.slice(1)))
    if (url.origin !== origin || !path.startsWith(root + sep) || !existsSync(path)) {
      errors.push(url.href.slice(0, 180))
      return route.abort()
    }
    return route.fulfill({ path })
  })
  await page.addInitScript(() => {
    let current
    Object.defineProperty(window, 'player', {
      get: () => current,
      set(p) {
        current = p
        p.scale = 0.5
        p.paused = true
        cancelAnimationFrame(p.loop)
      },
    })
  })
  await page.goto(
    origin + '/' + (process.env.ENTRY || 'index.html') + '?offscreen&renderer=webgpu#orchard?time=0',
  )
  await page.waitForFunction(() => window.ready || !document.querySelector('#error').hidden)
  const check = async () => {
    const err = await page.locator('#error').evaluate((el) => (el.hidden ? null : el.textContent))
    assert.ok(!err, err)
    assert.deepEqual(errors, [])
  }
  await check()
  await page.evaluate(() => {
    player.stage.device.addEventListener('uncapturederror', (e) => console.error(e.error.message))
  })
  async function draw(seconds) {
    await page.evaluate((dt) => {
      player.world.step(dt)
      player.last = null
      player.stillFrame = null
      player.frame(performance.now())
    }, seconds)
    await page.waitForFunction(() => !player.stage.busy && !player.stage.pending)
    await check()
    return page.evaluate(() => {
      const { picking, stats } = player.world.atlas
      const apple = picking.fruit[0]
      const canvas = player.outputCanvas
      const { width, height } = canvas
      const pixels = canvas.getContext('2d').getImageData(0, 0, width, height).data
      if (width >= height || new Set(new Uint32Array(pixels.buffer)).size < 16)
        throw Error('Expected a nonempty portrait frame')
      return { ...stats, sway: Math.abs(apple.p[2] - apple.base[2]) }
    })
  }
  const start = await draw(0.5)
  assert.equal(await page.evaluate(() => player.world.renderedBy), 'webgpu')
  assert.ok(start.layer.builds > 0 && start.layer.bytes > 0)
  assert.ok(start.head > 28000 && start.eyes.length === 2)
  const grip = await draw(0.5)
  assert.equal(grip.grip, 1)
  assert.ok(grip.eyes[0].yaw > grip.eyes[1].yaw)
  const done = await draw(15)
  assert.ok(Math.abs(done.time - 16) < 1e-6)
  assert.equal(done.count, 6)
  assert.ok(done.blinks > 0 && done.grip === 0)
  assert.notDeepEqual(grip.eyes, done.eyes)
  assert.match(await page.textContent('#place'), /^6 \/ 6/)
  assert.equal(done.layer.builds, start.layer.builds)
  assert.ok(done.layer.hits > start.layer.hits)
  await page.tap('#settings')
  await page.selectOption('#atlas-view', 'basket')
  await page.tap('#settingsPanel [data-close]')
  const basket = await draw(0)
  assert.ok(page.url().includes('view=basket'))
  assert.ok(basket.layer.builds > done.layer.builds)
  if (process.env.CAPTURE)
    await page.screenshot({ path: resolve(process.env.CAPTURE, 'orchard-basket.png') })
  await page.tap('#settings')
  await page.selectOption('#atlas-view', 'portrait')
  await page.tap('#settingsPanel [data-close]')
  const face = await draw(0)
  assert.deepEqual(face.eyes, done.eyes)
  if (process.env.CAPTURE)
    await page.screenshot({ path: resolve(process.env.CAPTURE, 'orchard-portrait.png') })
  await page.tap('#fruit-again')
  assert.equal(await page.evaluate(() => player.paused), false)
  await page.tap('#fruit-wind')
  assert.equal(await page.getAttribute('#fruit-wind', 'aria-pressed'), 'true')
  const gust = await draw(0.5)
  assert.equal(gust.count, 0)
  assert.equal(gust.blinks, start.blinks)
  assert.ok(Math.abs(gust.time - start.time) < 1e-6)
  assert.ok(gust.sway > 2 * start.sway)
  await page.tap('#fruit-wind')
  assert.equal(await page.getAttribute('#fruit-wind', 'aria-pressed'), 'false')
  await check()
  console.log('Orchard portrait', { picked: done.count, ...basket.layer, sway: [start.sway, gust.sway] })
} finally {
  await browser.close()
}
