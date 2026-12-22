// Compare held Atlas views against a fresh render on one SwiftShader device.
// SITE_ROOT=app node scripts/atlas-replay-browser.mjs 'thames?view=pier&light=day' 'titancity?place=market_1' orchard
// JSON lines on stdout. CAPTURE=<existing directory> also saves each frame.
// See skills/planet-splats/SKILL.md.
import assert from 'node:assert/strict'
import { existsSync, writeFileSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { chromium } from 'playwright'

const root = resolve(process.env.SITE_ROOT || 'dist')
const entry = process.env.ENTRY || 'index.html'
const slugs = process.argv.slice(2).map((s) => s.replace(/^#/, ''))
if (!slugs.length) slugs.push('thames?view=pier&light=day', 'titancity?place=market_1')
const viewport = { width: +process.env.W || 320, height: +process.env.H || 198 }
const origin = 'https://atlas.test'

function instrument() {
  const bench = (window.replayBench = { devices: 0, presented: 0 })
  const request = GPUAdapter.prototype.requestDevice
  GPUAdapter.prototype.requestDevice = async function (...args) {
    const device = await request.apply(this, args)
    bench.devices++
    bench.device = device
    device.addEventListener('uncapturederror', (e) => console.error(e.error.message))
    device.lost.then((info) => console.error('Device lost', info.message))
    return device
  }
  let current
  Object.defineProperty(window, 'player', {
    get: () => current,
    set(p) {
      current = p
      p.scale = 1
      p.paused = true
      // Streamed worlds submit continuously even when paused. Step them by hand.
      cancelAnimationFrame(p.loop)
    },
  })
  const put = CanvasRenderingContext2D.prototype.putImageData
  CanvasRenderingContext2D.prototype.putImageData = function (image, ...args) {
    put.call(this, image, ...args)
    if (this.canvas !== current?.outputCanvas) return
    bench.readyAt = performance.now()
    bench.presented++
    bench.image = image
  }
}

function prepare() {
  const { stage, world, camera, controls } = player
  if (!stage?.software || !stage.readback || stage.format !== 'rgba8unorm')
    throw Error('Expected offscreen WebGPU on SwiftShader')
  controls.update()
  camera.updateMatrixWorld()
  const eye = camera.position.clone()
  const target = controls.target.clone()
  const right = eye.clone().setFromMatrixColumn(camera.matrixWorld, 0)
  const unitsPerMetre = world.unitsPerMetre ?? 1
  Object.assign(replayBench, {
    eye,
    target,
    right,
    unitsPerMetre,
    time: world.time,
    images: {},
  })
  return { world: world.worldId, adapter: stage.adapter, unitsPerMetre, time: world.time }
}

function requestFrame({ mode, offsetM }) {
  const b = replayBench
  const { stage, camera, controls } = player
  if (stage.busy || stage.pending || !player.paused || player.suspended)
    throw Error('Player is not ready')
  const { frames, captures, reused } = lucidGoose.atlas.stats
  b.before = { frames, captures, reused, presented: b.presented }
  b.start = performance.now()
  lucidGoose.atlas.mode(mode)
  const shift = offsetM * b.unitsPerMetre
  camera.position.copy(b.eye).addScaledVector(b.right, shift)
  controls.target.copy(b.target).addScaledVector(b.right, shift)
  controls.update()
  player.stillFrame = null
  player.frame(performance.now())
  if (
    camera.position.distanceTo(b.eye.clone().addScaledVector(b.right, shift)) > 1e-6 ||
    controls.target.distanceTo(b.target.clone().addScaledVector(b.right, shift)) > 1e-6
  )
    throw Error('Camera moved off the test path')
}

function readFrame({ mode, save }) {
  const b = replayBench
  const { stage, world } = player
  const stats = lucidGoose.atlas.stats
  const error = document.querySelector('#error')
  if (!error.hidden) throw Error(error.textContent)
  if (world.renderedBy !== 'webgpu' || stage.device !== b.device || b.devices !== 1)
    throw Error('Expected the same WebGPU device for every frame')
  if (
    b.presented !== b.before.presented + 1 ||
    stats.frames !== b.before.frames + 1 ||
    stats.mode !== mode ||
    world.time !== b.time
  )
    throw Error('Unexpected frame in ' + mode + ' ' + JSON.stringify(stats))
  const held = mode === 'points' || mode === 'trail'
  if (
    stats.captures !== b.before.captures + Number(!held) ||
    stats.reused !== b.before.reused + Number(held)
  )
    throw Error('Unexpected capture or reuse in ' + mode + ' ' + JSON.stringify(stats))
  const { width, height, data } = b.image
  b.images[mode] = data
  const colors = new Set()
  for (let i = 0; i < data.length; i += 4)
    if (data[i + 3]) colors.add((data[i] << 16) | (data[i + 1] << 8) | data[i + 2])
  if (colors.size < 16) throw Error('Empty frame in ' + mode)
  return {
    width,
    height,
    colors: colors.size,
    stats,
    requestToPresentationMs: +(b.readyAt - b.start).toFixed(2),
    png: save ? player.outputCanvas.toDataURL() : undefined,
  }
}

function compare() {
  const { points, trail, source, depth } = replayBench.images
  const pixels = source.length / 4
  // Display bytes for the disc clear colour and the zero-depth branch in atlas-surface.js.
  const rgb = (values) => values.map((v) => Math.round(255 * v))
  const clear = rgb([0.012, 0.024, 0.042])
  const sky = rgb([0.016, 0.03, 0.065])
  const matches = (data, i, c) => data[i] === c[0] && data[i + 1] === c[1] && data[i + 2] === c[2]
  const delta = (data, i) =>
    Math.abs(data[i] - source[i]) +
    Math.abs(data[i + 1] - source[i + 1]) +
    Math.abs(data[i + 2] - source[i + 2])
  const mae = (total, count) => (count ? +(total / (3 * count)).toFixed(4) : null)
  let visible = 0,
    filled = 0,
    fillError = 0,
    lost = 0
  for (let i = 0; i < source.length; i += 4) {
    if (matches(depth, i, sky)) continue
    visible++
    const gap = matches(points, i, clear)
    const stillGap = matches(trail, i, clear)
    if (gap && !stillGap) {
      filled++
      fillError += delta(trail, i)
    }
    if (!gap && stillGap) lost++
  }
  if (!visible) throw Error('Reference has no visible surfaces')
  function metrics(data) {
    let gaps = 0,
      missed = 0,
      error = 0,
      visibleError = 0
    for (let i = 0; i < source.length; i += 4) {
      const gap = matches(data, i, clear)
      const diff = delta(data, i)
      if (gap) gaps++
      error += diff
      if (matches(depth, i, sky)) continue
      if (gap) missed++
      visibleError += diff
    }
    return {
      gaps,
      visibleGaps: missed,
      coveredSkyPixels: pixels - visible - (gaps - missed),
      visibleCoverage: +((visible - missed) / visible).toFixed(6),
      rgbMae: mae(error, pixels),
      visibleRgbMae: mae(visibleError, visible),
    }
  }
  return {
    pixels,
    visible,
    points: metrics(points),
    trail: metrics(trail),
    filled,
    filledRgbMae: mae(fillError, filled),
    lost,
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
  const page = await browser.newPage({ viewport, serviceWorkers: 'block' })
  page.setDefaultTimeout(120000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 1000))
  })
  await page.addInitScript(instrument)
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url())
    const path = resolve(root, decodeURIComponent(url.pathname.slice(1)))
    if (url.origin !== origin || !path.startsWith(root + sep) || !existsSync(path)) {
      errors.push('Unexpected or missing request ' + url.href)
      return route.abort()
    }
    return route.fulfill({ path })
  })
  for (const [i, slug] of slugs.entries()) {
    const start = performance.now()
    if (!i) await page.goto(origin + '/' + entry + '?offscreen&renderer=webgpu#' + slug)
    else
      await page.evaluate((s) => {
        replayBench.previous = player.world
        location.hash = s
      }, slug)
    await page.waitForFunction(
      () =>
        !document.querySelector('#error').hidden ||
        (window.ready && player.world && player.world !== replayBench.previous),
    )
    const error = await page.locator('#error').evaluate((e) => (e.hidden ? null : e.textContent))
    assert.ok(!error, error)
    assert.deepEqual(errors, [])
    const scene = await page.evaluate(prepare)
    assert.equal(scene.world, slug.split('?')[0])
    const loadMs = Math.round(performance.now() - start)
    const step = scene.world === 'orchard' ? 0.22 : 0.8
    const frames = []
    async function draw(label, mode, offsetM) {
      await page.evaluate(requestFrame, { mode, offsetM })
      await page.waitForFunction(() => !player.stage.busy && !player.stage.pending)
      const { png, width, height, ...frame } = await page.evaluate(readFrame, {
        mode,
        save: !!process.env.CAPTURE,
      })
      assert.deepEqual(errors, [])
      assert.deepEqual({ width, height }, viewport)
      frames.push({ label, offsetM, ...frame })
      if (png) {
        const file = slug.replace(/[^a-z0-9]/gi, '-') + '-' + label + '.png'
        writeFileSync(resolve(process.env.CAPTURE, file), Buffer.from(png.split(',')[1], 'base64'))
      }
    }
    await draw('A', 'survey', -step)
    await draw('B', 'survey', 0)
    await draw('C', 'survey', step)
    const returnM = +(-0.75 * step).toFixed(3)
    for (const mode of ['points', 'trail', 'source', 'depth']) await draw(mode, mode, returnM)
    const comparison = await page.evaluate(compare)
    const elapsedMs = Math.round(performance.now() - start)
    console.log(JSON.stringify({ slug, ...scene, viewport, loadMs, elapsedMs, frames, comparison }))
  }
} finally {
  await browser.close()
}
