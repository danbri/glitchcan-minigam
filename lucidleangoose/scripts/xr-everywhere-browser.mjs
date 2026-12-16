// VR in every view: for each route of the app, open it, find the toolbar's VR button, enter VR on a stand-in
// WebXR session, render a few XR frames, and leave. Run after a build (npx vite build --outDir <dir>; SITE_ROOT=<dir>).
// Record: docs/xr-everywhere-20261215.md. The stand-in has no real headset: nothing here proves the Quest.
//
//   SITE_ROOT=<dist> node scripts/xr-everywhere-browser.mjs            every route, copy path (XRWebGLLayer)
//   COPY=1 ...                                                         the copy path (XRWebGLLayer); default: WebGPU layer (stand-in XRGPUBinding)
//   ONLY=dragon,multiverse ...                                         some routes (by route id, comma separated)
//   OUT=<file.json> ...                                                write the rows as JSON
//   STEREO=1 ...                                                       start VR in stereo (default: the headset's screen view)
//   INVENTORY=1 ...                                                    record only: no assertions (the "before" table)
//   CHROMIUM=<path>                                                    the browser (default: /opt/pw-browsers/chromium)
// Two more checks run at the end unless ONLY is set (NOXR=1 runs them with ONLY): no navigator.xr (button hidden, reason in the "i" panel) and
// navigator.xr with no immersive-vr (button shown, disabled, reason in its title).
import assert from 'node:assert/strict'
import { existsSync, writeFileSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { PLACED, placedLink } from '../src/engine/placed-scenes.js'

const root = resolve(process.env.SITE_ROOT || fileURLToPath(new URL('../dist', import.meta.url)))
assert.ok(existsSync(resolve(root, 'index.html')), 'Build the site first (SITE_ROOT=' + root + ')')
const origin = 'https://lg.test'
// The WebGPU layer path by default: in Chromium 1243 with SwiftShader the copy path's WebGL context and the WebGPU
// device are lost together at the first XR frame (the GPU process restarts), on master too; COPY=1 runs it anyway.
const xrgpu = process.env.COPY !== '1'
const inventory = process.env.INVENTORY === '1'
// The headset's default start view is the stationary screen (Settings: VR start view, Automatic); STEREO=1 starts
// in stereo, where the rig, the comfort rules and the vignette run.
const stereo = process.env.STEREO === '1'

/** Every route of the inventory: [id, hash, what it is]. */
export const ROUTES = [
  ['dragon', 'dragon', 'world: Squibb (custom sky)'],
  ['donkey', 'donkey', 'world: Bramble (custom sky)'],
  ['loris', 'loris', 'world: slow lorises at night'],
  ['rig', 'rig', 'world: Pip, survey lab'],
  ['titan', 'titan', 'world: Kraken Mare'],
  ['frontier', 'frontier', 'world: Saffron Reach'],
  ['drift', 'drift', 'world: Drift Harbour'],
  ['splats', 'splats', 'world: splat studio'],
  ['london', 'london', 'world: Docklands'],
  ['london-night', 'london?view=pier&time=night', 'London: Greenland Pier at night'],
  ['patrol', 'patrol', 'London: Squibb on patrol'],
  ['fox', 'fox', 'London: red fox'],
  ['gull', 'gull', 'London: herring gull'],
  ['crumble', 'crumble', 'London: Crumble'],
  ['crumble-bramble', 'crumble?view=bramble', 'London: Bramble in the city'],
  ['rookstorm', 'rookstorm', 'world: Rookstorm duel (own VR button in the battle panel)'],
  ['rookstorm-watch', 'rookstorm?watch', 'Rookstorm: watch'],
  ['moglob', 'moglob', 'world: Moglob street'],
  ['moglob-aerial', 'moglob?view=aerial', 'Moglob aerial'],
  ...PLACED.map((p) => ['placed-' + p.id, placedLink(p, { gate: true }).slice(1), 'Moglob placed scene: ' + p.id]),
  ['moglob-earth-1', 'moglob?view=aerial&body=earth-1&lon=0.0195&lat=51.5049&range=900&heading=110&pitch=25', 'Moglob: Earth -1'],
  ['moglob-comp', 'moglob?comp=main@person.vz:3.pixel:4~minimap@person.top', 'Moglob with a compositor inset'],
  ['dragon-comp', 'dragon?comp=pixel', 'compositor preset on a pocket world'],
  ['titancity', 'titancity', 'world: Drift City'],
  ['titancity-market', 'titancity?place=market_1', 'Drift City: night market'],
  ['titancity-room', 'titancity?place=cold_tap', 'Drift City: a room (Cold Tap)'],
  ['titancity-aerial', 'titancity?place=aerial', 'Drift City: aerial'],
  ['titancity-orbit', 'titancity?place=orbit', 'Drift City: Titan orbit'],
  ['titancity-saturn', 'titancity?place=saturn', 'Drift City: Saturn system (space)'],
  ['titancity-rings', 'titancity?place=rings', 'Drift City: inside the rings (space)'],
  ['expedition', 'expedition', 'world: Drift City shell (to be retired)'],
  ['multiverse', 'multiverse', 'the multiverse map (DOM overlay)'],
  ['lucid-gallery', 'lucid', 'Lucid gallery over the first world'],
  ['lucid-whale', 'lucid/ablation/whale-parametric-v3', 'Lucid artwork'],
  ['lucid-sunflower', 'lucid/nature/sunflower', 'Lucid artwork'],
  ['nodes', 'nodes', 'node studio'],
]

function headset({ xrgpu, mode }) {
  // mode: 'xr' (a stand-in headset), 'none' (no navigator.xr), 'unsupported' (navigator.xr, no immersive-vr)
  if (mode === 'none') {
    try {
      Object.defineProperty(navigator, 'xr', { value: undefined })
    } catch {}
    return
  }
  const size = 160
  const space = new EventTarget()
  const hand = (handedness) => ({
    handedness,
    targetRayMode: 'tracked-pointer',
    profiles: ['oculus-touch-v3'],
    targetRaySpace: {},
    gripSpace: {},
    gamepad: {
      buttons: Array.from({ length: 6 }, () => ({ pressed: false, value: 0 })),
      axes: [0, 0, 0, 0],
      mapping: 'xr-standard',
      connected: true,
    },
  })
  const left = hand('left'),
    right = hand('right')
  let tick,
    gl,
    layerTexture,
    gpuDevice,
    clock = 1000,
    sessions = 0,
    ends = 0,
    renders = 0
  let session
  function newSession() {
    tick = null
    session = Object.assign(new EventTarget(), {
      inputSources: [left, right],
      visibilityState: 'visible',
      renderState: {},
      frameRate: 72,
      supportedFrameRates: new Float32Array([72, 90]),
      async updateTargetFrameRate(rate) {
        this.frameRate = rate
      },
      requestReferenceSpace: async () => space,
      updateRenderState(state) {
        Object.assign(this.renderState, state)
      },
      requestAnimationFrame(cb) {
        if (tick) throw Error('Two XR frame loops active')
        tick = cb
      },
      async end() {
        ends++
        tick = null
        this.dispatchEvent(new Event('end'))
      },
    })
    return session
  }
  Object.defineProperty(navigator, 'xr', {
    value: {
      isSessionSupported: async (m) => mode === 'xr' && m === 'immersive-vr',
      async requestSession(m, init) {
        if (mode !== 'xr' || m !== 'immersive-vr') throw new DOMException('No immersive-vr here', 'NotSupportedError')
        sessions++
        const s = newSession()
        s.enabledFeatures =
          xrgpu && init?.optionalFeatures?.includes('webgpu') ? ['local-floor', 'webgpu'] : ['local-floor']
        return s
      },
    },
  })
  if (mode !== 'xr') return
  const getContext = HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext = function (kind, options) {
    if (!kind.startsWith('webgl') || !options?.xrCompatible) return getContext.call(this, kind, options)
    const context = getContext.call(this, kind, { ...options, xrCompatible: false })
    context.makeXRCompatible = async () => {}
    return context
  }
  if (xrgpu)
    window.XRGPUBinding = class {
      constructor(s, device) {
        if (s !== session || !session.enabledFeatures.includes('webgpu'))
          throw new DOMException('Not a WebGPU-compatible session', 'InvalidStateError')
        gpuDevice = device
      }
      getPreferredColorFormat() {
        return navigator.gpu.getPreferredCanvasFormat()
      }
      createProjectionLayer(init) {
        layerTexture = gpuDevice.createTexture({
          size: [size, size, 2],
          format: init.colorFormat,
          usage: (init.textureUsage ?? GPUTextureUsage.RENDER_ATTACHMENT) | GPUTextureUsage.COPY_SRC,
        })
        return { fixedFoveation: 0, destroy() {} }
      }
      getViewSubImage(layer, view) {
        const index = view.eye === 'left' ? 0 : 1
        return {
          viewport: { x: 0, y: 0, width: size, height: size },
          colorTexture: layerTexture,
          getViewDescriptor: () => ({ dimension: '2d', baseArrayLayer: index, arrayLayerCount: 1, mipLevelCount: 1 }),
        }
      }
    }
  window.XRWebGLLayer = class {
    constructor(s, context) {
      if (s !== session) throw Error('Unexpected session')
      if (session.enabledFeatures?.includes('webgpu')) throw Error('XRWebGLLayer in a WebGPU session')
      gl = context
      this.framebuffer = gl.createFramebuffer()
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.framebuffer)
      const color = gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D, color)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 2 * size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, color, 0)
    }
    getViewport(view) {
      return { x: view.eye === 'left' ? 0 : size, y: 0, width: size, height: size }
    }
  }
  const pose = (x, y, z, a = 0) => ({
    position: { x, y, z },
    orientation: { x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) },
  })
  let counted = null
  function count() {
    const stage = window.player?.stage
    if (!stage || counted === stage) return
    counted = stage
    const render = stage.render
    stage.render = function (...args) {
      if (args[3]) renders++
      return render.apply(this, args)
    }
  }
  function frame({ rstick = 0, stick = 0, yaw = 0, x = false } = {}) {
    count()
    Object.assign(left.gamepad.buttons[4], { pressed: x, value: Number(x) })
    left.gamepad.axes[2] = stick
    right.gamepad.axes[2] = rstick
    const { depthNear: n = 0.04, depthFar: f = 1300 } = session.renderState
    const zeroOne = session.enabledFeatures?.includes('webgpu')
    const views = [-1, 1].map((sign) => ({
      eye: sign < 0 ? 'left' : 'right',
      transform: pose(0.032 * sign, 1.6, 0, yaw),
      projectionMatrix: new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, sign * 0.014, 0, (f + n) / (n - f), -1, 0, 0, (2 * f * n) / (n - f), 0]),
    }))
    if (zeroOne)
      for (const view of views)
        for (let i = 2; i < 16; i += 4) view.projectionMatrix[i] = (view.projectionMatrix[i] + view.projectionMatrix[i + 1]) / 2
    const next = tick
    if (!next) throw Error('No XR frame loop')
    tick = null
    next((clock += 1000 / 72), {
      session,
      getViewerPose: () => ({ transform: pose(0, 1.6, 0, yaw), views }),
      getPose: (s) => ({ transform: pose(s === left.gripSpace || s === left.targetRaySpace ? -0.2 : 0.2, 1.33, -0.3) }),
    })
    if (gl) {
      const e = gl.getError()
      if (e !== gl.NO_ERROR) throw Error('XR GL error ' + e)
    }
    const xr = window.player.xr
    return {
      immersive: !!window.player.immersive,
      looping: !!tick,
      renders: renders + (window.lucidGoose?.titan?.frames ?? 0),
      screenMode: xr?.screenMode ?? null,
      originFixed: xr?.originFixed ?? null,
      path: xr?.path?.path ?? null,
      menuOpen: !!xr?.menu?.open,
      width: xr?.stats?.width ?? 0,
      display: window.player.xrDisplay ?? '',
    }
  }
  window.xrTest = {
    frame,
    ready: () => !!tick && !!window.player?.immersive,
    get sessions() {
      return sessions
    },
    async exit() {
      const before = ends
      if (session && tick) await session.end()
      return { ended: ends - before, closed: !window.player.immersive && !tick }
    },
  }
}

const executablePath = process.env.CHROMIUM || (existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined)
const browser = await chromium.launch({
  executablePath,
  args: (process.env.CHROME_ARGS || '--enable-unsafe-webgpu,--use-webgpu-adapter=swiftshader,--enable-features=Vulkan,--enable-unsafe-swiftshader,--use-angle=swiftshader').split(','),
})

async function openPage(mode) {
  const page = await browser.newPage({
    viewport: { width: 860, height: 616 },
    hasTouch: true,
    userAgent: 'Mozilla/5.0 (Linux; Android 14; Quest 3) OculusBrowser/158.0',
  })
  const errors = []
  page.setDefaultTimeout(240000)
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message.slice(0, 300)))
  page.on('console', (m) => {
    if (process.env.VERBOSE) console.log('  [console] ' + m.type() + ' ' + m.text().slice(0, 300))
    if (m.type() === 'error' && errors.length < 8) errors.push(m.text().slice(0, 300))
  })
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url())
    const file = resolve(root, decodeURIComponent(url.pathname.slice(1)) || 'index.html')
    if (url.origin !== origin || !file.startsWith(root + sep) || !existsSync(file)) return route.abort()
    return route.fulfill({ path: file })
  })
  await page.addInitScript(headset, { xrgpu, mode })
  return { page, errors }
}
// Network aborts of files the local site does not have (tiles from other hosts) are not faults of the VR path.
const real = (errors) => errors.filter((e) => !/net::ERR_FAILED|Failed to load resource|ERR_ABORTED|status of 404/.test(e))

async function loaded(page, hash) {
  await page.waitForFunction(
    (map) =>
      (map ? document.querySelector('#multiverse')?.hidden === false : window.ready) ||
      !document.querySelector('#error').hidden,
    hash === 'multiverse',
    { timeout: 240000, polling: 250 },
  )
  await page.waitForTimeout(400)
}

// The VR controls: the toolbar's button, its copies over pages that cover the toolbar ([data-vr]: the map, the
// gallery), and the Rookstorm battle panel's own. The first one a person can see and reach is the one tapped.
async function button(page) {
  return page.evaluate(() => {
    const found = []
    // #expedition's own bar (shadow DOM; its VR button clicks #world-xr, expedition.js bridge.vr)
    const city = document.querySelector('#titan-city')?.shadowRoot?.querySelector('#vr')
    for (const b of [...document.querySelectorAll('#world-xr, [data-vr], #rook-xr'), ...(city ? [city] : [])]) {
      const r = b.getBoundingClientRect()
      const shown = !b.hidden && r.width > 0 && r.height > 0 && getComputedStyle(b).visibility !== 'hidden'
      const root = b.getRootNode()
      const hit = shown ? (root.elementFromPoint ? root : document).elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) : null
      found.push({
        selector: b === city ? '#titan-city #vr' : b.id ? '#' + b.id : '.' + b.className,
        exists: true,
        hidden: !shown,
        disabled: b.disabled,
        covered: shown && !(hit && b.contains(hit)),
        coveredBy: shown && hit && !b.contains(hit) ? (hit.id || String(hit.className) || hit.tagName).slice(0, 40) : '',
        title: b.title,
        label: b.querySelector('span')?.textContent ?? '',
      })
    }
    const usable = found.find((b) => !b.hidden && !b.covered && !b.disabled)
    const toolbar = found.find((b) => b.selector === '#world-xr') ?? { exists: false }
    return { ...(usable ?? toolbar), usable: !!usable, toolbar, all: found.length }
  })
}

// One page for the routes that load a world by a hash change; a new page for the map and the gallery (first loads).
let shared = null
async function routePage(hash) {
  const fresh = hash === 'multiverse' || hash === 'lucid'
  if (!fresh && shared) {
    shared.errors.length = 0
    await shared.page.evaluate((h) => {
      window.ready = false
      location.hash = h
    }, hash)
    return shared
  }
  const opened = await openPage('xr')
  await opened.page.goto(origin + '/?offscreen' + (stereo ? '&screen=0' : '') + '#' + hash)
  if (!fresh) shared = opened
  return opened
}

async function runRoute([id, hash, what]) {
  const opened = await routePage(hash)
  const { page, errors } = opened
  const row = { id, hash: '#' + hash, what }
  const t0 = Date.now()
  try {
    await loaded(page, hash)
    row.loadError = (await page.isVisible('#error')) ? (await page.textContent('#error')).slice(0, 160) : ''
    // #expedition: the city's own renderer starts after window.ready (as xr-tour-browser.mjs waits for it)
    if (hash === 'expedition') await page.waitForFunction(() => window.lucidGoose?.titan?.status === 'running', null, { timeout: 300000 })
    row.button = await button(page)
    if (!row.button.usable) {
      row.entered = false
      const b = row.button
      row.why = !b.exists ? 'no button' : b.hidden ? 'button hidden' : b.covered ? 'button covered by ' + b.coveredBy : 'button disabled: ' + b.title
      return row
    }
    // a real tap where a person would tap (Playwright checks it is visible and receives the pointer)
    await page.tap(row.button.selector.startsWith('#') ? row.button.selector : '[data-vr].' + row.button.selector.slice(1))
    // from the map with no scene, the scene loads inside the session: as long as a first load
    await page.waitForFunction(() => xrTest.ready() || !document.querySelector('#error').hidden, null, { timeout: 300000 })
    if (!(await page.evaluate(() => xrTest.ready()))) {
      row.entered = false
      row.why = 'no session: ' + (await page.textContent('#error')).slice(0, 160)
      return row
    }
    row.entered = true
    let state = await page.evaluate(() => xrTest.frame({})),
      first = null
    // the headset's scene list open at the start (from the map): X closes it, as a person would
    row.menuAtStart = state.menuOpen
    if (state.menuOpen) {
      await page.evaluate(() => xrTest.frame({ x: true }))
      state = await page.evaluate(() => xrTest.frame({}))
    }
    for (let i = 0; i < 80; i++) {
      await page.waitForFunction(() => !window.player.stage.busy, null, { timeout: 60000 }).catch(() => {})
      state = await page.evaluate(() => xrTest.frame({}))
      first ??= state.renders
      if (!state.immersive || !state.looping) break
      if (state.renders - first >= 3 && state.width) break
      await page.waitForTimeout(20)
    }
    // a right-stick flick and a left-stick push: the comfort paths run
    for (const input of [{ rstick: 1 }, {}, { stick: 0.8 }, {}]) {
      if (!state.immersive || !state.looping) break
      await page.waitForFunction(() => !window.player.stage.busy, null, { timeout: 60000 }).catch(() => {})
      state = await page.evaluate((o) => xrTest.frame(o), input)
    }
    row.xr = state
    row.frames = state.renders - first
    row.exit = await page.evaluate(() => xrTest.exit())
    row.after = await button(page)
  } catch (e) {
    row.failure = String(e.message ?? e).split('\n')[0].slice(0, 240)
  } finally {
    row.errors = real(errors)
    row.seconds = Math.round((Date.now() - t0) / 1000)
    // a fault ends the shared page: the next route starts clean
    if (opened !== shared || row.failure || row.errors.length) {
      if (opened === shared) shared = null
      await page.close()
    }
  }
  return row
}

async function noXR(mode) {
  const { page, errors } = await openPage(mode)
  try {
    await page.goto(origin + '/?offscreen#dragon')
    await loaded(page, 'dragon')
    await page.waitForTimeout(300)
    const b = await button(page)
    const info = await page.evaluate(() => {
      document.querySelector('#sources-info')?.click()
      return document.querySelector('#sources-panel')?.textContent ?? ''
    })
    return { mode, button: b, info: (info.match(/VR[^.]*\./) ?? [''])[0], errors: real(errors) }
  } finally {
    await page.close()
  }
}

const only = process.env.ONLY ? process.env.ONLY.split(',') : null
const rows = []
try {
  for (const route of ROUTES) {
    if (only && !only.includes(route[0])) continue
    const row = await runRoute(route)
    rows.push(row)
    const ok = row.entered && row.exit?.closed && !row.failure && !row.errors.length && row.frames >= 1
    console.log(
      (ok ? 'ok   ' : 'FAIL ') +
        row.id.padEnd(22) +
        (row.entered
          ? `frames ${row.frames} ${row.xr?.screenMode ? 'screen' : 'stereo'} ${row.xr?.path ?? ''} ${row.xr?.width}px exit ${row.exit?.closed}`
          : row.why ?? '') +
        (row.failure ? ' · ' + row.failure : '') +
        (row.errors.length ? ' · errors: ' + row.errors.slice(0, 2).join(' | ') : '') +
        ` (${row.seconds}s)`,
    )
  }
  if (!only || process.env.NOXR === '1') {
    for (const mode of ['none', 'unsupported']) {
      const r = await noXR(mode)
      rows.push(r)
      console.log('no-xr ' + mode + ': ' + JSON.stringify(r))
    }
  }
} finally {
  await browser.close()
  if (process.env.OUT) writeFileSync(process.env.OUT, JSON.stringify(rows, null, 1))
}
const routes = rows.filter((r) => r.id)
const passed = routes.filter((r) => r.entered && r.exit?.closed && !r.failure && !r.errors.length && r.frames >= 1)
console.log(`${passed.length} of ${routes.length} routes entered VR, rendered XR frames and left without errors`)
if (!inventory) {
  assert.equal(passed.length, routes.length, 'Every route enters VR: ' + routes.filter((r) => !passed.includes(r)).map((r) => r.id).join(', '))
  if (!only || process.env.NOXR === '1') {
    const none = rows.find((r) => r.mode === 'none')
    assert.ok(none.button.hidden, 'No navigator.xr: the VR button is hidden')
    assert.match(none.info, /VR/, 'No navigator.xr: the reason is in the "i" panel')
    const unsupported = rows.find((r) => r.mode === 'unsupported')
    assert.ok(!unsupported.button.hidden && unsupported.button.disabled, 'No immersive-vr: the button is shown, disabled')
    assert.match(unsupported.button.title, /VR/)
  }
}
