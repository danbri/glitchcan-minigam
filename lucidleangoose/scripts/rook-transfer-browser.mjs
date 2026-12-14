// Run node scripts/rook-transfer-browser.mjs to exercise the fallback with
// real WebGPU textures, mapped buffers and the headset blit shaders. Only
// the XR runtime and the deliberately failed canvas transfer are simulated.
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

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
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.route('**/*', (route) => {
    const { pathname } = new URL(route.request().url())
    if (pathname === '/') return route.fulfill({ contentType: 'text/html', body: '<!doctype html>' })
    if (!['/rook-present.js', '/rook-readback.js'].includes(pathname)) return route.abort()
    return route.fulfill({ path: fileURLToPath(new URL('../src/engine' + pathname, import.meta.url)) })
  })
  await page.goto('https://lg.test/')
  const results = await page.evaluate(async () => {
    const { createPresentation } = await import('/rook-present.js')
    const adapter = await navigator.gpu.requestAdapter()
    const device = await adapter.requestDevice()
    const failures = []
    device.addEventListener('uncapturederror', (e) => failures.push(e.error.message))
    const getContext = HTMLCanvasElement.prototype.getContext
    const size = 130
    const session = {
      updateRenderState({ baseLayer }) {
        this.baseLayer = baseLayer
      },
    }
    const views = [{ eye: 'left' }, { eye: 'right' }]
    let gl, scenario, attempts, uploaded
    HTMLCanvasElement.prototype.getContext = function (kind, opts) {
      if (kind === 'webgpu' && scenario === 'missing') return null
      if (kind !== 'webgl') return getContext.call(this, kind, opts)
      gl = getContext.call(this, kind, { ...opts, xrCompatible: false })
      gl.makeXRCompatible = async () => {}
      return gl
    }
    window.XRWebGLLayer = class {
      constructor() {
        this.framebuffer = gl.createFramebuffer()
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.framebuffer)
        const color = gl.createTexture()
        gl.bindTexture(gl.TEXTURE_2D, color)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, size * 2, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, color, 0)
        const upload = gl.texSubImage2D.bind(gl)
        const getError = gl.getError.bind(gl)
        let code
        gl.texSubImage2D = (...args) => {
          if (scenario !== 'panel-direct' && args.at(-1) instanceof HTMLCanvasElement) {
            attempts++
            code = gl.INVALID_OPERATION
            return
          }
          uploaded++
          if (scenario === 'both') code = gl.INVALID_VALUE
          else upload(...args)
        }
        gl.getError = () => {
          if (!code) return getError()
          const e = code
          code = null
          return e
        }
      }
      getViewport(view) {
        return { x: view.eye === 'left' ? 0 : size, y: 0, width: size, height: size }
      }
    }
    const rows = []
    for (const mode of ['upload', 'missing', 'forced', 'both']) {
      scenario = mode
      attempts = uploaded = 0
      const format = mode === 'missing' ? 'rgba8unorm' : 'bgra8unorm'
      const display = await createPresentation(session, device, format, mode === 'forced')
      const draw = (view, target) => {
        const encoder = device.createCommandEncoder()
        const pass = encoder.beginRenderPass({
          colorAttachments: [
            {
              view: target.texture.createView(),
              loadOp: 'clear',
              storeOp: 'store',
              clearValue: view.eye === 'left' ? [1, 0, 0, 1] : [0, 0, 1, 1],
            },
          ],
        })
        pass.end()
        device.queue.submit([encoder.finish()])
      }
      try {
        let error = ''
        for (let i = 0; i < 120 && uploaded < 2; i++) {
          try {
            display.present({}, views, draw)
          } catch (e) {
            error = e.message
            break
          }
          await device.queue.onSubmittedWorkDone()
          await new Promise((resolve) => setTimeout(resolve, 4))
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER, session.baseLayer.framebuffer)
        const pixels = views.map((v, i) => {
          const data = new Uint8Array(4)
          gl.readPixels(i * size + 5, 8, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, data)
          return [...data]
        })
        rows.push({ mode, attempts, uploaded, pixels, error, status: display.status })
      } finally {
        display.dispose()
        display.dispose()
      }
    }
    const screens = []
    for (const mode of ['panel-direct', 'panel-recover', 'panel-buffer']) {
      scenario = mode
      attempts = uploaded = 0
      const display = await createPresentation(
        session,
        device,
        'rgba8unorm',
        mode === 'panel-buffer',
        true,
      )
      const pose = (x) => ({ position: { x, y: 1.6, z: 0 }, orientation: { x: 0, y: 0, z: 0, w: 1 } })
      const projectionMatrix = new Float32Array([
        1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1.002, -1, 0, 0, -0.2, 0,
      ])
      const sample = async (x) => {
        const stereo = views.map((view, i) => ({
          ...view,
          projectionMatrix,
          transform: pose(x + (i - 0.5) * 0.064),
        }))
        const before = uploaded
        for (let i = 0; i < 40 && uploaded === before; i++) {
          let renders = 0
          display.present(
            {},
            stereo,
            (_view, target) => {
              if (++renders !== 1 || target.width * 9 !== target.height * 16)
                throw Error('Expected exactly one widescreen render')
              const encoder = device.createCommandEncoder()
              encoder
                .beginRenderPass({
                  colorAttachments: [
                    {
                      view: target.texture.createView(),
                      loadOp: 'clear',
                      storeOp: 'store',
                      clearValue: [1, 0, 0, 1],
                    },
                  ],
                })
                .end()
              device.queue.submit([encoder.finish()])
            },
            pose(x),
          )
          await device.queue.onSubmittedWorkDone()
          await new Promise((resolve) => setTimeout(resolve, 4))
        }
        if (uploaded !== before + 1) throw Error('Expected one panel upload')
        const pixels = new Uint8Array(size * 2 * size * 4)
        gl.readPixels(0, 0, size * 2, size, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
        return views.map((_, i) => {
          const bright = []
          for (let j = 0; j < size; j++) {
            if (pixels[(size * size + i * size + j) * 4] > 225) bright.push(j)
            if (pixels[(i * size + j) * 4] > 10) throw Error('Expected cleared panel background')
          }
          if (bright.length < 95 || bright.length > 105)
            throw Error('Unexpected projected width ' + bright.length)
          return (bright[0] + bright.at(-1)) / 2
        })
      }
      try {
        const initial = await sample(0)
        const lean = await sample(0.35)
        display.reset()
        const reset = await sample(0.35)
        screens.push({ mode, initial, lean, reset, status: display.status })
      } finally {
        display.dispose()
      }
    }
    await device.queue.onSubmittedWorkDone()
    device.destroy()
    return { rows, failures, screens }
  })
  assert.deepEqual(errors, [])
  assert.deepEqual(results.failures, [])
  for (const screen of results.screens) {
    console.log(screen.mode, screen.status, screen.initial, screen.lean, screen.reset)
    assert.ok(screen.initial[0] > screen.initial[1], 'No stereo disparity')
    assert.deepEqual(screen.initial, screen.reset)
    assert.ok(screen.initial[0] - screen.lean[0] > 8, 'Panel followed head motion')
    assert.match(screen.status, screen.mode === 'panel-direct' ? /WebGPU canvas/ : /WebGPU buffer/)
  }
  for (const row of results.rows) {
    console.log(row.mode, row.status, row.error || row.pixels)
    assert.match(row.status, /WebGPU buffer/)
    assert.equal(row.attempts, ['missing', 'forced'].includes(row.mode) ? 0 : 1)
    if (row.mode === 'both') {
      assert.match(row.error, /0x0502.*0x0501/)
      continue
    }
    assert.equal(row.error, '')
    assert.equal(row.uploaded, 2)
    assert.deepEqual(row.pixels, [
      [255, 0, 0, 255],
      [0, 0, 255, 255],
    ])
  }
} finally {
  await browser.close()
}
