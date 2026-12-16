// Run after npm run build. Set SITE_ROOT to check the packaged Site, BUFFER=1
// for mapped transfers, or ALL_WORLDS=1 for a longer tour. Simulate the headset
// and Touch input only. Both the renderer and two-eye compositor run in Chromium.
// TITANCITY=1 visits #titancity: A and B (the Grand tour's next and last stop), the left stick's move.
// XRORIGIN=fixed sets "Stereo motion: Fixed place" and checks the right-stick step and blink.
// The frame-timing report (Copy performance report) is printed at the end.
// HEADSET=1 runs the one-tap headset test (?bench=headset) on the stand-in session and prints its report.
// XRGPU=1 adds a stand-in XRGPUBinding (WebXR/WebGPU Binding
// draft) whose projection layer is a real WebGPU texture array, so the whole
// WebGPU layer path (xr-gpu-layer.js) runs; eyes are read back from that array.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const root = resolve(process.env.SITE_ROOT || fileURLToPath(new URL('../dist', import.meta.url)))
assert.ok(existsSync(resolve(root, 'index.html')), 'Build dist before testing the VR tour')
const origin = 'https://lg.test'
const buffered = process.env.BUFFER === '1'
const fixed = process.env.XRORIGIN === 'fixed'
const xrgpu = process.env.XRGPU === '1'

function headset(xrgpu) {
  const size = 224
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
    current,
    tabFrame,
    blocked = false,
    clock = 1000,
    sessions = 0,
    exits = 0,
    renders = 0
  const session = Object.assign(new EventTarget(), {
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
      exits++
      tick = null
      this.dispatchEvent(new Event('end'))
    },
  })
  Object.defineProperty(navigator, 'xr', {
    value: {
      isSessionSupported: async (mode) => mode === 'immersive-vr',
      async requestSession(mode, init) {
        if (mode !== 'immersive-vr' || ++sessions !== 1) throw Error('Unexpected XR session request')
        session.enabledFeatures =
          xrgpu && init?.optionalFeatures?.includes('webgpu') ? ['local-floor', 'webgpu'] : ['local-floor']
        return session
      },
    },
  })
  // SwiftShader has no physical headset adapter. Only skip makeXRCompatible.
  const getContext = HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext = function (kind, options) {
    if (!kind.startsWith('webgl') || !options?.xrCompatible) return getContext.call(this, kind, options)
    const context = getContext.call(this, kind, { ...options, xrCompatible: false })
    context.makeXRCompatible = async () => {}
    return context
  }
  // A stand-in for the draft's XRGPUBinding: a two-layer texture array on the
  // page's own WebGPU device, one array layer per eye, full viewports.
  let gpuDevice, layerTexture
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
  async function readLayer() {
    // The same 20 middle rows as readEye, from both array layers.
    const pitch = Math.ceil((size * 4) / 256) * 256
    const buffer = gpuDevice.createBuffer({ size: pitch * 20 * 2, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ })
    const encoder = gpuDevice.createCommandEncoder()
    for (const i of [0, 1])
      encoder.copyTextureToBuffer(
        { texture: layerTexture, origin: [0, size / 2 - 10, i] },
        { buffer, offset: i * pitch * 20, bytesPerRow: pitch },
        [size, 20, 1],
      )
    gpuDevice.queue.submit([encoder.finish()])
    await buffer.mapAsync(GPUMapMode.READ)
    const all = new Uint8Array(buffer.getMappedRange())
    const eyes = [0, 1].map((i) => {
      const pixels = new Uint32Array(size * 20)
      for (let r = 0; r < 20; r++)
        pixels.set(new Uint32Array(all.slice(i * pitch * 20 + r * pitch, i * pitch * 20 + r * pitch + size * 4).buffer), r * size)
      const row = pixels.subarray(10 * size, 11 * size)
      return {
        colors: new Set(pixels).size,
        hash: pixels.reduce((a, b) => Math.imul(a ^ b, 16777619), 2166136261),
        edge: row.findIndex((c) => c !== row[0]),
      }
    })
    buffer.destroy()
    return eyes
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
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
        throw Error('Incomplete headset framebuffer')
    }
    getViewport(view) {
      return { x: view.eye === 'left' ? 0 : size, y: 0, width: size, height: size }
    }
  }
  Object.defineProperty(window, 'player', {
    get: () => current,
    set(p) {
      current = p
      tabFrame = p.frame.bind(p)
      p.frame = () => {}
    },
  })
  function prepare() {
    const stage = player.stage
    const render = stage.render
    stage.render = function (...args) {
      if (args[3]) renders++
      return render.apply(this, args)
    }
    // Inject GPU stalls without sleeping or mocking the presentation shader.
    for (const key of ['busy', 'pending']) {
      const get = Object.getOwnPropertyDescriptor(stage, key)?.get
      if (get)
        Object.defineProperty(stage, key, {
          get: () => (blocked ? (key === 'busy' ? true : 2) : get.call(stage)),
        })
    }
    tabFrame(performance.now())
  }
  function readEye(i) {
    // Sample the middle of the world away from the transient controls strip.
    const bytes = new Uint8Array(size * 20 * 4)
    gl.bindFramebuffer(gl.FRAMEBUFFER, session.renderState.baseLayer.framebuffer)
    gl.readPixels(i * size, size / 2 - 10, size, 20, gl.RGBA, gl.UNSIGNED_BYTE, bytes)
    const pixels = new Uint32Array(bytes.buffer)
    const row = pixels.subarray(10 * size, 11 * size)
    return {
      colors: new Set(pixels).size,
      hash: pixels.reduce((a, b) => Math.imul(a ^ b, 16777619), 2166136261),
      edge: row.findIndex((c) => c !== row[0]),
    }
  }
  const pose = (x, y, z, a = 0) => ({
    position: { x, y, z },
    orientation: { x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) },
  })
  function frame({
    x = false,
    y = false,
    a = false,
    b = false,
    stick = 0,
    rstick = 0,
    ly = 0,
    lean = 0,
    yaw = 0,
    stall = false,
    probe = false,
  }) {
    for (const [button, pressed] of [
      [left.gamepad.buttons[4], x],
      [left.gamepad.buttons[5], y],
      [right.gamepad.buttons[4], a],
      [right.gamepad.buttons[5], b],
    ])
      Object.assign(button, { pressed, value: Number(pressed) })
    left.gamepad.axes[2] = stick
    left.gamepad.axes[3] = ly
    right.gamepad.axes[2] = rstick
    const { depthNear: n = 0.04, depthFar: f = 1300 } = session.renderState
    // A WebGPU-compatible session gives clip depth [0, 1]: z01 = (z_gl + w) / 2.
    const zeroOne = session.enabledFeatures?.includes('webgpu')
    const views = [-1, 1].map((sign) => ({
      eye: sign < 0 ? 'left' : 'right',
      transform: pose(lean + 0.032 * sign, 1.6, 0, yaw),
      projectionMatrix: new Float32Array([
        1,
        0,
        0,
        0,
        0,
        1,
        0,
        0,
        sign * 0.014,
        0,
        (f + n) / (n - f),
        -1,
        0,
        0,
        (2 * f * n) / (n - f),
        0,
      ]),
    }))
    if (zeroOne)
      for (const view of views)
        for (let i = 2; i < 16; i += 4)
          view.projectionMatrix[i] = (view.projectionMatrix[i] + view.projectionMatrix[i + 1]) / 2
    const next = tick
    tick = null
    blocked = stall
    try {
      next((clock += 1000 / 72), {
        session,
        getViewerPose: () => ({ transform: pose(lean, 1.6, 0, yaw), views }),
        getPose: (s) => ({
          transform: pose(s === left.gripSpace || s === left.targetRaySpace ? -0.2 : 0.2, 1.33, -0.3),
        }),
      })
    } finally {
      blocked = false
    }
    if (!player.immersive || exits || !tick)
      throw Error(
        'Lost the active session at ' +
          location.hash +
          ': ' +
          document.querySelector('#error').textContent,
      )
    const { screenMode, menu, stats } = player.xr
    const result = (eyes) => ({
      screenMode,
      open: menu.open,
      selected: menu.selected,
      current: menu.current,
      renders: renders + (window.lucidGoose?.titan?.frames ?? 0),
      eyes,
      width: stats.width,
      height: stats.height,
      buffered: stats.buffered,
      gpu: !!stats.gpu,
    })
    if (!gl) {
      if (!layerTexture) throw Error('Neither an XRWebGLLayer nor a WebGPU projection layer')
      return probe ? readLayer().then(result) : result(null)
    }
    const eyes = probe ? [readEye(0), readEye(1)] : null
    const error = gl.getError()
    if (error !== gl.NO_ERROR) throw Error('XR GL error ' + error)
    return {
      screenMode,
      open: menu.open,
      selected: menu.selected,
      current: menu.current,
      renders: renders + (window.lucidGoose?.titan?.frames ?? 0),
      eyes,
      width: stats.width,
      height: stats.height,
      buffered: stats.buffered,
    }
  }
  let previousWorld
  window.tour = {
    beforeVisit() {
      previousWorld = player.world
    },
    changed: () => previousWorld !== player.world,
    prepare,
    frame,
    ready: () => !!tick && !!player.immersive,
    async exit() {
      await session.end()
      tabFrame(performance.now())
      return { sessions, exits, closed: !player.immersive && !tick }
    },
  }
}

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: [
    '--enable-unsafe-webgpu',
    // newer Chromium (1243) gives no WebGPU adapter headless without naming SwiftShader's
    '--use-webgpu-adapter=swiftshader',
    '--enable-unsafe-swiftshader',
    '--use-angle=swiftshader',
    '--use-vulkan=swiftshader',
    '--enable-features=Vulkan',
  ],
})
try {
  const page = await browser.newPage({
    viewport: { width: 860, height: 616 },
    hasTouch: true,
    userAgent: 'Mozilla/5.0 (Linux; Android 14; Quest 3) OculusBrowser/158.0',
  })
  const errors = []
  page.setDefaultTimeout(120000)
  page.on('pageerror', (e) => errors.push(e.message.slice(0, 500)))
  page.on('console', (m) => {
    if (m.type() === 'error' && errors.length < 5) errors.push(m.text().slice(0, 500))
  })
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url())
    const file = resolve(root, decodeURIComponent(url.pathname.slice(1)) || 'index.html')
    if (url.origin !== origin || !file.startsWith(root + sep) || !existsSync(file)) return route.abort()
    return route.fulfill({ path: file })
  })
  await page.addInitScript(headset, xrgpu)
  if (process.env.HEADSET === '1') {
    // The one-tap headset test (?bench=headset, src/bench/headset.js) on the stand-in session: tap Start, drive
    // the XR callbacks until the test leaves VR, check the report.
    const pageErrors = () => errors.filter((e) => !/Lost the active session/.test(e))
    await page.goto(origin + '/?offscreen&bench=headset#dragon')
    await page.waitForFunction(() => window.ready || !document.querySelector('#error').hidden)
    await page.evaluate(() => tour.prepare())
    await page.getByText('Start headset test').click()
    await page.waitForFunction(() => tour.ready())
    await page.evaluate(() => {
      window.__drive = setInterval(() => {
        try {
          if (tour.ready() && !player.stage.busy) tour.frame({})
        } catch {}
      }, 25)
    })
    await page.waitForFunction(() => /Headset test done/.test(document.querySelector('#bench-panel')?.textContent ?? ''), null, {
      timeout: 1800000,
      polling: 1000,
    })
    const text = await page.evaluate(() => document.querySelector('#bench-panel pre').textContent)
    console.log(text)
    assert.deepEqual(pageErrors(), [])
    assert.match(text, /^Lucid Goose headset test v1/)
    assert.doesNotMatch(text, /Error:/)
    const rows = text.split('\n').filter((l) => /^\d+ /.test(l))
    assert.equal(rows.length, 6, 'one line per tour step')
    assert.match(text, xrgpu ? /path gpu/ : /path copy/)
    console.log('Headset test: ' + rows.length + ' steps reported')
    await browser.close()
    process.exit(0)
  }
  async function idle() {
    // a stage that is being replaced (player.stageLost: a lost device) is null for a while: wait for the new one
    await page.waitForFunction(() => player.stage && !player.stage.busy)
    assert.deepEqual(errors, [])
    assert.ok(await page.isHidden('#error'), await page.textContent('#error'))
  }
  async function frame(input = {}) {
    const state = await page.evaluate((opts) => tour.frame(opts), input)
    await idle()
    return state
  }
  const held = (input = {}) => frame({ ...input, stall: true, probe: true })
  async function checkView(screen, label) {
    const { renders } = await held()
    const count = screen ? 1 : 2
    let state
    for (let i = 0; i < 24; i++) {
      state = await frame()
      if (state.renders > renders) break
    }
    assert.equal(state.renders - renders, count, 'Expected one scene submission per source view')
    assert.equal(state.screenMode, screen)
    for (let i = 0; i < 24; i++) {
      state = await held()
      if (state.eyes.every((eye) => eye.colors > 64)) break
      await page.waitForTimeout(10)
    }
    const [left, right] = state.eyes
    assert.ok(left.colors > 64 && right.colors > 64, label + ' has a blank eye')
    assert.notEqual(left.hash, right.hash, 'Identical left/right images')
    if (buffered) assert.equal(state.buffered, true)
    assert.equal(!!state.gpu, xrgpu, xrgpu ? 'Not on the WebGPU layer path' : 'Unexpected WebGPU layer path')
    if (screen) {
      assert.ok(state.width >= 960 && state.height >= 540, 'Virtual screen fell to emergency resolution')
      assert.ok(left.edge > 10 && right.edge > 10, 'Missing virtual screen border')
    }
    const moved = await held(screen ? { lean: 0.24 } : { yaw: 0.105 })
    assert.equal(moved.renders, state.renders, 'Submitted another scene while the GPU was busy')
    for (const [i, eye] of moved.eyes.entries()) {
      assert.notEqual(eye.hash, state.eyes[i].hash, 'Head movement froze during a GPU stall')
      if (screen) assert.ok(eye.edge < state.eyes[i].edge - 4, 'Panel did not remain world-locked')
    }
    console.log(label, screen ? 'screen' : 'stereo', state.width + '×' + state.height, 'reprojected')
  }
  // distance: menu steps from the current item; left out, it is read from the menu (the world list changes)
  async function select(id, distance) {
    distance ??= await page.evaluate((id) => player.xr.menu.items.findIndex((i) => i.id === id) - player.xr.menu.current, id)
    const start = await held({ x: true })
    assert.ok(start.open)
    assert.equal(start.selected, start.current)
    await held()
    for (let n = 0; n < Math.abs(distance); n++) {
      const next = await held({ stick: Math.sign(distance) })
      assert.equal(next.selected, start.current + Math.sign(distance) * (n + 1))
      await held()
    }
    await page.evaluate(() => tour.beforeVisit())
    await held({ a: true })
    await page.waitForFunction(
      (id) =>
        (window.ready && tour.changed() && location.hash.split('?')[0] === '#' + id) ||
        !document.querySelector('#error').hidden,
      id,
    )
    await idle()
    const arrived = await held()
    assert.equal(arrived.open, false)
    assert.equal(arrived.current, start.current + distance)
    assert.equal(arrived.selected, arrived.current)
    if (id === 'expedition') {
      await page.waitForFunction(() => lucidGoose.titan.status === 'running')
      assert.equal(await page.evaluate(() => lucidGoose.titan.renderer), 'compact')
    }
    await checkView(true, id)
  }
  await page.goto(
    origin +
      '/?offscreen' +
      (buffered ? '&xr=buffer' : '') +
      '#dragon',
  )
  await page.waitForFunction(() => window.ready || !document.querySelector('#error').hidden)
  // The comfort setting (Settings: VR, Stereo motion), as a person sets it.
  await page.evaluate((fixed) => {
    const s = document.querySelector('#xr-origin')
    s.value = fixed ? 'fixed' : 'follow'
    s.dispatchEvent(new Event('change'))
  }, fixed)
  await page.evaluate(() => tour.prepare())
  await idle()
  assert.equal(await page.evaluate(() => player.stage.fieldMode), 'portable')
  await page.tap('#world-xr')
  await page.waitForFunction(() => tour.ready() || !document.querySelector('#error').hidden)
  await idle()
  await checkView(true, 'dragon')
  await select('donkey', 1)
  assert.equal((await held({ y: true })).screenMode, false)
  await checkView(false, 'donkey')
  assert.equal(await page.evaluate(() => player.xr.originFixed), fixed)
  if (fixed) {
    // A flick moves the origin once and blanks the eyes until a new pair.
    const flick = await held({ rstick: 1 })
    for (const eye of flick.eyes) assert.ok(eye.colors <= 2, 'No blink after a right-stick step')
    await held()
    await checkView(false, 'donkey after a step')
  }
  assert.equal((await held({ y: true })).screenMode, true)
  await checkView(true, 'donkey')
  if (process.env.ALL_WORLDS === '1') {
    for (const id of ['frontier', 'splats', 'drift', 'rookstorm']) await select(id, 1)
  } else {
    // the distance in the menu, read from it: the world list changes (#arctic and #sparring retired, new worlds)
    await select('rookstorm')
  }
  assert.equal(await page.evaluate(() => player.world.rooks.duel.castSerial), 0, 'Menu cast a spell')
  if (process.env.TITANCITY === '1') {
    // #titancity in the headset (docs/titan-world-20261214.md section 11.15): what #expedition's XR branches did.
    // the city's first frames take minutes in software WebGPU (its shaders compile on the first frame)
    page.setDefaultTimeout(900000)
    await select('titancity')
    const where = () => page.evaluate(() => ({ eye: player.camera.position.toArray(), target: player.controls.target.toArray(), up: player.camera.up.toArray() }))
    const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
    // stereo: A is the next stop of the Grand tour, as a cut; B the last one
    assert.equal((await held({ y: true })).screenMode, false)
    await held()
    const s0 = await where()
    await held({ a: true })
    await held()
    const s1 = await where()
    assert.ok(gap(s0.target, s1.target) > 1, 'A did not go to the next stop')
    await held({ a: true })
    await held()
    const s2 = await where()
    await held({ b: true })
    await held()
    const s3 = await where()
    assert.ok(gap(s3.target, s1.target) < 1e-6 * Math.max(1, Math.hypot(...s1.target)), 'B did not go back to the last stop')
    // the left stick moves over the ground: continuous (rate-limited) when following, one step and a blink when fixed
    const m0 = await where()
    if (fixed) {
      const flick = await held({ ly: -1 })
      for (const eye of flick.eyes) assert.ok(eye.colors <= 2, 'No blink after a left-stick step')
      await held()
    } else for (let i = 0; i < 24; i++) await frame({ ly: -1 })
    await held()
    const m1 = await where()
    assert.ok(gap(m0.target, m1.target) > 0, 'the left stick did not move the view')
    console.log('titancity: A', gap(s0.target, s1.target).toFixed(0), 'B back', gap(s3.target, s1.target).toExponential(1), 'left stick', gap(m0.target, m1.target).toFixed(3), 'up', m1.up.map((v) => v.toFixed(3)).join(','), s2 ? '' : '')
    assert.equal((await held({ y: true })).screenMode, true)
    await select('dragon')
    page.setDefaultTimeout(120000)
  } else if (process.env.TITAN === '1') {
    await select('expedition', 1)
    const current = await page.evaluate(() => lucidGoose.titan.call('get_view').place)
    await held({ a: true })
    await held()
    assert.notEqual(await page.evaluate(() => lucidGoose.titan.call('get_view').place), current)
    await select('dragon')
  } else if (process.env.ALL_WORLDS === '1') {
    if (process.env.EXTRAS === '1') {
      for (const id of [
        'expedition',
        'london',
        'patrol',
        'fox',
        'gull',
        'crumble',
        'crumble',
        'rookstorm',
        'lucid/ablation/whale-parametric-v3',
      ])
        await select(id, 1)
      await select('titan', -19)
    } else await select('titan', -10)
    for (const id of ['london', 'rig', 'dragon']) await select(id, 1)
  } else await select('dragon')
  await held({ x: true })
  await held()
  assert.equal((await held({ x: true })).open, false)
  assert.deepEqual(await page.evaluate(() => tour.exit()), { sessions: 1, exits: 1, closed: true })
  await idle()
  // The report as Settings -> Copy performance report builds it.
  await page.evaluate(() => {
    navigator.clipboard.writeText = () => Promise.reject(Error('test'))
    document.querySelector('#copy-stats').click()
  })
  await page.waitForFunction(() => !document.querySelector('#perf-text').hidden)
  const report = await page.inputValue('#perf-text')
  assert.match(report, /Frame timing/)
  assert.match(report, /Headset CPU encode and submit/)
  // quest-xr.js: 90 Hz requested where listed; draw and triangle counts per eye.
  assert.match(report, /90 Hz of 72\/90/)
  assert.match(report, xrgpu ? /WebGPU layer \(XRGPUBinding/ : /path copy/)
  assert.match(report, /Headset draw calls per eye · median \d+/)
  assert.match(report, /Headset triangles per eye/)
  console.log(report)
  assert.ok(await page.isVisible('#world-xr'))
  console.log(
    'One session, in-headset scene selection, mode switch, recovery under GPU stalls and exit passed',
  )
} finally {
  await browser.close()
}
