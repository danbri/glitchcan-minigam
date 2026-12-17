// Compare black RGBA against both forms of single-channel coverage.
// Run with CHROMIUM=/usr/bin/chromium node scripts/check-alpha-format.mjs.
import { chromium } from 'playwright'
import { fileURLToPath } from 'node:url'

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
try {
  // Keep the test offline while giving the page a secure origin for WebGPU.
  const origin = 'https://meridian.test'
  const page = await browser.newPage()
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url())
    if (url.origin !== origin) return route.abort()
    if (url.pathname === '/')
      return route.fulfill({
        contentType: 'text/html',
        body: '<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js"}}</script>',
      })
    if (!/^\/(src\/engine|node_modules\/three)\/[\w./-]+\.js$/.test(url.pathname)) return route.abort()
    return route.fulfill({
      path: fileURLToPath(new URL('..' + url.pathname, import.meta.url)),
      contentType: 'text/javascript',
    })
  })
  await page.goto(origin)
  const frames = await page.evaluate(async () => {
    const T = await import('three')
    const { createMeshGPU } = await import('/src/engine/gpu-mesh.js')
    const { coverageShadow } = await import('/src/engine/coverage.js')
    const { DEPTH_CLEAR, DEPTH_FORMAT, reverseDepth } = await import('/src/engine/depth.js')
    const adapter = await navigator.gpu?.requestAdapter()
    if (!adapter) throw new Error('A WebGPU adapter is required')
    const device = await adapter.requestDevice()
    const errors = []
    device.addEventListener('uncapturederror', (event) => errors.push(event.error.message))
    device.pushErrorScope('validation')

    const width = 64, size = [width, width], format = 'rgba8unorm'
    const renderer = createMeshGPU(device, format, DEPTH_FORMAT)
    const scene = new T.Scene()
    const material = new T.MeshBasicMaterial({ fog: false, depthWrite: false })
    const mesh = new T.Mesh(new T.PlaneGeometry(4, 4), material)
    scene.add(mesh)
    const alpha = new Uint8Array(17 * 13), rgba = new Uint8Array(alpha.length * 4)
    for (let i = 0; i < alpha.length; i++) rgba[i * 4 + 3] = alpha[i] = (37 * i + 7) % 256
    const maps = [new T.DataTexture(rgba, 17, 13), new T.DataTexture(alpha, 17, 13, T.AlphaFormat),
      coverageShadow(alpha, 17, 13).map]
    for (const map of maps) map.minFilter = map.magFilter = T.LinearFilter
    const camera = new T.PerspectiveCamera(50, 1, 0.1, 100)
    camera.coordinateSystem = T.WebGPUCoordinateSystem
    camera.updateProjectionMatrix()
    const vp = new T.Matrix4()
    const color = device.createTexture({
      size,
      format,
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
    })
    const depth = device.createTexture({
      size,
      format: DEPTH_FORMAT,
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
    })
    const copy = device.createBuffer({
      size: width * width * 4,
      usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
    })

    camera.position.z = 5
    camera.updateMatrixWorld()
    vp.multiplyMatrices(reverseDepth(camera.projectionMatrix.clone()), camera.matrixWorldInverse)

    async function draw(map, flip, shadowCaster) {
      map.flipY = flip
      material.map = map
      material.alphaTest = shadowCaster ? 0.5 : 0
      material.depthWrite = shadowCaster
      material.transparent = !shadowCaster
      material.opacity = shadowCaster ? 1 : 0.78
      const encoder = device.createCommandEncoder()
      const pass = encoder.beginRenderPass({
        colorAttachments: shadowCaster
          ? []
          : [{ view: color.createView(), loadOp: 'clear', storeOp: 'store', clearValue: [1, 0.5, 0.2, 1] }],
        depthStencilAttachment: {
          view: depth.createView(),
          depthLoadOp: 'clear',
          depthStoreOp: 'store',
          depthClearValue: DEPTH_CLEAR,
        },
      })
      const result = renderer.draw(
        pass,
        { scene, camera, eye: camera.position, vp, economy: true, shadowCaster },
        shadowCaster ? 'shadow' : 'transparent',
      )
      pass.end()
      encoder.copyTextureToBuffer(
        shadowCaster ? { texture: depth, aspect: 'depth-only' } : { texture: color },
        { buffer: copy, bytesPerRow: width * 4 },
        size,
      )
      device.queue.submit([encoder.finish()])
      await copy.mapAsync(GPUMapMode.READ)
      const bytes = new Uint8Array(copy.getMappedRange()).slice()
      copy.unmap()
      if (result.draws !== 1) throw Error('Expected to draw the test plane')
      return new Uint32Array(bytes.buffer)
    }

    const frames = []
    try {
      for (const shadow of [false, true]) {
        let previous
        for (const flip of [false, true]) {
          const a = await draw(maps[0], flip, shadow)
          const path = (shadow ? 'Depth' : 'Blended colour') + (flip ? ', flipped' : '')
          for (const mask of maps.slice(1)) {
            const b = await draw(mask, flip, shadow)
            const mismatch = a.findIndex((pixel, i) => pixel !== b[i])
            if (mismatch !== -1) throw Error(path + ' format ' + mask.format + ' differs at pixel ' + mismatch)
          }
          const colours = new Set(a).size
          if (colours < (shadow ? 2 : 100)) throw Error(path + ' lacks coverage variation')
          if (previous && previous.every((v, i) => v === a[i])) throw Error('Flipping must change the image')
          previous = a
          frames.push(path + ' · ' + a.length + ' pixels identical, ' + colours + ' distinct values')
        }
      }
    } finally {
      renderer.dispose()
      const validation = await device.popErrorScope()
      device.destroy()
      if (validation) errors.push(validation.message)
      if (errors.length) throw new Error(errors.join('\n'))
    }
    return frames
  })
  console.log(frames.join('\n'))
} finally {
  await browser.close()
}
