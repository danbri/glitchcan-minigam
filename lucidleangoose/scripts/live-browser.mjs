// After npm run build, run node scripts/live-browser.mjs with optional
// SITE_ROOT, LIVE_SHOTS (file prefix) and LITE=1 for the touch layout.
// Playwright invokes Chromium's WebMCP domain. No mock tool registry is used.
import { sceneToSexpr, sexprToScene } from '../src/engine/lucid-sexpr.js'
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
      p.paused = true
      if (!low) p.scale = 0.5
      const frame = p.frame.bind(p)
      p.frame = (t) => {
        if (!probe.advance && document.querySelector('#loading')?.hidden) return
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
    '--enable-features=Vulkan,WebMCP',
  ],
})
try {
  const page = await browser.newPage(
    lite
      ? { viewport: { width: 390, height: 664 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }
      : { viewport: { width: 1120, height: 760 } },
  )
  page.setDefaultTimeout(180000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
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
  async function draw(label) {
    await page.waitForFunction(() => !player.stage?.busy)
    const before = await page.evaluate(() => {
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
    if (process.env.LIVE_SHOTS)
      await page.screenshot({ path: process.env.LIVE_SHOTS + '-' + label + '.png', scale: 'css' })
    console.log('Frame', label, frame.hash)
    return frame.hash
  }
  const request = (method, route, body = {}) =>
    page.evaluate(
      ([method, route, body]) => window.lucidGoose.api.request(method, route, body),
      [method, route, body],
    )
  async function call(name, input = {}, expectError = false) {
    const result = await page.webmcp.callTool('lucid_' + name, input)
    assert.equal(!!result.isError, expectError, name + ' ' + result.content[0].text.slice(0, 300))
    assert.deepEqual(JSON.parse(result.content[0].text), result.structuredContent)
    return result.structuredContent
  }
  const slot = (path) => request('GET', '/slot', { path })
  const wings = '/scene/params/wings/value'
  const temper = '/scene/params/temper/value'
  async function dragon(expectedWings, expectedTemper) {
    const values = await page.evaluate(() => {
      const params = player.world.character.getGraph().params
      return [params.wings.value, params.temper.value]
    })
    assert.deepEqual(values, [expectedWings, expectedTemper])
    assert.equal((await slot(wings)).value, expectedWings)
    assert.equal((await slot(temper)).value, expectedTemper)
  }
  await page.goto(origin + '/?offscreen' + (lite ? '&quality=lite' : '') + '#dragon?live')
  await page.waitForFunction(() => window.ready)
  await verify()
  const registered = await page.evaluate(async () => {
    const bridge = window.lucidGoose.webmcp
    await bridge.ready
    return { available: bridge.available, error: bridge.error, names: bridge.tools }
  })
  assert.ok(registered.available, registered.error || 'WebMCP unavailable')
  const tools = await page.webmcp.tools()
  assert.equal(tools.length, 11)
  assert.deepEqual(tools.map((t) => t.name).sort(), registered.names.sort())
  const catalog = await call('list_models')
  const walk = 'lucid/physics/chunky-walk'
  assert.ok(catalog.models.some((model) => model.id === walk))
  const initial = await call('get_model')
  assert.equal(initial.id, 'dragon')
  assert.ok(initial.editable)
  await page.waitForSelector('#live-panel')
  await page.waitForSelector('#live-webmcp.lv-ready')
  const original = await draw('squibb')
  console.log('Native WebMCP registered', tools.length, 'tools at revision', initial.revision)

  const params = await call('list_slots', { xpath: '/scene/params/*/value', limit: 100 })
  assert.equal(params.revision, initial.revision)
  assert.ok(params.slots.some((s) => s.path === wings && s.type === 'number'))
  assert.ok(params.slots.some((s) => s.path === temper && s.type === 'number'))
  const before = await call('get_slot', { path: wings })
  const oldTemper = (await slot(temper)).value
  await dragon(before.value, oldTemper)
  await page.fill('#live-search', wings)
  await page.press('#live-search', 'Enter')
  await page.waitForFunction(() => document.querySelectorAll('#live-slots form').length === 1)
  const wingInput = page.locator('#live-slots input[aria-label="' + wings + '"]')
  assert.equal(Number(await wingInput.inputValue()), before.value)
  const first = await call('set_slot', { path: wings, value: 1.23, revision: before.revision })
  assert.ok(first.revision > before.revision && first.canUndo)
  await dragon(1.23, oldTemper)
  await page.waitForFunction(
    (path) => document.querySelector('input[aria-label="' + path + '"]')?.value === '1.23',
    wings,
  )
  await draw('wings')

  const conflict = await call('set_slot', { path: temper, value: 0.15, revision: before.revision }, true)
  assert.equal(conflict.status, 409)
  await call(
    'patch_slots',
    {
      revision: first.revision,
      changes: [
        { path: wings, value: 0.35 },
        { path: '/scene/params/missing/value', value: 0.7 },
      ],
    },
    true,
  )
  await dragon(1.23, oldTemper)
  assert.equal((await call('get_model')).revision, first.revision)

  const batch = await call('patch_slots', {
    revision: first.revision,
    changes: [
      { path: wings, value: 0.64 },
      { path: temper, value: 1.42 },
      { path: '/scene/params/hornLength/value', value: 1.42 },
    ],
  })
  await dragon(0.64, 1.42)
  assert.notEqual(await draw('horns'), original, 'Field edit did not reach the rendered model')
  await page.click('#live-undo')
  await page.waitForFunction(() => !document.querySelector('#live-redo').disabled)
  await dragon(1.23, oldTemper)
  await page.click('#live-redo')
  await page.waitForFunction(() => document.querySelector('#live-redo').disabled)
  await dragon(0.64, 1.42)
  const redone = await request('GET', '/model')
  assert.ok(redone.revision > batch.revision)
  console.log('Slot discovery, live graph, conflicts, atomic patch and panel history passed')

  const source = await call('get_source', { limit: 2097152 })
  const squibb = sexprToScene(source.source)
  assert.equal(squibb.params.temper.value, 1.42)
  squibb.params.temper.value = 0.83
  const changed = await call('set_source', { source: sceneToSexpr(squibb), revision: source.revision })
  await dragon(0.64, 0.83)
  const undone = await call('undo', { revision: changed.revision })
  await dragon(0.64, 1.42)
  const restored = await call('redo', { revision: undone.revision })
  await dragon(0.64, 0.83)
  await page.click('#live-source')
  await page.fill('#live-search', 'temper')
  await page.waitForSelector('#live-code mark')
  assert.equal(sexprToScene(await page.textContent('#live-code')).params.temper.value, 0.83)
  await draw('source')
  await page.click('#live-close')
  await page.waitForSelector('#live-panel', { state: 'hidden' })

  const switched = await call('open_model', { id: walk, revision: restored.revision })
  assert.equal(switched.id, walk)
  assert.ok(switched.editable)
  await page.waitForFunction(() => window.ready && !!player.world.objects.get('sdf')?.toLucid)
  const speed = '/scene/params/walkSpeed/value'
  const step = await call('get_slot', { path: speed })
  assert.ok(Number.isFinite(step.value))
  const update = await request('PUT', '/slot', { path: speed, value: 3.25, revision: step.revision })
  assert.equal((await call('get_slot', { path: speed })).value, 3.25)
  assert.equal(
    await page.evaluate(() => player.world.objects.get('sdf').toLucid().params.walkSpeed.value),
    3.25,
  )
  const walkSource = await call('get_source', { limit: 2097152 })
  assert.equal(walkSource.revision, update.revision)
  const scene = sexprToScene(walkSource.source)
  assert.equal(scene.params.walkSpeed.value, 3.25)
  scene.params.walkSpeed.value = step.value
  await call('set_source', { source: sceneToSexpr(scene), revision: update.revision })
  assert.equal((await slot(speed)).value, step.value)
  assert.equal(
    await page.evaluate(() => player.world.objects.get('sdf').toLucid().params.walkSpeed.value),
    step.value,
  )
  await draw('chunky')
  await verify()
  console.log('Full S-expression edit, WebMCP history, model switch and Chunky Walk round-trip passed')
} finally {
  await browser.close()
}
