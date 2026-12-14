// node scripts/xr-reprojection-browser.mjs. Use a real WebGPU queue and GL
// shaders with a simulated two-eye surface. No server or headset needed.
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
  await page.route('**/*', (route) => {
    const { pathname } = new URL(route.request().url())
    if (pathname === '/') return route.fulfill({ contentType: 'text/html', body: '<!doctype html>' })
    if (!['/rook-present.js', '/rook-readback.js'].includes(pathname)) return route.abort()
    return route.fulfill({ path: fileURLToPath(new URL('../src/engine' + pathname, import.meta.url)) })
  })
  await page.goto('https://lg.test/')
  const result = await page.evaluate(async () => {
    const { createPresentation } = await import('/rook-present.js')
    const device = await (await navigator.gpu.requestAdapter()).requestDevice()
    const errors = []
    device.addEventListener('uncapturederror', ({ error }) => errors.push(error.message))
    const getContext = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (kind, opts) {
      if (kind !== 'webgl') return getContext.call(this, kind, opts)
      const gl = getContext.call(this, kind, { ...opts, xrCompatible: false })
      gl.makeXRCompatible = async () => {}
      return gl
    }
    const size = 192
    window.XRWebGLLayer = class {
      constructor(session, gl) {
        this.framebuffer = gl.createFramebuffer()
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.framebuffer)
        const color = gl.createTexture()
        gl.bindTexture(gl.TEXTURE_2D, color)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, size * 2, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, color, 0)
      }
      getViewport({ eye }) {
        return { x: eye === 'left' ? 0 : size, y: 0, width: size, height: size }
      }
    }
    const pose = (x, yaw) => ({
      position: { x, y: 1.6, z: 0 },
      orientation: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) },
    })
    const views = (x, yaw) =>
      [-1, 1].map((sign) => ({
        eye: sign < 0 ? 'left' : 'right',
        transform: pose(x + sign * 0.032, yaw),
        projectionMatrix: new Float32Array([
          1,
          0,
          0,
          0,
          0,
          1,
          0,
          0,
          sign * 0.024,
          0,
          -1.002,
          -1,
          0,
          0,
          -0.2,
          0,
        ]),
      }))
    const rows = []
    for (const buffered of [false, true]) {
      const display = await createPresentation(
        { updateRenderState() {} },
        device,
        'bgra8unorm',
        buffered,
        true,
      )
      const { gl, stats } = display
      display.setDeferred(true)
      let renders = 0
      const draw = (view, target) => {
        renders++
        const encoder = device.createCommandEncoder()
        encoder
          .beginRenderPass({
            colorAttachments: [
              {
                view: target.texture.createView(),
                loadOp: 'clear',
                storeOp: 'store',
                clearValue: view.eye === 'left' ? [1, 0, 0, 1] : [0, 1, 0, 1],
              },
            ],
          })
          .end()
        device.queue.submit([encoder.finish()])
      }
      function sample(x = 0, yaw = 0) {
        display.reproject(views(x, yaw), pose(x, yaw))
        const pixels = new Uint8Array(size * 2 * 4)
        gl.readPixels(0, size / 2, size * 2, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
        if (gl.getError() !== gl.NO_ERROR) throw Error('GL reprojection failed')
        return [0, 1].map((i) => {
          const bright = []
          for (let j = 0; j < size; j++) {
            if (pixels[4 * (i * size + j) + (stats.screenMode ? 0 : i)] > 245) bright.push(j)
          }
          return [bright[0], bright.length]
        })
      }
      async function render() {
        if (!display.present({}, views(0, 0), draw, pose(0, 0)))
          throw Error('Expected a scene submission')
        if (!display.pending || display.present({}, views(0, 0), draw, pose(0, 0)))
          throw Error('Scene queued behind a pending frame')
        await device.queue.onSubmittedWorkDone()
        // Let the browser present the canvases before importing them into GL.
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
        for (let n = 0; n < 40 && display.pending; n++) await new Promise(requestAnimationFrame)
      }
      try {
        await render()
        const panel = sample(),
          lean = sample(0.4)
        const panelSize = [stats.width, stats.height]
        display.setScreenMode(false)
        const cleared = sample()
        display.setScale(0.8)
        await render()
        const stereo = sample(),
          gentle = sample(0, 0.03),
          rotated = sample(0, 0.18)
        await render()
        display.reset()
        const stale = sample()
        rows.push({
          buffered,
          panel,
          lean,
          panelSize,
          cleared,
          stereo,
          gentle,
          rotated,
          renders,
          stale,
          stats: { ...stats },
        })
      } finally {
        display.dispose()
      }
    }
    await device.queue.onSubmittedWorkDone()
    device.destroy()
    return { rows, errors }
  })
  assert.deepEqual(result.errors, [])
  for (const {
    buffered,
    panel,
    lean,
    panelSize,
    cleared,
    stereo,
    gentle,
    rotated,
    renders,
    stale,
    stats,
  } of result.rows) {
    console.log(buffered ? 'Buffer' : 'Canvas', { panel, lean, stereo, rotated, stats })
    assert.equal(stats.buffered, buffered)
    assert.equal(renders, 5)
    assert.equal(stats.renders, 3)
    assert.equal(stats.uploads, 2)
    assert.deepEqual(panelSize, [1024, 576])
    for (const i of [0, 1]) {
      assert.ok(panel[i][1] > 145 && panel[i][1] < 155)
      assert.ok(panel[i][0] - lean[i][0] > 12)
      assert.equal(cleared[i][1], 0)
      assert.equal(stale[i][1], 0)
      assert.deepEqual(stereo[i], [0, 192])
      assert.deepEqual(gentle[i], [0, 192], 'A gentle turn should stay inside the guard band')
      assert.ok(rotated[i][0] > 20 && rotated[i][0] < 45)
      assert.ok(rotated[i][1] > 145)
    }
  }
} finally {
  await browser.close()
}
