// Exercise the actual app, with one WebGPU device across world switches.
// Optional routes, e.g. node scripts/atlas-player-browser.mjs 'thames?view=pier' dragon
import { chromium } from 'playwright'
import { resolve, sep } from 'node:path'
import { existsSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const root = resolve(process.env.SITE_ROOT || 'dist'),
  entry = process.env.ENTRY || 'index.html'
const slugs = process.argv.slice(2)
if (!slugs.length)
  slugs.push(
    'thames',
    'thames?view=pier&light=day',
    'orchid',
    'orchid?view=ana',
    'atlas?view=cave',
    'atlas?view=orbit',
    'dragon',
  )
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
    viewport: { width: +process.env.W || 600, height: +process.env.H || 370 },
  })
  page.setDefaultTimeout(120000)
  const errors = []
  page.on('pageerror', (err) => {
    console.error(err.message)
    errors.push(err.message)
  })
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      console.error(msg.text().slice(0, 480))
      errors.push(msg.text())
    }
  })
  const base = 'https://atlas.test/' + entry
  await page.route('**/*', (r) => {
    if (
      !r.request().url().startsWith('https://atlas.test/') ||
      (process.env.OFFLINE && !r.request().isNavigationRequest())
    ) {
      errors.push('Unexpected request ' + r.request().url().slice(0, 140))
      return r.abort()
    }
    const path = resolve(root, decodeURIComponent(new URL(r.request().url()).pathname.slice(1)))
    if (!path.startsWith(root + sep) || !existsSync(path)) {
      console.error('Missing asset', path)
      return r.abort()
    }
    return r.fulfill({ path })
  })
  await page.addInitScript(() => {
    let current
    // A streaming city keeps submitting frames even when paused. Stop at the
    // offscreen presentation boundary so that mode checks inspect the frame
    // they requested, and resume on each new request.
    const put = CanvasRenderingContext2D.prototype.putImageData
    CanvasRenderingContext2D.prototype.putImageData = function (...args) {
      const ret = put.apply(this, args)
      if (
        window.ready &&
        current?.world?.stream &&
        current.world !== window.previous &&
        current.outputCanvas === this.canvas &&
        !current.suspended
      ) {
        current.suspended = true
        window.streamHeld = true
      }
      return ret
    }
    window.resumeStream = () => {
      if (!window.streamHeld) return
      current.suspended = false
      window.streamHeld = false
    }
    window.devices = 0
    const request = GPUAdapter.prototype.requestDevice
    GPUAdapter.prototype.requestDevice = async function (...options) {
      window.devices++
      const d = await request.apply(this, options)
      d.addEventListener('uncapturederror', (e) => console.error(e.error.message))
      return d
    }
    Object.defineProperty(window, 'player', {
      get: () => current,
      set(p) {
        current = p
        p.scale = 1
        p.paused = true
      },
    })
  })
  const check = async () => {
    const err = await page.locator('#error').evaluate((e) => (e.hidden ? null : e.textContent))
    assert.ok(!err, err)
    assert.equal(errors.length, 0)
    assert.equal(await page.evaluate(() => window.devices), 1)
  }
  const mode = async (m) => {
    await page.locator('#atlas-mode').evaluate((e, name) => {
      window.resumeStream()
      e.value = name
      e.dispatchEvent(new Event('change'))
    }, m)
    await page.waitForFunction(
      (name) =>
        (lucidGoose.atlas.stats.mode === name && !player.stage.busy && !player.stage.pending) ||
        !document.querySelector('#error').hidden,
      m,
    )
    await check()
  }
  for (const [i, slug] of slugs.entries()) {
    console.log('Opening', slug)
    if (i === 0) await page.goto(base + '?offscreen&renderer=webgpu#' + slug)
    else
      await page.evaluate((s) => {
        window.resumeStream()
        window.previous = player.world
        location.hash = s
      }, slug)
    await page.waitForFunction(
      () =>
        !document.querySelector('#error')?.hidden ||
        (window.ready &&
          player.world !== window.previous &&
          player.world.renderedBy === 'webgpu' &&
          !player.stage.busy &&
          !player.stage.pending),
    )
    await check()
    const read = async (suffix) => {
      const data = await page.evaluate(() => player.outputCanvas.toDataURL())
      if (process.env.CAPTURE)
        writeFileSync(
          resolve(process.env.CAPTURE, slug.replace(/[^a-z0-9]/gi, '-') + suffix + '.png'),
          Buffer.from(data.split(',')[1], 'base64'),
        )
      return data
    }
    const image = await read('')
    const { captures } = await page.evaluate(() => lucidGoose.atlas.stats)
    const pick = await page.evaluate(async () => {
      for (const uv of [
        [0.5, 0.5],
        [0.5, 0.68],
        [0.42, 0.45],
        [0.66, 0.72],
        [0.42, 0.84],
        [0.33, 0.4],
      ]) {
        const hit = await lucidGoose.atlas.probe(...uv)
        if (hit) return hit
      }
    })
    console.log(slug, 'point', pick?.point, 'bytes', image.length)
    if (slug === 'atlas?view=orbit') {
      const [x, y, z] = pick.point
      const error = Math.abs(Math.hypot(x, y + 2575000, z) - 2575000)
      console.log('Orbit radius error (m)', error)
      assert.ok(error < 6)
    }
    if (slug === 'thames') {
      const [water, level] = await page.evaluate(async () => [
        await lucidGoose.atlas.probe(0.5, 0.85),
        player.world.atlas.stats.level,
      ])
      console.log('Water plane error (m)', Math.abs(water.point[1] - level))
      assert.ok(Math.abs(water.point[1] - level) < 0.001)
    }
    if (!process.env.SMOKE) assert.ok(pick?.point.every(Number.isFinite), slug + ' has no depth samples')
    if (!process.env.SMOKE) {
      await mode('points')
      const a = await read('-points')
      const before = await page.evaluate(() => {
        window.resumeStream()
        const c = player.controls
        player.camera.position.sub(c.target).applyAxisAngle(player.camera.up, 0.1).add(c.target)
        c.update()
        player.stillFrame = null
        return lucidGoose.atlas.stats.reused
      })
      await page.waitForFunction(
        (n) => lucidGoose.atlas.stats.reused > n && !player.stage.pending,
        before,
      )
      const b = await read('-turn')
      assert.notEqual(a === b, true, slug + ' clouds should move')
      assert.equal(await page.evaluate(() => lucidGoose.atlas.stats.captures), captures)
      await mode('depth')
      assert.notEqual(image === (await read('-depth')), true)
      await mode('live')
      await check()
    }
  }
  console.log('Atlas visits passed', slugs.length)
} finally {
  await browser.close()
}
