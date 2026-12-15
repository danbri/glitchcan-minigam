// Run after building dist, for example `node scripts/pier-browser.mjs`.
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
      if (!low) p.scale = 1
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
      : { viewport: { width: 1216, height: 912 } },
  )
  page.setDefaultTimeout(180000)
  const errors = []
  page.on('pageerror', (e) => {
    console.error(e.message)
    errors.push(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 1200))
  })
  await page.addInitScript(instrument)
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

  const file = process.env.PIER_SHOTS
  await page.goto(origin + '/?offscreen' + (lite ? '&quality=lite' : '') + '#london?view=pier&time=night')
  await page.waitForFunction(() => window.ready)
  await verify()
  async function render(label) {
    const frame = await draw()
    const state = await page.evaluate(() => ({
      preset: player.world.preset.night ?? false,
      view: player.view.label,
      x: document.querySelector('#patrol-view').getBoundingClientRect().right,
      width: innerWidth,
    }))
    console.log(label, state, frame)
    assert.ok(state.x <= state.width)
    if (file) {
      await page.screenshot({ path: file + '-' + label + '.png', scale: 'css' })
      if (label === 'night') {
        await page.click('#frame-view')
        await page.waitForSelector('#frame-hint', { state: 'hidden' })
        assert.ok(await page.isHidden('#wharf-night'))
        await page.screenshot({ path: file + '-skyline.png', scale: 'css' })
        await page.mouse.click(175, 155)
        await page.waitForSelector('#wharf-night')
      }
    }
    return frame
  }
  assert.equal(await page.textContent('#place'), 'Greenland Pier')
  const night = await render('night')
  if (process.env.PIER_ONLY) process.exitCode = 0
  else {
    await page.click('#wharf-night')
    const day = await render('day')
    assert.notEqual(day.hash, night.hash)
    assert.equal(await page.getAttribute('#wharf-night', 'aria-pressed'), 'false')
    await page.click('#wharf-night')
    assert.equal(await page.getAttribute('#wharf-night', 'aria-pressed'), 'true')
    await page.click('#patrol-view')
    await render('sky')
    assert.equal(await page.textContent('#place'), 'Skyline')
    await page.click('#patrol-view')
    await render('aerial')
    assert.equal(await page.textContent('#place'), 'Aerial')
    await page.click('#patrol-view')
    await render('river')
    await page.click('#patrol-view')
    assert.equal(await page.textContent('#place'), 'Greenland Pier')
    await verify()
  }
} finally {
  await browser.close()
}
