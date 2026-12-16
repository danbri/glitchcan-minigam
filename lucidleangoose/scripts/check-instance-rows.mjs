// Compare the packed and indexed instance paths on a real WebGPU device.
// Run with CHROMIUM=/usr/bin/chromium node scripts/check-instance-rows.mjs.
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
    const { DEPTH_CLEAR, DEPTH_FORMAT, reverseDepth } = await import('/src/engine/depth.js')
    const adapter = await navigator.gpu?.requestAdapter()
    if (!adapter) throw new Error('A WebGPU adapter is required')
    const device = await adapter.requestDevice()
    const errors = []
    device.addEventListener('uncapturederror', (event) => errors.push(event.error.message))
    device.pushErrorScope('validation')

    const count = 160
    const width = 64
    const size = [width, width]
    const format = 'rgba8unorm'
    const tables = []
    const createBuffer = device.createBuffer.bind(device)
    device.createBuffer = (desc) => {
      const buffer = createBuffer(desc)
      if (buffer.label.startsWith('Mesh rows · ')) tables.push(buffer)
      return buffer
    }
    const renderer = createMeshGPU(device, format, DEPTH_FORMAT)
    const mesh = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshStandardMaterial(), count)
    mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(count * 4), 4)
    const scene = new T.Scene()
    scene.add(mesh)
    const box = new T.Object3D()
    for (let i = 0; i < count; i += 2) {
      const pair = i / 2
      box.position.set((pair % 16 - 7.5) * 0.85, (Math.floor(pair / 16) - 2) * 0.75, (pair % 3) * 0.3)
      box.scale.set(0.8, 0.55 + (pair % 3) * 0.1, 0.45)
      box.rotation.y = (pair % 7) * 0.17
      box.updateMatrix()
      // Equal depth makes the order of the two tints visible in the color pass.
      mesh.setMatrixAt(i, box.matrix)
      mesh.setMatrixAt(i + 1, box.matrix)
      mesh.instanceColor.setXYZW(i, 0.02, 0.95, 0.02, 1)
      mesh.instanceColor.setXYZW(i + 1, pair % 2 ? 0.9 : 0.08, 0.04, pair % 2 ? 0.08 : 0.9, 1)
    }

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

    async function draw(indexed, shadowCaster) {
      mesh.userData.staticInstances = indexed
      const encoder = device.createCommandEncoder()
      const pass = encoder.beginRenderPass({
        colorAttachments: shadowCaster
          ? []
          : [{ view: color.createView(), loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 0] }],
        depthStencilAttachment: {
          view: depth.createView(),
          depthLoadOp: 'clear',
          depthStoreOp: 'store',
          depthClearValue: DEPTH_CLEAR,
        },
      })
      let instanceBytes
      const setVertexBuffer = pass.setVertexBuffer.bind(pass)
      pass.setVertexBuffer = (slot, buffer) => {
        if (slot === 1) instanceBytes = buffer.size
        setVertexBuffer(slot, buffer)
      }
      const result = renderer.draw(
        pass,
        { scene, camera, eye: camera.position, vp, economy: true, shadowCaster },
        shadowCaster ? 'shadow' : 'opaque',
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
      const stride = indexed ? 4 : 80
      if (instanceBytes !== count * stride) throw new Error('Unexpected instance stream size ' + instanceBytes)
      return { bytes, ...result }
    }

    const frames = []
    let packedColor
    try {
      for (const position of [[0, 0.6, 7], [4, 2.1, 5]]) {
        camera.position.fromArray(position)
        camera.lookAt(0, 0, 0)
        camera.updateMatrixWorld()
        vp.multiplyMatrices(reverseDepth(camera.projectionMatrix.clone()), camera.matrixWorldInverse)
        for (const shadowCaster of [false, true]) {
          const path = shadowCaster ? 'Shadow' : 'Color'
          const packed = await draw(false, shadowCaster)
          const indexed = await draw(true, shadowCaster)
          if (
            packed.draws !== 1 || indexed.draws !== 1 ||
            packed.triangles !== indexed.triangles || packed.triangles >= count * 12
          ) throw new Error(path + ' must cull part of the batch in both paths')
          if (!shadowCaster) packedColor = packed.bytes
          const mismatch = packed.bytes.findIndex((byte, i) => byte !== indexed.bytes[i])
          if (mismatch !== -1)
            throw new Error(path + ' differs at byte ' + mismatch + ' from camera ' + position.join(', '))
          const coverage = new Uint32Array(packed.bytes.buffer).filter((pixel) => pixel !== 0).length
          if (!coverage) throw new Error(path + ' is empty')
          frames.push(path + ' · ' + packed.triangles / 12 + ' instances · ' + coverage + ' pixels match')
        }
      }
      if (tables.length !== 1 || tables[0].size !== count * 80 || !(tables[0].usage & GPUBufferUsage.STORAGE))
        throw new Error('Expected one full Mesh rows storage buffer shared by both passes')

      // Exchange colors within each identical pair to reverse which tint wins at equal depth.
      const colors = mesh.instanceColor.array
      for (let i = 0; i < colors.length; i += 8) {
        const first = colors.slice(i, i + 4)
        colors.copyWithin(i, i + 4, i + 8)
        colors.set(first, i + 4)
      }
      mesh.instanceColor.needsUpdate = true
      const reversed = await draw(false, false)
      if (packedColor.every((byte, i) => byte === reversed.bytes[i]))
        throw new Error('The color fixture must change when tint order is reversed')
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
