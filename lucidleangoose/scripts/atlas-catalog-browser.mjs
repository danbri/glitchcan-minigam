// Build dist first. Run all originals, or select one-based ranges and/or slugs:
//   ENTRY=atlas.html node scripts/atlas-catalog-browser.mjs 1-5 anim/capsule-chain
//   SITE_ROOT=app BASELINE=1 node scripts/atlas-catalog-browser.mjs 20-21
// Output is JSON lines on stdout. No reports or scene files are modified.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { catalog } from '../src/catalog.js'

const root = resolve(process.env.SITE_ROOT || fileURLToPath(new URL('../dist', import.meta.url)))
const entry = process.env.ENTRY || 'index.html'
const baseline = process.env.BASELINE === '1'
const origin = 'https://lg.test'
assert.match(entry, /^(index|atlas)\.html$/)
assert.ok(existsSync(resolve(root, entry)), 'Build the site first: ' + root + '/' + entry)
assert.equal(catalog.length, 72)
const selected = new Set()
for (const arg of process.argv.slice(2)) {
  const range = arg.match(/^(\d+)(?:-(\d+))?$/)
  if (range) {
    const a = Number(range[1]),
      b = Number(range[2] ?? range[1])
    assert.ok(a >= 1 && a <= b && b <= catalog.length, 'Invalid range ' + arg)
    for (let i = a; i <= b; i++) selected.add(catalog[i - 1])
  } else {
    const slug = arg.replace(/^#?lucid\//, '').replace(/\.json$/, '')
    const scene = catalog.find((e) => e.slug === slug)
    assert.ok(scene, 'Unknown scene ' + arg)
    selected.add(scene)
  }
}
const scenes = selected.size ? [...selected] : catalog

function instrument() {
  const probe = (window.probe = { errors: [], shaders: [], submissions: 0 })
  for (const type of [HTMLCanvasElement, globalThis.OffscreenCanvas]) {
    if (!type) continue
    const context = type.prototype.getContext
    type.prototype.getContext = function (id, ...args) {
      if (/^(experimental-)?webgl2?$/i.test(id)) {
        probe.errors.push('Unexpected ' + id + ' context')
        return null
      }
      return context.call(this, id, ...args)
    }
  }
  if (!navigator.gpu) throw Error('Missing WebGPU in Chromium')
  const acquire = GPUAdapter.prototype.requestDevice
  GPUAdapter.prototype.requestDevice = async function (...args) {
    const device = await acquire.apply(this, args)
    if (probe.device) probe.errors.push('Second GPU device')
    probe.device = device
    device.addEventListener('uncapturederror', (e) => probe.errors.push(e.error.message))
    device.lost.then((info) => probe.errors.push('GPU lost: ' + info.message))
    return device
  }
  const compile = GPUDevice.prototype.createShaderModule
  GPUDevice.prototype.createShaderModule = function (options) {
    const shader = compile.call(this, options)
    probe.shaders.push(
      shader.getCompilationInfo().then(({ messages }) => {
        for (const m of messages)
          if (m.type === 'error') probe.errors.push(shader.label + ' ' + m.lineNum + ' ' + m.message)
      }),
    )
    return shader
  }
  const submit = GPUQueue.prototype.submit
  GPUQueue.prototype.submit = function (commands) {
    submit.call(this, commands)
    probe.submissions++
  }
  // Keep the normal player, controls, world setup, stage, and postprocessing.
  // Release only requested animation frames on the software adapter.
  let current
  Object.defineProperty(window, 'player', {
    get: () => current,
    set(p) {
      current = p
      p.scale = 0.25
      p.paused = true
      const frame = p.frame.bind(p)
      p.frame = (t) => {
        if (!probe.advance) return
        probe.advance = false
        frame(t)
      }
    },
  })
}

// All gallery scenes use the same studio. Take one empty reference on this
// device so a valid sky, a stale image or an empty render cannot pass alone.
async function readFrame(background) {
  const { stage, outputCanvas: canvas } = player
  await stage.device.queue.onSubmittedWorkDone()
  await Promise.all(probe.shaders.splice(0))
  const { width, height } = canvas
  const ctx = canvas.getContext('2d') // ?offscreen presents the completed WebGPU readback here.
  const pixels = ctx.getImageData(0, 0, width, height).data
  if (background) probe.studio = pixels
  let visible = 0,
    hash = 2166136261
  const colors = new Set()
  for (let i = 0; i < pixels.length; i += 4) {
    const rgb = (pixels[i] << 16) | (pixels[i + 1] << 8) | pixels[i + 2]
    const diff = (j) => Math.abs(pixels[i + j] - probe.studio[i + j])
    if (pixels[i + 3] && diff(0) + diff(1) + diff(2) > 6) visible++
    hash = Math.imul(hash ^ rgb, 16777619)
    colors.add(rgb)
  }
  return {
    visible,
    hash: hash >>> 0,
    colors: colors.size,
    width,
    height,
    submitted: probe.submissions,
    frames: stage.atlas?.stats.frames,
    renderer: player.renderer.state.active,
    fallback: player.renderer.state.fallback,
    sameDevice: probe.device === stage.device,
    renderedBy: player.world.renderedBy,
    presented: document.querySelector('#loading').hidden && canvas.checkVisibility(),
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
  const page = await browser.newPage({ viewport: { width: 640, height: 400 }, serviceWorkers: 'block' })
  page.setDefaultTimeout(120000)
  const errors = [],
    documents = [],
    results = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 1200))
  })
  await page.addInitScript(instrument)
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url())
    const name = decodeURIComponent(url.pathname.slice(1))
    const file = resolve(root, name)
    const scene = name.startsWith('lucid/scenes/')
    const preview = /^(views|lucid\/previews)\/[\w-]+\.webp$/.test(name)
    if (
      url.origin !== origin ||
      !file.startsWith(root + sep) ||
      !existsSync(file) ||
      !(scene || preview || name.startsWith('assets/') || name === entry || name === 'mark.svg')
    ) {
      errors.push('Unexpected or missing request ' + url.href)
      return route.abort()
    }
    if (scene) documents.push(name)
    return route.fulfill({ path: file })
  })
  async function verify() {
    const issues = await page.evaluate(() => {
      const error = document.querySelector('#error')
      return error?.hidden ? probe.errors : [...probe.errors, error?.textContent || 'App did not start']
    })
    assert.deepEqual([...errors, ...issues], [])
  }
  async function draw(background) {
    const before = await page.evaluate((hide) => {
      const canvas = player.outputCanvas
      canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height)
      player.world.objects.get('sdf').visible = !hide
      player.stillFrame = null
      probe.advance = true
      return { submitted: probe.submissions, frames: player.stage.atlas?.stats.frames }
    }, background)
    await page.waitForFunction(() => !probe.advance && !player.stage?.pending)
    const frame = await page.evaluate(readFrame, background)
    await verify()
    assert.equal(frame.renderer, 'webgpu')
    assert.equal(frame.renderedBy, 'webgpu')
    assert.ok(frame.sameDevice && frame.presented && !frame.fallback)
    assert.ok(frame.submitted > before.submitted, 'No GPU submission')
    assert.equal(frame.width, 160)
    assert.equal(frame.height, 100)
    assert.ok(frame.colors > 64, 'Empty presentation canvas')
    if (!baseline) assert.ok(frame.frames > before.frames, 'Atlas frame counter did not advance')
    return frame
  }
  for (const scene of scenes) {
    const hash = '#lucid/' + scene.slug
    try {
      if (!results.length) await page.goto(origin + '/' + entry + '?offscreen&renderer=webgpu' + hash)
      else
        await page.evaluate((next) => {
          probe.previous = player.world
          location.hash = next
        }, hash)
      await page.waitForFunction(
        () =>
          !document.querySelector('#error').hidden ||
          (window.ready && window.player?.world && player.world !== probe.previous),
      )
      await verify()
      assert.equal(await page.textContent('h1'), scene.title)
      const path = 'lucid/scenes/' + scene.path
      assert.deepEqual(documents.splice(0), [path])
      const source = JSON.parse(readFileSync(new URL('../public/' + path, import.meta.url), 'utf8'))
      assert.ok(
        await page.evaluate(
          ({ hash, source }) =>
            location.hash === hash &&
            player.view.lucid &&
            JSON.stringify(player.world.objects.get('sdf')?.lucidDocument) === JSON.stringify(source),
          { hash, source },
        ),
        'Loaded document differs from original',
      )
      if (!results.length) await draw(true)
      const { visible, hash: pixels, frames } = await draw(false)
      assert.ok(visible > 10, 'No artwork visible against the studio')
      const row = { i: catalog.indexOf(scene) + 1, slug: scene.slug, visible, pixels, frames }
      results.push(row)
      console.log(JSON.stringify(row))
    } catch (error) {
      throw Error(hash + ' ' + errors.join(' '), { cause: error })
    }
  }
  await verify()
  console.log(
    JSON.stringify({
      entry,
      baseline,
      passed: results.length,
      size: [160, 100],
      adapter: await page.evaluate(() => player.stage.adapter),
      minVisible: Math.min(...results.map((r) => r.visible)),
      distinct: new Set(results.map((r) => r.pixels)).size,
    }),
  )
} finally {
  await browser.close()
}
