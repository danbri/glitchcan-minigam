import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'

async function renderBatchEdits() {
  const T = await import('three')
  const { createMeshBatcher } = await import('/src/engine/mesh-batch.js')
  const canvas = document.createElement('canvas')
  const gl = canvas.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true })
  if (!gl) throw Error('No WebGL2 context')
  const renderer = new T.WebGLRenderer({ canvas, context: gl })
  renderer.setSize(64, 64, false)
  renderer.setClearColor(0x000000)
  const camera = new T.OrthographicCamera(-4, 4, 4, -4, 0.1, 20)
  camera.position.z = 10
  const scene = new T.Scene(), source = new T.Group()
  const material = new T.MeshBasicMaterial({ vertexColors: true })
  const batch = createMeshBatcher({ source, budgetMs: Infinity })
  scene.add(source, batch.root)

  const expected = new Map(), samples = []
  const rgba = rgb => [...rgb.map(value => value * 255), 255]
  const black = rgba([0, 0, 0])
  function tile(x, y, rgb, rows = 4) {
    const positions = [], colors = []
    for (let i = 0; i < rows; i += 4) {
      positions.push(-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0)
      colors.push(...rgb, ...rgb, ...rgb, ...rgb)
    }
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geometry.setIndex([0, 1, 2, 0, 2, 3])
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(x, y, 0)
    source.add(mesh)
    expected.set(`${x},${y}`, rgba(rgb))
    return mesh
  }
  function update() {
    if (!batch.update()) throw Error('Expected a batch update')
  }
  function draw(label) {
    renderer.render(scene, camera)
    const geometry = batch.root.children[0].geometry
    const pixel = new Uint8Array(4), mismatches = []
    for (const [key, color] of expected) {
      const [x, y] = key.split(',').map(Number)
      gl.readPixels((x + 4) * 8, (y + 4) * 8, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
      if (!pixel.every((channel, i) => channel === color[i])) mismatches.push({ key, expected: color, actual: [...pixel] })
    }
    samples.push({ label, capacity: geometry.attributes.position.count, top: geometry.userData.partial.vertexCount,
      mismatches, error: gl.getError() })
  }

  tile(-3, 2, [1, 0, 0])
  const middle = tile(-1, 2, [0, 1, 0])
  tile(1, 2, [0, 0, 1])
  update()
  draw('initial')
  tile(3, 2, [1, 1, 0])
  update()
  tile(-3, -2, [0, 1, 1])
  update()
  draw('two appends before drawing')
  middle.visible = false
  expected.set('-1,2', black)
  update()
  tile(-1, -2, [1, 0, 1])
  update()
  draw('reuse a middle hole')
  // Force a larger backing buffer using one indexed quad with spare vertices.
  tile(1, -2, [0, 1, 0], 1024)
  update()
  draw('grow')
  tile(3, -2, [1, 1, 1])
  update()
  draw('append after growth')
  batch.dispose()
  renderer.dispose()
  return samples
}

// Supply source ES modules directly to Chromium, without a server or build.
async function runInChromium(check) {
  const { chromium } = await import('playwright')
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
    args: ['--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  })
  try {
    const page = await browser.newPage()
    const modules = new Set(['/node_modules/three/build/three.module.js', '/node_modules/three/build/three.core.js'])
    for (const file of ['mesh-batch', 'coverage', 'gpu-mesh', 'gpu-facade', 'scene-output', 'emissive', 'depth',
      'floating-origin', 'night-windows']) modules.add('/src/engine/' + file + '.js')
    await page.route('**/*', async route => {
      const path = new URL(route.request().url()).pathname
      if (path === '/') return route.fulfill({
        contentType: 'text/html',
        body: '<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js"}}</script>',
      })
      if (!modules.has(path)) return route.abort()
      const body = await readFile(new URL('..' + path, import.meta.url))
      return route.fulfill({ contentType: 'application/javascript', body })
    })
    await page.goto('https://batch.test/')
    return await page.evaluate(check)
  } finally {
    await browser.close()
  }
}

test('WebGL2 draws current slab rows after appending, reusing a hole and growing', {
  skip: !process.env.MERIDIAN_WEBGPU && !process.env.MERIDIAN_WEBGL2,
}, async () => {
  const samples = await runInChromium(renderBatchEdits)
  const [initial, append, reuse, growth, final] = samples
  assert.equal(append.capacity, initial.capacity)
  assert.ok(append.top > initial.top)
  assert.equal(reuse.capacity, append.capacity)
  assert.equal(reuse.top, append.top)
  assert.ok(growth.capacity > reuse.capacity)
  assert.equal(final.capacity, growth.capacity)
  assert.ok(final.top > growth.top)
  assert.deepEqual(samples.filter(sample => sample.error || sample.mismatches.length), [])
})

test('WebGPU reads back the copied positions and the new tail after a submitted render pass', {
  skip: !process.env.MERIDIAN_WEBGPU,
}, async () => {
  const result = await runInChromium(async () => {
    const T = await import('three')
    const { createMeshBatcher } = await import('/src/engine/mesh-batch.js')
    const { createMeshGPU } = await import('/src/engine/gpu-mesh.js')
    const adapter = await navigator.gpu.requestAdapter()
    const device = await adapter.requestDevice()
    device.pushErrorScope('validation')
    const scene = new T.Scene(), source = new T.Group()
    const batch = createMeshBatcher({ source, budgetMs: Infinity })
    scene.add(source, batch.root)
    const material = new T.MeshBasicMaterial()
    function append(n, z) {
      const g = new T.BufferGeometry()
      const pos = new Float32Array(n * 3)
      for (let i = 0; i < n; i++) pos.set([Math.cos(i), Math.sin(i), z], i * 3)
      g.setAttribute('position', new T.BufferAttribute(pos, 3))
      source.add(new T.Mesh(g, material))
      batch.update()
    }
    const camera = new T.PerspectiveCamera(60, 1, 0.1, 30)
    camera.coordinateSystem = T.WebGPUCoordinateSystem
    camera.updateProjectionMatrix()
    const view = { scene, world: { scene }, camera, eye: camera.position, vp: camera.projectionMatrix }
    const renderer = createMeshGPU(device, 'rgba8unorm', 'depth24plus')
    const target = format => device.createTexture({
      size: [16, 16], format, usage: GPUTextureUsage.RENDER_ATTACHMENT,
    }).createView()
    const attachments = {
      colorAttachments: [{ view: target('rgba8unorm'), loadOp: 'clear', storeOp: 'store' }],
      depthStencilAttachment: { view: target('depth24plus'), depthLoadOp: 'clear', depthClearValue: 0, depthStoreOp: 'store' },
    }
    const copies = []
    const copy = GPUCommandEncoder.prototype.copyBufferToBuffer
    GPUCommandEncoder.prototype.copyBufferToBuffer = function (src, from, dst, at, bytes) {
      if (dst.usage & GPUBufferUsage.VERTEX) copies.push(bytes)
      return copy.apply(this, arguments)
    }
    async function readRows() {
      const encoder = device.createCommandEncoder(), pass = encoder.beginRenderPass(attachments)
      let buffer
      const bind = pass.setVertexBuffer
      pass.setVertexBuffer = function (slot, b) {
        if (slot === 0) buffer = b
        return bind.apply(this, arguments)
      }
      renderer.draw(pass, view)
      pass.end()
      const g = batch.root.children[0].geometry, count = g.userData.partial.vertexCount
      const read = device.createBuffer({ size: count * 112, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST })
      encoder.copyBufferToBuffer(buffer, 0, read, 0, count * 112)
      device.queue.submit([encoder.finish()])
      await read.mapAsync(GPUMapMode.READ)
      const data = new Float32Array(read.getMappedRange())
      for (let i = 0; i < count; i++) for (let axis = 0; axis < 3; axis++)
        if (data[28 * i + axis] !== g.attributes.position.array[3 * i + axis]) throw Error('Incorrect vertex ' + i)
      read.unmap()
      read.destroy()
      return count
    }
    append(900, -3)
    const cold = await readRows()
    append(120, -4)
    append(180, -5)
    const grown = await readRows()
    const error = await device.popErrorScope()
    batch.dispose()
    renderer.dispose()
    device.destroy()
    return { cold, grown, copies, error: error?.message ?? null }
  })
  assert.deepEqual(result, { cold: 900, grown: 1200, copies: [900 * 112], error: null })
})

test('WebGL2 reads one coverage byte per pixel as black shadow opacity', {
  skip: !process.env.MERIDIAN_WEBGPU && !process.env.MERIDIAN_WEBGL2,
}, async () => {
  const samples = await runInChromium(async () => {
    const T = await import('three')
    const { coverageShadow } = await import('/src/engine/coverage.js')
    const renderer = new T.WebGLRenderer()
    renderer.setSize(3, 1, false)
    renderer.setClearColor(0xffffff)
    const scene = new T.Scene(), camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 5)
    camera.position.z = 1
    const bytes = new Uint8Array([0, 128, 255])
    const material = coverageShadow(bytes, 3, 1)
    scene.add(new T.Mesh(new T.PlaneGeometry(2, 2), material))
    const gl = renderer.getContext(), data = new Uint8Array(12)
    function sample() {
      renderer.render(scene, camera)
      gl.readPixels(0, 0, 3, 1, gl.RGBA, gl.UNSIGNED_BYTE, data)
      return { pixels: [...data], error: gl.getError() }
    }
    const first = sample()
    bytes.reverse()
    material.opacity = 0.5
    material.map.needsUpdate = true
    const last = sample()
    renderer.dispose()
    return [first, last]
  })
  for (const [i, row] of samples.entries()) {
    assert.equal(row.error, 0)
    const expected = i ? [128, 191, 255] : [255, 127, 0]
    for (let n = 0; n < 3; n++) {
      for (let c = 0; c < 3; c++) assert.ok(Math.abs(row.pixels[n * 4 + c] - expected[n]) <= 1, JSON.stringify(row))
      assert.equal(row.pixels[n * 4 + 3], 255)
    }
  }
})
