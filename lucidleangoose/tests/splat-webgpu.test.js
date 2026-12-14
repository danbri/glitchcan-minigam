// Opt-in readback test. All modules are served out of the checkout.
import test from 'node:test'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'

test(
  'Gaussian proxies preserve filtered coverage in WebGPU',
  { skip: !process.env.MERIDIAN_WEBGPU },
  async () => {
    const { chromium } = await import('playwright')
    const browser = await chromium.launch({
      executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
      args: ['--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
    })
    try {
      const page = await browser.newPage()
      await page.route('**/*', (route) => {
        const { origin, pathname } = new URL(route.request().url())
        if (origin !== 'https://goose.test') return route.abort()
        if (pathname === '/')
          return route.fulfill({
            contentType: 'text/html',
            body: '<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js"}}</script>',
          })
        if (!/^\/(src\/(engine|worlds)|node_modules\/three\/build)\/[\w.-]+\.js$/.test(pathname))
          return route.abort()
        return route.fulfill({
          path: fileURLToPath(new URL('..' + pathname, import.meta.url)),
          contentType: 'text/javascript',
        })
      })
      await page.goto('https://goose.test/')
      const output = await page.evaluate(async () => {
        const { Scene, PerspectiveCamera, WebGPUCoordinateSystem, Matrix4 } = await import('three')
        const { createSplats } = await import('/src/engine/splats.js')
        const { createSplatsGPU } = await import('/src/engine/gpu-splats.js')
        const { DEPTH_CLEAR, DEPTH_FORMAT, reverseDepth } = await import('/src/engine/depth.js')
        const adapter = await navigator.gpu.requestAdapter()
        const device = await adapter.requestDevice()
        device.pushErrorScope('validation')
        const format = 'rgba8unorm',
          depthFormat = DEPTH_FORMAT
        const gpu = createSplatsGPU(device, format, depthFormat)
        const size = 256
        const texture = device.createTexture({
          size: [size, size],
          format,
          usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
        })
        const depth = device.createTexture({
          size: [size, size],
          format: depthFormat,
          usage: GPUTextureUsage.RENDER_ATTACHMENT,
        })
        const buffer = device.createBuffer({
          size: 4 * size * size,
          usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
        })
        const camera = new PerspectiveCamera(60, 1, 0.1, 500)
        camera.coordinateSystem = WebGPUCoordinateSystem
        camera.position.z = 40
        camera.updateProjectionMatrix()
        camera.updateMatrixWorld()
        const vp = new Matrix4().multiplyMatrices(reverseDepth(camera.projectionMatrix.clone()), camera.matrixWorldInverse)
        const scene = new Scene()
        const rows = new Float32Array(16384 * 14)
        for (let i = 0; i < 16384; i++) {
          const t = i >> 5
          rows.set(
            [
              ((t % 32) - 15.5) * 1.15,
              ((t >> 5) - 7.5) * 1.15,
              0,
              0,
              0,
              0,
              1,
              0.01,
              0.01,
              0.01,
              1,
              0.5,
              0.25,
              0.8,
            ],
            i * 14,
          )
        }
        async function draw() {
          const encoder = device.createCommandEncoder()
          const pass = encoder.beginRenderPass({
            colorAttachments: [
              {
                view: texture.createView(),
                loadOp: 'clear',
                storeOp: 'store',
                clearValue: [0, 0, 0, 0],
              },
            ],
            depthStencilAttachment: {
              view: depth.createView(),
              depthLoadOp: 'clear',
              depthStoreOp: 'discard',
              depthClearValue: DEPTH_CLEAR,
            },
          })
          gpu.draw(pass, { camera, scene, vp, width: size, height: size })
          pass.end()
          encoder.copyTextureToBuffer({ texture }, { buffer, bytesPerRow: 4 * size }, [size, size])
          device.queue.submit([encoder.finish()])
          await buffer.mapAsync(GPUMapMode.READ)
          let red = 0
          const pixels = new Uint8Array(buffer.getMappedRange())
          for (let i = 0; i < pixels.length; i += 4) red += pixels[i]
          buffer.unmap()
          return { red, ...gpu.stats }
        }
        // A wide splat beside the near plane must stay outside the view,
        // including when its perspective derivative would span the image.
        const lateral = createSplats([100, 0, 39.8, 0, 0, 0, 1, 1, 1, 1, 1, 0, 0, 1])
        scene.add(lateral)
        const outside = await draw()
        scene.remove(lateral)
        scene.add(createSplats(rows))
        const before = await draw()
        let after
        for (let i = 0; i < 64; i++) {
          after = await draw()
          if (after.mergedTiles) break
        }
        const validation = (await device.popErrorScope())?.message
        gpu.dispose()
        device.destroy()
        return { outside, before, after, validation }
      })
      assert.equal(output.validation, undefined)
      assert.equal(output.outside.red, 0)
      const { before, after } = output
      assert.equal(before.visible, 16384)
      assert.equal(after.visible, 512)
      assert.ok(before.red > 0)
      assert.ok(Math.abs(1 - after.red / before.red) < 0.12, JSON.stringify(output))
    } finally {
      await browser.close()
    }
  },
)
