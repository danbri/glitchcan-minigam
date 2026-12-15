// Run after building dist, for example `node scripts/whale-browser.mjs 0 7 19.4 32`.
// Playwright intercepts requests locally. Keep one player and GPU device alive
// across changes of world to exercise cleanup and invalidate stale frames.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const root = resolve(process.env.SITE_ROOT || fileURLToPath(new URL('../dist', import.meta.url)))
assert.ok(existsSync(resolve(root, 'index.html')), 'Build dist before running the world tests')
// LITE=1 exercises the phone profile and mode transitions at runtime.
const lite = process.env.LITE === '1'
// Install before app startup. Software Vulkan supports WebGPU without a
// presentable swap chain. The '?offscreen' helper copies finished GPU pixels
// onto a 2D canvas, so the presentation context alone cannot verify WebGPU.
function instrument() {
  const probe = (window.probe = { submissions: 0, errors: [], webgl: [], advance: false })
  for (const type of [HTMLCanvasElement, globalThis.OffscreenCanvas]) {
    if (!type) continue
    const context = type.prototype.getContext
    type.prototype.getContext = function (id, ...options) {
      if (/^(experimental-)?webgl2?$/i.test(id)) {
        probe.webgl.push(id)
        return null
      }
      return context.call(this, id, ...options)
    }
  }
  if (!navigator.gpu) throw Error('Missing WebGPU in Chromium')
  const submit = GPUQueue.prototype.submit
  GPUQueue.prototype.submit = function (commands) {
    submit.call(this, commands)
    probe.submissions++
  }
  const acquire = GPUAdapter.prototype.requestDevice
  GPUAdapter.prototype.requestDevice = async function (...args) {
    const device = await acquire.apply(this, args)
    device.addEventListener('uncapturederror', (e) => probe.errors.push(e.error.message))
    return device
  }
  // Release one normal player frame at a time. This keeps slow software GPU
  // readback deterministic and lets us test paused edits without a timing race.
  let current
  Object.defineProperty(window, 'player', {
    get: () => current,
    set(p) {
      current = p
      const low = new URL(location.href).searchParams.get('quality') === 'lite'
      p.paused = !low
      if (!low) p.scale = 0.5
      const frame = p.frame.bind(p)
      p.frame = (t) => {
        if (!probe.advance) return
        probe.advance = false
        frame(t)
      }
    },
  })
}

function readFrame() {
  const canvas = player.outputCanvas
  const bounds = canvas.getBoundingClientRect()
  const style = getComputedStyle(canvas)
  if (!(bounds.width && bounds.height && Number(style.opacity) > 0 && style.visibility === 'visible'))
    throw Error('Hidden presentation canvas')
  const sample = document.createElement('canvas')
  sample.width = 120
  sample.height = 80
  const ctx = sample.getContext('2d')
  ctx.drawImage(canvas, 0, 0, 120, 80)
  const data = ctx.getImageData(0, 0, 120, 80).data
  let bright = 0,
    low = 255,
    high = 0,
    hash = 2166136261
  const colors = new Set()
  for (let i = 0; i < data.length; i += 4) {
    const rgb = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2]
    const peak = Math.max(data[i], data[i + 1], data[i + 2])
    if (data[i + 3] > 100 && peak > 28) bright++
    low = Math.min(low, peak)
    high = Math.max(high, peak)
    hash = Math.imul(hash ^ rgb, 16777619)
    colors.add(rgb)
  }
  return { pixels: bright, colors: colors.size, range: high - low, hash: hash >>> 0 }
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
  const page = await browser.newPage(
    lite
      ? { viewport: { width: 390, height: 664 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }
      : { viewport: { width: 800, height: 540 } },
  )
  page.setDefaultTimeout(180000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 1200))
  })
  await page.addInitScript(instrument)
  await page.addInitScript(() => {
    const AC = window.AudioContext
    window.AudioContext = class extends AC {
      constructor(...args) {
        super(...args)
        window.soundCtx = this
      }
    }
  })
  const origin = 'https://lg.test'
  await page.route('**/*', (r) => {
    const u = new URL(r.request().url())
    const path = resolve(
      root,
      u.pathname === '/' ? 'index.html' : decodeURIComponent(u.pathname.slice(1)),
    )
    if (u.origin !== origin || !path.startsWith(root + sep)) return r.abort()
    if (!existsSync(path)) {
      errors.push('Missing asset ' + u.pathname)
      return r.fulfill({ status: 404, body: '' })
    }
    return r.fulfill({ path })
  })
  async function verify() {
    const state = await page.evaluate(() => ({
      webgl: probe.webgl,
      errors: probe.errors,
      gl: !!window.player?.gl,
      alert: document.querySelector('#error')?.hidden
        ? ''
        : document.querySelector('#error')?.textContent,
    }))
    assert.deepEqual(state.webgl, [], 'Unexpected WebGL context request')
    assert.ok(!state.gl)
    assert.deepEqual([...errors, ...state.errors, ...(state.alert ? [state.alert] : [])], [])
  }
  async function draw() {
    const before = await page.evaluate(() => {
      const { stream } = player.world
      // Drain only procedural work here, without advancing simulation time.
      if (stream)
        for (let i = 0; i < 200 && stream.stats.queued; i++)
          stream.update(player.camera, player.controls, 0)
      player.stillFrame = null
      probe.advance = true
      return probe.submissions
    })
    await page.waitForFunction(() => !probe.advance || !document.querySelector('#error').hidden)
    await verify()
    await page.waitForFunction(() => !player.stage?.busy || !document.querySelector('#error').hidden)
    await verify()
    assert.ok(
      await page.evaluate(
        (n) => probe.submissions > n && document.querySelector('#loading').hidden,
        before,
      ),
      'Player did not submit a WebGPU frame',
    )
    const frame = await page.evaluate(readFrame)
    assert.ok(
      frame.pixels > 200 && frame.colors > 64 && frame.range > 22,
      'Empty frame ' + JSON.stringify(frame),
    )
    return frame
  }

  await page.goto(origin + '/?offscreen' + (lite ? '&quality=lite' : '') + '#arctic?act=breach')
  // #arctic redirects to the placed whale in Greenland Dock; whaleRun is lent on focus.
  await page.waitForFunction(() => window.ready && player.world?.whaleRun, null, { timeout: 180000 })
  await verify()
  assert.ok(await page.evaluate(() => Number.isFinite(player.world.whaleRun.phase)))
  await page.evaluate(() => {
    player.world.whaleRun.seek('breach', -1.1)
  })
  const hashes = new Set()
  async function sample(t) {
    await page.evaluate((t) => {
      player.paused = true
      player.world.time = t
      player.world.step(0)
    }, t)
    const frame = await draw()
    hashes.add(frame.hash)
    if (process.env.WHALE_SHOTS)
      await page.screenshot({ path: process.env.WHALE_SHOTS + '-' + t + '.png', scale: 'css' })
    console.log('Whale Sound', t, await page.textContent('#place'), frame.hash)
  }
  const samples = process.argv.slice(2).map(Number)
  for (const t of samples.length ? samples : [0, 7, 19.4, 32, 22, 38.4, 1.2, 54, 65.8]) await sample(t)
  assert.ok(hashes.size >= Math.min(3, samples.length || 3))
  await page.evaluate(() => {
    player.paused = false
  })
  assert.ok(await page.isHidden('#whale-sound'))
  const sound = page.locator('#scene-sound')
  await sound.click()
  await page.waitForFunction(
    () =>
      window.soundCtx?.state === 'running' &&
      document.querySelector('#scene-sound').getAttribute('aria-pressed') === 'true',
  )
  assert.match(await sound.getAttribute('title'), /Mute/)
  await page.click('#play')
  await page.waitForFunction(() => window.soundCtx.state === 'suspended')
  await page.click('#scene-picker')
  await page.click('#close-scenes')
  assert.ok(await page.evaluate(() => player.paused && window.soundCtx.state === 'suspended'))
  await page.click('#play')
  await page.waitForFunction(() => window.soundCtx.state === 'running')
  await page.click('#scene-picker')
  await page.waitForFunction(() => window.soundCtx.state === 'suspended')
  await page.click('#close-scenes')
  await page.waitForFunction(() => window.soundCtx.state === 'running')
  const next = await page.getAttribute('#whale-next', 'data-act')
  await page.click('#whale-next')
  assert.notEqual(await page.getAttribute('#whale-next', 'data-act'), next)
  await sound.click()
  await page.waitForFunction(() => window.soundCtx.state === 'closed')
  await page.waitForSelector('#scene-sound[aria-pressed=false]')
  await sound.click()
  await page.waitForFunction(() => window.soundCtx.state === 'running')
  await page.evaluate(() => (location.hash = 'rig'))
  await page.waitForFunction(
    () => window.ready && !player.world.whaleRun && window.soundCtx.state === 'closed',
  )
  assert.ok(await page.isHidden('#whale-actions'))
  assert.ok(await sound.isHidden())
  await verify()
  console.log('Listen, pause, resume, next, mute, re-enable and world exit passed')
} finally {
  await browser.close()
}
