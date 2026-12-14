// After npm run build: node scripts/rook-xr-browser.mjs [SITE_ROOT and CHROMIUM optional].
// Only headset hardware and timing are simulated. Use the actual WebGPU scene,
// XR presentation shaders, canvas uploads and a real two-eye GL framebuffer.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const root = resolve(process.env.SITE_ROOT || fileURLToPath(new URL('../dist', import.meta.url)))
assert.ok(existsSync(resolve(root, 'index.html')), 'Build dist before testing XR')
const origin = 'https://lg.test'
const screenMode = process.env.SCREEN === '1'

function headset(screenMode) {
  const size = 256
  const space = new EventTarget()
  const buttons = Array.from({ length: 6 }, () => ({ pressed: false, value: 0 }))
  const pulses = []
  const controller = {
    handedness: 'right',
    targetRaySpace: {},
    gripSpace: {},
    gamepad: {
      buttons,
      mapping: 'xr-standard',
      connected: true,
      hapticActuators: [
        {
          pulse: (strength, ms) => {
            pulses.push([strength, ms])
          },
        },
      ],
    },
  }
  let tick,
    requested = false,
    time = 1000,
    current,
    flat,
    gl,
    uploads = []
  const session = Object.assign(new EventTarget(), {
    inputSources: [controller],
    visibilityState: 'visible',
    renderState: {},
    requestReferenceSpace: async () => space,
    updateRenderState(state) {
      Object.assign(this.renderState, state)
    },
    requestAnimationFrame(cb) {
      tick = cb
    },
    async end() {
      tick = null
      this.dispatchEvent(new Event('end'))
    },
  })
  Object.defineProperty(navigator, 'xr', {
    value: {
      isSessionSupported: async (mode) => mode === 'immersive-vr',
      async requestSession(mode) {
        requested = true
        if (mode !== 'immersive-vr') throw Error('Wrong session type')
        return session
      },
    },
  })
  // Headless Chromium has no headset adapter for makeXRCompatible.
  const getContext = HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext = function (kind, options) {
    if (kind !== 'webgl' || !options?.xrCompatible) return getContext.call(this, kind, options)
    const ctx = getContext.call(this, kind, { ...options, xrCompatible: false })
    ctx.makeXRCompatible = async () => {}
    return ctx
  }
  window.XRWebGLLayer = class {
    constructor(s, context) {
      if (s !== session) throw Error('Wrong session')
      gl = context
      this.framebuffer = gl.createFramebuffer()
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.framebuffer)
      const color = gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D, color)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 2 * size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, color, 0)
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
        throw Error('Bad XR framebuffer')
      const upload = gl.texSubImage2D.bind(gl)
      gl.texSubImage2D = (...args) => {
        uploads.push(args.at(-1))
        upload(...args)
      }
    }
    getViewport(view) {
      return { x: view.eye === 'left' ? 0 : size, y: 0, width: size, height: size }
    }
  }
  Object.defineProperty(window, 'player', {
    get: () => current,
    set(player) {
      current = player
      flat = player.frame.bind(player)
      player.frame = () => {}
    },
  })
  function measure(canvas, i) {
    const pixels = new Uint8Array(size * size * 4)
    gl.readPixels(i * size, 0, size, size, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
    if (gl.getError() !== gl.NO_ERROR) throw Error('Failed GL readback')
    if (screenMode) {
      const rgba = new Uint32Array(pixels.buffer)
      const w = size / 2
      const background = rgba[0]
      if (rgba[w * size + w] === background || rgba[w] !== background)
        throw Error('Expected a projected panel with visible top margin')
      return {
        colors: new Set(rgba).size,
        hash: rgba.reduce((a, b) => Math.imul(a ^ b, 16777619), 2166136261),
      }
    }
    // Compare the top-down WebGPU canvas to the bottom-up GL readback.
    const probe = document.createElement('canvas')
    probe.width = probe.height = size
    const ctx = probe.getContext('2d')
    ctx.drawImage(canvas, 0, 0, size, size)
    const expected = ctx.getImageData(0, 0, size, size).data
    let correct = 0,
      inverted = 0
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size * 4; x++) {
        if (x % 4 === 3) continue
        const j = y * size * 4 + x
        correct += Math.abs(expected[j] - pixels[(size - 1 - y) * size * 4 + x])
        inverted += Math.abs(expected[j] - pixels[j])
      }
    const rgba = new Uint32Array(pixels.buffer)
    return {
      colors: new Set(rgba).size,
      hash: rgba.reduce((a, b) => Math.imul(a ^ b, 16777619), 2166136261),
      correct,
      inverted,
    }
  }
  window.xrTest = {
    prepare() {
      for (let i = 0; i < 60; i++) player.world.step(1 / 30)
      flat(performance.now())
      return player.world.scene.children.length
    },
    ready: () => !!tick && !!player.immersive,
    settled: () => requested && !document.querySelector('#rook-xr').disabled,
    frame({ trigger = false, grip = false, z = -0.28, yaw = 0, lean = 0, tracked = true }) {
      buttons[screenMode ? 4 : 0].pressed = trigger
      buttons[screenMode ? 5 : 1].pressed = grip
      const { depthNear: n, depthFar: f } = session.renderState
      const pose = (x, y, z, a = 0) => ({
        position: { x, y, z },
        orientation: { x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) },
      })
      const views = [-1, 1].map((sign) => ({
        eye: sign < 0 ? 'left' : 'right',
        transform: pose(lean + 0.032 * sign, 1.6, 0),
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
      const frame = {
        session,
        getViewerPose: () => (tracked ? { transform: pose(lean, 1.6, 0), views } : null),
        getPose: () => ({ transform: pose(0.19, 1.33, z, yaw) }),
      }
      uploads = []
      const next = tick
      tick = null
      next((time += 50), frame)
      if (!player.immersive)
        throw Error(document.querySelector('#rook-cue').textContent || 'Session ended unexpectedly')
      const game = player.world.rooks.duel,
        spell = game.spells[0]
      return {
        eyes:
          screenMode && uploads.length === 1
            ? [measure(uploads[0], 0), measure(uploads[0], 1)]
            : uploads.map(measure),
        count: uploads.length,
        charging: game.charging,
        serial: game.castSerial,
        power: spell.power,
        ward: spell.ward,
        active: spell.active,
        target: spell.to.toArray(),
        time: game.time,
        pulses,
      }
    },
    async exit() {
      await session.end()
      flat(performance.now())
      return {
        closed: !player.immersive && !player.world.rooks.immersive,
        children: player.world.scene.children.length,
      }
    },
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
  const page = await browser.newPage({ viewport: { width: 720, height: 616 }, hasTouch: true })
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
  await page.addInitScript(headset, screenMode)
  const idle = async () => {
    await page.waitForFunction(() => !player.stage.busy, null, { timeout: 90000 })
    assert.deepEqual(errors, [])
    assert.ok(await page.isHidden('#error'), await page.textContent('#error'))
  }
  async function step(input = {}) {
    const state = await page.evaluate((opts) => xrTest.frame(opts), input)
    await idle()
    if (input.tracked === false) assert.deepEqual(state.eyes, [])
    else {
      assert.equal(state.count, screenMode ? 1 : 2)
      assert.equal(state.eyes.length, 2)
      for (const eye of state.eyes) {
        assert.ok(eye.colors > 64, 'Empty XR image')
        if (!screenMode) assert.ok(eye.correct < eye.inverted, 'XR image flipped or stale')
      }
      assert.notEqual(state.eyes[0].hash, state.eyes[1].hash, 'Identical left and right images')
    }
    return state
  }
  await page.goto(origin + '/?offscreen#rookstorm')
  await page.waitForFunction(() => window.ready, null, { timeout: 90000 })
  const children = await page.evaluate(() => xrTest.prepare())
  await idle()
  if (screenMode) {
    await page.tap('#rook-towers')
    await page.tap('#rook-screen')
  } else await page.tap('#rook-xr')
  await page.waitForFunction(() => xrTest.settled() || !document.querySelector('#error').hidden)
  await idle()
  assert.ok(await page.evaluate(() => xrTest.ready()), await page.textContent('#rook-cue'))
  const start = await step()
  console.log('XR stereo readback', start.eyes)
  const held = await step({ trigger: true, lean: 0.08 })
  assert.ok(held.charging)
  assert.notEqual(start.eyes[0].hash, held.eyes[0].hash)
  const lost = await step({ tracked: false })
  assert.equal(lost.time, held.time)
  assert.equal(lost.charging, false)
  const resumed = await step()
  assert.equal(resumed.serial, start.serial, 'Tracking loss cast a spell')
  assert.ok((await step({ trigger: true, z: -0.17 })).charging)
  await page.evaluate(() => {
    for (let i = 0; i < 78; i++) player.world.step(1 / 30)
  })
  const charged = await step({ trigger: true, z: -0.17 })
  assert.ok(charged.charging)
  assert.equal(await page.evaluate(() => player.world.rooks.duel.power), 1)
  const cast = await step({ z: -0.39 })
  assert.ok(cast.active && cast.power === 1 && cast.serial === start.serial + 1)
  const guided = await step({ grip: true, yaw: 0.24 })
  if (screenMode)
    assert.deepEqual(guided.target, cast.target, 'Moving a pointer diverted the auto-aimed throw')
  else assert.notDeepEqual(guided.target, cast.target)
  assert.ok(guided.ward > 0 && guided.pulses.length >= 2)
  const exit = await page.evaluate(() => xrTest.exit())
  await idle()
  assert.ok(exit.closed)
  assert.equal(exit.children, children)
  assert.ok(await page.isVisible('#rook-cast'))
  console.log(
    screenMode
      ? 'Projected screen, single-render stereo pair, tracking loss, Touch A/B, auto-aim, haptics and exit passed'
      : 'XR entry, stereo, tracking loss, controller throw, guidance, ward, haptics and exit passed',
  )
} finally {
  await browser.close()
}
