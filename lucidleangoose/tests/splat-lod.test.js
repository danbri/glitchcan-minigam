import test from 'node:test'
import assert from 'node:assert/strict'
import { Matrix4, PerspectiveCamera, Scene, WebGPUCoordinateSystem } from 'three'
import { createSplatsGPU } from '../src/engine/gpu-splats.js'
import { createSplats } from '../src/engine/splats.js'
import { lodSlots } from '../src/engine/splat-lod.js'

function record(x, z, sigma = 0.01, alpha = 0.8) {
  return [x, 0, z, 0, 0, 0, 1, sigma, sigma, sigma, 1, 0.5, 0.25, alpha]
}

// Exercise the actual per-eye CPU path, including page boundaries and the
// instance stream passed to WebGPU. No browser required for these checks.
function renderer(t, pageSize = 65536) {
  const prior = globalThis.GPUBufferUsage
  globalThis.GPUBufferUsage = { STORAGE: 1, COPY_DST: 2, VERTEX: 4 }
  const camera = new PerspectiveCamera(60, 1, 0.1, 1000)
  camera.coordinateSystem = WebGPUCoordinateSystem
  camera.updateProjectionMatrix()
  const vp = new Matrix4(),
    scene = new Scene()
  const device = {
    limits: { maxStorageBufferBindingSize: pageSize * 64 },
    createShaderModule() {},
    createRenderPipeline() {
      return { getBindGroupLayout() {} }
    },
    createBuffer({ label, size }) {
      return { label, size, destroy() {} }
    },
    createBindGroup({ entries }) {
      return entries[0].resource.buffer
    },
    queue: {
      writeBuffer(buffer, offset, source, start, size) {
        assert.ok(offset + 4 * size <= buffer.size)
        if (buffer.label === 'Sorted Gaussian IDs') buffer.data = source.slice(start, start + size)
      },
    },
  }
  const gpu = createSplatsGPU(device, 'bgra8unorm', 'depth24plus')
  t.after(() => {
    gpu.dispose()
    if (prior === undefined) delete globalThis.GPUBufferUsage
    else globalThis.GPUBufferUsage = prior
  })
  const pages = new Map()
  const pass = {
    setPipeline() {},
    setVertexBuffer(_, buffer) {
      this.order = buffer.data
    },
    setBindGroup(_, page) {
      if (!pages.has(page)) pages.set(page, pages.size)
      this.page = pages.get(page)
    },
    draw(_, count, start, first) {
      for (let i = first; i < first + count; i++) {
        this.ids.push(this.order[i * 2] + this.page * pageSize)
        this.owners.push(this.order[i * 2 + 1])
      }
    },
  }
  function frame(z, x = 0) {
    camera.position.set(x, 0, z)
    camera.updateMatrixWorld()
    vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    pass.ids = []
    pass.owners = []
    gpu.draw(pass, { camera, scene, vp, width: 800, height: 800 })
    return { ...gpu.stats, ids: pass.ids, owners: pass.owners }
  }
  return { scene, frame }
}

test('Stable full-precision depth sort crosses GPU pages and preserves scene order at ties', (t) => {
  const { scene, frame } = renderer(t, 3)
  const first = createSplats([...record(0, -6), ...record(1, -1.0000001), ...record(2, -0.5)])
  const second = createSplats([...record(0, -1), ...record(0, -6), ...record(0, 1), ...record(0, -3)])
  scene.add(first, second)
  const a = frame(0)
  assert.deepEqual(a.ids, [0, 4, 6, 1, 3, 2])
  assert.deepEqual(a.owners, [0, 1, 1, 0, 1, 0])
  second.visible = false
  const b = frame(0)
  assert.deepEqual(b.ids, [0, 1, 2])
  assert.deepEqual(b.owners, [0, 0, 0])
})

test('Static LOD culls, switches at distance and reuses parallel-eye depth order', (t) => {
  const { scene, frame } = renderer(t)
  const count = 16384
  const data = new Float32Array(count * 14)
  for (let i = 0; i < count; i++) data.set(record(i % 2 ? 24 : 0, 0), i * 14)
  const mesh = createSplats(data)
  scene.add(mesh)
  assert.equal(frame(10).visible, count)
  let cropped
  for (let i = 0; i < 100; i++) {
    cropped = frame(10)
    if (cropped.culledTiles > 0) break
  }
  assert.equal(cropped.visible, count / 2)
  assert.ok(cropped.ids.every((id, i) => id === i * 2))
  // The other eye has moved sideways. Nothing crosses a visibility plane.
  const other = frame(10, 0.064)
  assert.equal(other.sorted, false)
  assert.equal(other.bytes, 0)
  // Same depth row, different visible half. A pure lateral pan MUST invalidate.
  const moved = frame(10, 24)
  assert.equal(moved.sorted, true)
  assert.ok(moved.ids.every((id, i) => id === i * 2 + 1))
  const far = frame(100)
  assert.equal(far.mergedTiles, lodSlots(count))
  assert.equal(far.visible, lodSlots(count))
  assert.ok(far.ids.every((id, i) => id === count + i))
  mesh.material.opacity = 0.5
  assert.equal(frame(100).visible, count)
  mesh.material.opacity = 1
  assert.equal(frame(10).visible, count / 2)
  // No mutation of the source, and no stale proxies when the pose changes.
  assert.equal(mesh.material.uniforms.gaussians.value.image.data[16], 24)
  for (let i = 0; i < count; i++) data[14 * i + 13] = 0
  mesh.setData(data)
  assert.equal(frame(100).visible, 0)
})

test('Animated packing rejects any invalid lane atomically and preserves xyzw/σ/color layout', () => {
  const a = record(4, -2)
  const b = [3, 5, 7, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1, 0.4]
  const mesh = createSplats([...a, ...b])
  const tex = mesh.material.uniforms.gaussians.value
  const expected = Float32Array.from([...b.slice(0, 3), 0, ...b.slice(3, 10), 0, ...b.slice(10)])
  assert.deepEqual(tex.image.data.slice(16, 32), expected)
  const version = tex.version
  for (let lane = 0; lane < 14; lane++) {
    const data = Float32Array.from([...b, ...a])
    data[14 + lane] = lane % 2 ? NaN : Infinity
    assert.throws(() => mesh.setData(data), /Non-finite/)
  }
  assert.equal(tex.version, version)
  assert.equal(tex.image.data[0], a[0])
})
