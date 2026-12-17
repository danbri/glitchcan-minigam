import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  AlphaFormat,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Group,
  Mesh,
  DataTexture,
  RedFormat,
  Frustum,
  Sphere,
  InstancedMesh,
  InstancedBufferAttribute,
  MeshBasicMaterial,
  Matrix4,
  PerspectiveCamera,
  Scene,
  WebGPUCoordinateSystem,
} from 'three'
import { createMeshBatcher } from '../src/engine/mesh-batch.js'
import { coverageShadow } from '../src/engine/coverage.js'
import { createWorldGPU } from '../src/engine/gpu-world.js'

// Record encoded WebGPU work without requiring an adapter in the test process.
function recording(t) {
  for (const name of ['GPUBufferUsage', 'GPUShaderStage', 'GPUTextureUsage']) {
    if (name in globalThis) continue
    globalThis[name] = name === 'GPUBufferUsage' ? { VERTEX: 32, COPY_SRC: 4, COPY_DST: 8 } : {}
    t.after(() => {
      delete globalThis[name]
    })
  }
  const calls = []
  const writes = []
  const textures = [], mapFlags = [], meshWrites = [], meshDraws = [], copies = []
  const instances = []
  const tableWrites = []
  const noop = () => {}
  const pass = {
    setPipeline(p) {
      this.label = p.label
    },
    setVertexBuffer(slot, buffer, offset = 0) {
      if (slot === 0) this.vertex = buffer
      if (slot === 1) instances.push({ buffer, offset })
    },
    setIndexBuffer(buffer) { this.index = buffer },
    setBindGroup: noop,
    end: noop,
    draw(...args) {
      calls.push([this.label, ...args])
    },
    drawIndexed(...args) {
      if (this.vertex?.label?.endsWith(' · blocks')) meshDraws.push({
        mirrored: !!this.mirrored, vertex: this.vertex, index: this.index, first: args[2], count: args[0],
      })
      this.draw(...args)
    },
    dispatchWorkgroups(...args) {
      calls.push(['bake', ...args])
    },
  }
  const encoder = {
    beginComputePass: () => ({ ...pass }),
    beginRenderPass() {
      calls.push(['mirror'])
      return { ...pass, mirrored: true }
    },
    finish: noop,
  }
  const pipeline = ({ label }) => ({ label, getBindGroupLayout: noop })
  const device = {
    limits: { maxStorageBufferBindingSize: 1 << 26 },
    queue: {
      submit(commands) {
        for (const ops of commands) for (const op of ops ?? []) {
          const { src, from, dst, at, bytes } = op
          assert.ok(!src.destroyed && !dst.destroyed)
          assert.ok(src.usage & GPUBufferUsage.COPY_SRC)
          assert.ok(dst.usage & GPUBufferUsage.COPY_DST)
          assert.ok(bytes > 0 && from + bytes <= src.size && at + bytes <= dst.size)
          dst.data.set(src.data.subarray(from / 4, (from + bytes) / 4), at / 4)
          copies.push(op)
        }
      },
      writeTexture({ texture }, data, layout) {
        textures.push([texture.format, data.byteLength, layout.bytesPerRow])
      },
      writeBuffer(buffer, offset, data, from = 0, count = data.length) {
        writes.push({ size: buffer.size, offset, from, count })
        if (buffer.label?.endsWith(' · blocks')) meshWrites.push({ buffer, offset, bytes: count * 4 })
        if (buffer.label === 'Mesh uniforms') mapFlags.push(data[57])
        if (buffer.label?.startsWith('Mesh rows')) tableWrites.push(buffer)
        if (data instanceof Uint32Array) new Uint32Array(buffer.data.buffer).set(data.subarray(from, from + count), offset / 4)
        if (data instanceof Float32Array) buffer.data.set(data.subarray(from, from + count), offset / 4)
      },
    },
    createCommandEncoder() {
      const ops = []
      return {
        ...encoder,
        copyBufferToBuffer(src, from, dst, at, bytes) { ops.push({ src, from, dst, at, bytes }) },
        finish: () => ops,
      }
    },
    createRenderPipeline: pipeline,
    createComputePipeline: pipeline,
    createTexture: ({ size: [width, height], format }) => ({
      format,
      width,
      height,
      createView: () => ({}),
      destroy: noop,
    }),
    createBuffer: ({ size, label, usage }) => ({
      size, label, usage, data: new Float32Array(size / 4), destroy() { this.destroyed = true },
    }),
    createSampler: noop,
    createBindGroup: noop,
    createBindGroupLayout: noop,
    createPipelineLayout: noop,
    createShaderModule: noop,
  }
  const renderer = createWorldGPU({ device, format: 'bgra8unorm' }, 'depth24plus')
  t.after(() => renderer.dispose())
  const scene = new Scene(),
    camera = new PerspectiveCamera(60, 1, 0.1, 100)
  camera.coordinateSystem = WebGPUCoordinateSystem
  camera.updateProjectionMatrix()
  const water = { visible: true }
  const world = { scene, objects: new Map([['water', water]]) }
  const view = {
    world,
    scene,
    camera,
    eye: camera.position,
    width: 720,
    height: 720,
    vp: new Matrix4(),
    preset: { surface: 0, sun: [1, 1, 1], river: true },
  }
  function render(economy) {
    calls.length = writes.length = instances.length = tableWrites.length = 0
    textures.length = mapFlags.length = meshWrites.length = meshDraws.length = copies.length = 0
    camera.updateMatrixWorld()
    view.vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    view.economy = economy
    renderer.prepare(encoder, view)
    renderer.draw(pass, view)
    renderer.finish(pass, view)
    return calls
  }
  return { render, water, camera, scene, view, writes, instances, tableWrites, textures, mapFlags, meshWrites, meshDraws, copies }
}
test('Alpha masks use one byte per texel and keep flip Y independent of ordinary red textures', (t) => {
  const { render, water, scene, textures, mapFlags } = recording(t)
  water.visible = false
  render(true) // Allow the shared ocean texture to initialise before measuring the masks.
  const mesh = new InstancedMesh(new BoxGeometry(), new MeshBasicMaterial({ transparent: true }), 1)
  mesh.position.z = -4
  scene.add(mesh)
  for (const [format, width, height, flag] of [[null, 308, 182, 2], [null, 320, 88, 2], [AlphaFormat, 3, 4, 2], [RedFormat, 4, 2, 0]]) {
    const data = new Uint8Array(width * height)
    const map = format ? new DataTexture(data, width, height, format) : coverageShadow(data, width, height).map
    mesh.material.map = map
    for (const flip of [false, true]) {
      map.flipY = flip
      map.needsUpdate = true
      render(true)
      assert.deepEqual(textures.filter(t => t[0] === 'r8unorm'), [['r8unorm', width * height, width]])
      assert.deepEqual(mapFlags, [flag + Number(flip)])
    }
    render(true)
    assert.equal(textures.length, 0)
    map.dispose()
  }
})

test('Economy retains sky and water, drops the mirror and restores it on a quality change', (t) => {
  const { render, water, view } = recording(t)
  assert.ok(render(false).some(([label]) => label === 'mirror'))
  assert.deepEqual(render(true), [
    ['bake', 48, 48, 6],
    ['sky', 3],
    ['water', 6],
  ])
  assert.equal(view.reflection, null)
  water.visible = false
  assert.deepEqual(render(true), [['sky', 3]])
  water.visible = true
  assert.ok(render(false).some(([label]) => label === 'mirror'))
})
test('Economy culls individual instances in local space and restores the whole batch', (t) => {
  const { render, water, camera, scene } = recording(t)
  water.visible = false
  const mesh = new InstancedMesh(new BoxGeometry(), new MeshBasicMaterial(), 256)
  mesh.scale.setScalar(0.1)
  scene.add(mesh)
  for (let i = 0; i < mesh.count; i++)
    mesh.setMatrixAt(i, new Matrix4().makeTranslation(0, 0, i < 51 ? -40 : 40))
  const visible = (mode) => render(mode).find(([, vertices]) => vertices === 36)?.[2]
  assert.equal(visible(true), 51)
  camera.rotation.y = Math.PI
  assert.equal(visible(true), 205)
  mesh.setMatrixAt(0, new Matrix4().makeTranslation(0, 0, 40))
  mesh.instanceMatrix.needsUpdate = true
  assert.equal(visible(true), 206)
  assert.equal(visible(false), 256)
  mesh.frustumCulled = false
  assert.equal(visible(true), 256)
})

test('A moving crowd culls per eye even when the batch has no stable bounding sphere', t => {
  const { render, water, camera, scene, instances } = recording(t)
  water.visible = false
  const mesh = new InstancedMesh(new BoxGeometry(), new MeshBasicMaterial(), 32)
  mesh.frustumCulled = false
  mesh.userData.cullInstances = 'always'
  for (let i = 0; i < 32; i++) {
    const m = new Matrix4().makeTranslation(i / 10, 0, i < 10 ? -10 : 10)
    m.elements[3] = 0x123456 + i // the crowd's spare matrix row carries its palette
    mesh.setMatrixAt(i, m)
  }
  scene.add(mesh)
  const visible = () => render(false).find(([, vertices]) => vertices === 36)?.[2]
  assert.equal(visible(), 10)
  camera.rotation.y = Math.PI
  assert.equal(visible(), 22)
  assert.equal(instances[0].buffer.data[3], 0x123456 + 10)
  mesh.setMatrixAt(0, new Matrix4().makeTranslation(0, 0, 10))
  mesh.instanceMatrix.needsUpdate = true
  assert.equal(visible(), 23)
  camera.rotation.y = 0
  assert.equal(visible(), 9)
  mesh.userData.cullInstances = false
  assert.equal(visible(), 32)
})

test('A street batch reuses only matching instance slots as the eye moves and tiles change', (t) => {
  const { render, water, camera, scene, writes } = recording(t)
  water.visible = false
  const mesh = new InstancedMesh(new BoxGeometry(), new MeshBasicMaterial(), 256)
  mesh.userData.cullInstances = true
  const partial = { base: 1, version: 0, floor: 0, log: [] }
  mesh.userData.partial = partial
  mesh.instanceColor = new InstancedBufferAttribute(new Float32Array(256 * 4), 4)
  scene.add(mesh)
  const place = (i, z) => mesh.setMatrixAt(i, new Matrix4().makeTranslation(0, 0, z))
  for (let i = 0; i < mesh.count; i++) place(i, i < 128 ? -40 : 40)
  function batch() {
    const drawn = render(false).find(([, vertices]) => vertices === 36)
    assert.equal(drawn[2], 128)
    return writes.filter((w) => w.size === 256 * 80)
  }
  assert.equal(batch().length, 1)
  camera.position.x = 0.01
  assert.deepEqual(batch(), [])
  camera.rotation.y = Math.PI
  assert.deepEqual(batch(), [{ size: 256 * 80, offset: 0, from: 0, count: 128 * 20 }])
  place(135, 41)
  mesh.instanceMatrix.needsUpdate = true
  mesh.instanceColor.setW(135, 0.5)
  mesh.instanceColor.needsUpdate = true
  partial.log.push({ v: ++partial.version, start: 135, count: 1 })
  assert.deepEqual(batch(), [{ size: 256 * 80, offset: 7 * 80, from: 7 * 20, count: 20 }])
  mesh.instanceColor.setW(135, 0.25)
  mesh.instanceColor.needsUpdate = true
  assert.equal(batch()[0].count, 128 * 20)
  camera.rotation.y = 0
  assert.equal(batch()[0].count, 128 * 20)
  place(5, -43)
  mesh.instanceMatrix.needsUpdate = true
  partial.log = []
  partial.floor = ++partial.version
  assert.equal(batch()[0].count, 128 * 20)
})

test('A new batch uploads only its visible prefix, shifted slots stay in order and distant edits skip the clean gap', (t) => {
  const { render, water, scene, writes, instances } = recording(t)
  water.visible = false
  const mesh = new InstancedMesh(new BoxGeometry(), new MeshBasicMaterial(), 256)
  mesh.name = 'Fittings'
  mesh.userData.cullInstances = true
  const log = mesh.userData.partial = { base: 1, version: 0, floor: 0, log: [] }
  mesh.instanceColor = new InstancedBufferAttribute(new Float32Array(256 * 4), 4)
  scene.add(mesh)
  const place = (i, z) => mesh.setMatrixAt(i, new Matrix4().makeTranslation(i / 10, 0, z))
  for (let i = 0; i < mesh.count; i++) {
    place(i, i >= 1 && i <= 128 ? -40 : 40)
    mesh.instanceColor.setXYZW(i, i, 2 * i, i + 1, 1)
  }
  function edit(i, z) {
    place(i, z)
    mesh.instanceColor.setW(i, 0.25)
    mesh.instanceColor.needsUpdate = mesh.instanceMatrix.needsUpdate = true
    log.log.push({ v: ++log.version, start: i, count: 1 })
  }
  function check(first, last, lengths) {
    const draws = render(false).filter(([, vertices]) => vertices === 36)
    assert.equal(draws.length, 1)
    assert.equal(draws[0][2], last - first + 1)
    assert.equal(instances.length, 1)
    const { buffer, offset } = instances[0]
    assert.equal(buffer.label, 'Mesh instance · Fittings')
    const gpu = buffer.data.subarray(offset / 4, offset / 4 + draws[0][2] * 20)
    const expected = []
    for (let i = first; i <= last; i++)
      expected.push(...mesh.instanceMatrix.array.subarray(i * 16, i * 16 + 16),
        ...mesh.instanceColor.array.subarray(i * 4, i * 4 + 4))
    assert.deepEqual(gpu, Float32Array.from(expected))
    assert.deepEqual(writes.filter(w => w.size === buffer.size).map(w => w.count * 4), lengths)
  }
  check(1, 128, [128 * 80])
  edit(0, -40)
  check(0, 128, [129 * 80])
  edit(0, 40)
  check(1, 128, [128 * 80])
  edit(1, -44)
  edit(128, -42)
  check(1, 128, [80, 80])
  mesh.frustumCulled = false
  check(0, 255, [256 * 80])
  mesh.frustumCulled = true
  check(1, 128, [128 * 80])
  check(1, 128, [])
})

test('Static rows keep overlapping faces in author order and stream one word per visible instance', (t) => {
  const { render, water, camera, scene, writes, instances, tableWrites } = recording(t)
  water.visible = false
  const mesh = new InstancedMesh(new BoxGeometry(), new MeshBasicMaterial(), 256)
  mesh.userData.staticInstances = true
  mesh.name = 'Rails'
  mesh.instanceColor = new InstancedBufferAttribute(new Float32Array(256 * 4), 4)
  scene.add(mesh)
  for (let i = 0; i < mesh.count; i++) {
    mesh.setMatrixAt(i, new Matrix4().makeRotationY(0.7).setPosition(0, 0, i % 2 ? -40 : 40))
    mesh.instanceColor.setXYZW(i, i, i / 256, 0.1, 1)
  }
  let table
  function check(ids, rowWrites, idWords) {
    const draws = render(true).filter(([, vertices]) => vertices === 36)
    assert.equal(draws.length, 1)
    assert.equal(draws[0][2], ids.length)
    assert.equal(tableWrites.length, rowWrites)
    if (tableWrites.length) table = tableWrites[0]
    const { buffer } = instances[0]
    assert.equal(buffer.size, 256 * 4)
    assert.equal(writes.filter(w => w.size === buffer.size).reduce((s, w) => s + w.count, 0), idWords)
    assert.deepEqual([...new Uint32Array(buffer.data.buffer, 0, ids.length)], ids)
    for (const i of ids) {
      assert.deepEqual(table.data.subarray(20 * i, 20 * i + 16), mesh.instanceMatrix.array.subarray(16 * i, 16 * i + 16))
      assert.deepEqual(table.data.subarray(20 * i + 16, 20 * i + 20), mesh.instanceColor.array.subarray(4 * i, 4 * i + 4))
    }
  }
  const even = Array.from({ length: 128 }, (_, i) => i * 2)
  const odd = even.map(i => i + 1)
  check(odd, 1, 128)
  check(odd, 0, 0)
  camera.rotation.y = Math.PI
  check(even, 0, 128)
  mesh.instanceColor.setW(0, 0.25)
  mesh.instanceColor.needsUpdate = true
  check(even, 1, 128)
  mesh.setMatrixAt(1, new Matrix4().makeTranslation(0, 0, 40))
  mesh.instanceMatrix.needsUpdate = true
  check([0, 1, ...even.slice(1)], 1, 129)
  mesh.userData.staticInstances = false
  render(true)
  assert.equal(instances[0].buffer.size, 256 * 80)
  mesh.userData.staticInstances = true
  check([0, 1, ...even.slice(1)], 0, 129)
})

test('A changed street detail distance takes effect with a fixed camera and a scaled batch', (t) => {
  const { render, water, scene } = recording(t)
  water.visible = false
  const mesh = new InstancedMesh(new BoxGeometry(), new MeshBasicMaterial(), 64)
  mesh.scale.setScalar(0.1)
  let distance = Infinity
  mesh.userData.maxDistance = () => distance
  scene.add(mesh)
  for (let i = 0; i < mesh.count; i++)
    mesh.setMatrixAt(i, new Matrix4().makeTranslation(0, 0, i < 30 ? -40 : -80))
  const visible = () => render(false).find(([, vertices]) => vertices === 36)?.[2]
  assert.equal(visible(), 64)
  distance = 6
  assert.equal(visible(), 30)
  distance = 10
  assert.equal(visible(), 64)
})

test('Packed street bounds agree with Three across camera turns, freed slots and scaled transforms', (t) => {
  const { render, water, camera, scene, view, instances } = recording(t)
  water.visible = false
  const mesh = new InstancedMesh(new BoxGeometry(), new MeshBasicMaterial(), 256)
  mesh.userData.cullInstances = true
  scene.add(mesh)
  mesh.geometry.computeBoundingSphere()
  const spheres = []
  for (let i = 0; i < mesh.count; i++) {
    const matrix = new Matrix4()
    if (i % 7 === 0) matrix.elements.fill(0)
    else matrix.makeScale(1, i % 4 + 1, 0.5).setPosition(i % 16 * 5 - 40, 0, Math.floor(i / 16) * 5 - 40)
    mesh.setMatrixAt(i, matrix)
    const sphere = new Sphere().copy(mesh.geometry.boundingSphere).applyMatrix4(matrix)
    sphere.radius = Math.fround(sphere.radius)
    spheres.push(sphere)
  }
  mesh.boundingSphere = new Sphere(undefined, 100)
  for (let i = 0; i < 16; i++) {
    camera.rotation.y = i * Math.PI / 8
    const n = render(false).find(([, vertices]) => vertices === 36)?.[2]
    const frustum = new Frustum().setFromProjectionMatrix(view.vp, WebGPUCoordinateSystem)
    const expected = spheres.filter((s) => s.radius > 0 && frustum.intersectsSphere(s)).length
    assert.equal(n, expected)
    const { buffer, offset } = instances[0]
    let at = offset / 4
    for (const [j, s] of spheres.entries()) {
      if (!(s.radius > 0) || !frustum.intersectsSphere(s)) continue
      assert.deepEqual(buffer.data.subarray(at, at + 16), mesh.instanceMatrix.array.subarray(j * 16, j * 16 + 16))
      at += 20
    }
  }
})

test('A turn across a street grid skips clean spans in a single ordered draw', (t) => {
  const { render, camera, scene, water, writes } = recording(t)
  water.visible = false
  const mesh = new InstancedMesh(new BoxGeometry(), new MeshBasicMaterial(), 19000)
  mesh.userData.cullInstances = true
  const m = new Matrix4()
  for (let i = 0; i < mesh.count; i++) {
    const k = (i * 3337) % mesh.count
    mesh.setMatrixAt(i, m.makeTranslation(k % 190 - 95, 0, Math.floor(k / 190) - 50))
  }
  scene.add(mesh)
  function turn() {
    let bytes = 0, visible = 0, calls = 0
    for (let i = 0; i < 190; i++) {
      camera.position.x = (i % 120) * 0.01
      camera.rotation.y = i * 0.001
      const draws = render(false).filter(([, vertices]) => vertices === 36)
      assert.equal(draws.length, 1)
      visible += draws[0][2]
      const dirty = writes.filter(w => w.size === mesh.count * 80)
      assert.ok(dirty.length <= 2)
      for (const w of dirty) bytes += w.count * 4
      calls += dirty.length
    }
    return { bytes: Math.round(bytes / 190), visible, calls }
  }
  turn() // first allocation and warm-up
  const result = turn()
  t.diagnostic(JSON.stringify(result))
  assert.equal(result.visible, 303948)
  assert.ok(result.bytes < 70000) // single write across the whole changed span was 75273
})

test('A turn across static opaque boxes keeps the exact visible set after holes, reversals and source edits', (t) => {
  const { render, camera, scene, water, view, writes, instances } = recording(t)
  water.visible = false
  const mesh = new InstancedMesh(new BoxGeometry(), new MeshBasicMaterial(), 19000)
  mesh.userData.cullInstances = true
  mesh.geometry.userData.unorderedInstances = true
  const m = new Matrix4()
  for (let i = 0; i < mesh.count; i++) {
    const k = (i * 3337) % mesh.count
    mesh.setMatrixAt(i, m.makeTranslation(k % 190 - 95, 0, Math.floor(k / 190) - 50))
  }
  scene.add(mesh)
  mesh.geometry.computeBoundingSphere()
  const s = new Sphere(), f = new Frustum()
  function check(n, ordered = false) {
    f.setFromProjectionMatrix(view.vp, WebGPUCoordinateSystem)
    const expected = [], got = []
    for (let j = 0; j < mesh.count; j++) {
      mesh.getMatrixAt(j, m)
      s.copy(mesh.geometry.boundingSphere).applyMatrix4(m)
      s.radius = Math.fround(s.radius)
      if (s.radius > 0 && f.intersectsSphere(s)) expected.push(m.elements[12] + 200 * m.elements[14])
    }
    const data = instances[0].buffer.data
    for (let i = 0; i < n; i++) got.push(data[i * 20 + 12] + 200 * data[i * 20 + 14])
    if (!ordered) {
      expected.sort((a, b) => a - b)
      got.sort((a, b) => a - b)
    }
    assert.deepEqual(got, expected)
  }
  function turn(verify) {
    let bytes = 0, calls = 0, visible = 0
    for (let i = 0; i < 190; i++) {
      camera.position.x = (i % 120) * 0.01
      camera.rotation.y = i * 0.001
      const draws = render(false).filter(([, vertices]) => vertices === 36)
      assert.equal(draws.length, 1)
      const n = draws[0][2]
      visible += n
      if (verify && i % 17 === 0) check(n)
      const dirty = writes.filter(w => w.size === mesh.count * 80)
      for (const w of dirty) bytes += w.count * 4
      calls += dirty.length
    }
    return { bytes: Math.round(bytes / 190), visible, calls }
  }
  turn(false)
  const result = turn(true)
  t.diagnostic(JSON.stringify(result))
  assert.equal(result.visible, 303948)
  for (const yaw of [Math.PI, -0.1, 0.014, 0, 0.8, 0.81]) {
    camera.rotation.y = yaw
    check(render(false).find(([, vertices]) => vertices === 36)[2])
  }
  mesh.instanceMatrix.array.fill(0, 0, 4000)
  mesh.instanceMatrix.needsUpdate = true
  check(render(false).find(([, vertices]) => vertices === 36)[2])
  camera.rotation.y = 0.79
  check(render(false).find(([, vertices]) => vertices === 36)[2])
  mesh.material.transparent = true
  camera.rotation.y = 0.78
  check(render(false).find(([, vertices]) => vertices === 36)[2], true)
  assert.ok(result.bytes < 20000)
})

test('Compact slabs retain GPU instances across tile streaming, camera motion, and mode changes', async (t) => {
  const { createMeshBatcher } = await import('../src/engine/mesh-batch.js')
  const { compactMesh } = await import('../src/worlds/moglob-compact.js')
  const { Group } = await import('three')
  const { render, water, camera, scene, view, instances } = recording(t)
  water.visible = false
  const source = new Group()
  function tile(seed, count) {
    const tile = new Group()
    const boxes = Array.from({ length: count }, (_, i) => ({
      E: (((i * 71 + seed) % 181) - 90) / 2,
      N: 20 + (i * 37 + seed) % 50,
      ground: seed / 100, angle: i / 100, long: 1, h: 2, short: 1,
    }))
    tile.add(compactMesh({ drop: 0, boxes }))
    return tile
  }
  const a = tile(1, 60), b = tile(2, 60), c = tile(3, 60)
  source.add(a, b, c)
  const batch = createMeshBatcher({ source, name: 'Cells', budgetMs: Infinity })
  t.after(() => batch.dispose())
  scene.add(batch.root)
  batch.update()
  const mesh = batch.root.children[0]
  const mat = new Matrix4(), sphere = new Sphere(), frustum = new Frustum()
  const vp = new Matrix4()
  function check(ordered = false) {
    const draw = render(false).find(([, vertices]) => vertices === mesh.geometry.index.count)
    const e = mesh.instanceMatrix.array, expected = [], got = []
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(view.vp, mesh.matrixWorld), WebGPUCoordinateSystem)
    for (let i = 0; i < mesh.count; i++) {
      mat.fromArray(e, i * 16)
      sphere.copy(mesh.geometry.boundingSphere).applyMatrix4(mat)
      sphere.radius = Math.fround(sphere.radius)
      if (!mesh.frustumCulled || (sphere.radius > 0 && frustum.intersectsSphere(sphere))) {
        expected.push(Array.from(e.slice(i * 16, i * 16 + 16)).join(','))
      }
    }
    const count = draw?.[2] ?? 0
    assert.equal(count, expected.length)
    if (count) {
      const { buffer, offset } = instances[0]
      for (let i = 0; i < count; i++) {
        const start = offset / 4 + i * 20
        got.push(Array.from(buffer.data.slice(start, start + 16)).join(','))
      }
    }
    if (!ordered) {
      expected.sort()
      got.sort()
    }
    assert.deepEqual(got, expected)
  }
  function turn() {
    for (const yaw of [0, 0.2, 0.4, 0.6, 0.9, 0.5, 0.4, 0.1, -0.4, -0.9, 0]) {
      camera.rotation.y = yaw
      check()
    }
  }
  turn()
  const attr = mesh.instanceMatrix, partialVersion = mesh.userData.partial.version
  source.remove(b)
  batch.update()
  assert.equal(mesh.instanceMatrix, attr)
  assert.ok(mesh.userData.partial.version > partialVersion)
  check()
  source.add(tile(4, 60))
  batch.update()
  assert.equal(mesh.instanceMatrix, attr)
  check()
  turn()
  mesh.frustumCulled = false
  check(true)
  mesh.frustumCulled = true
  check()
  turn()
})

function buildingBatch(t) {
  const { render, view, scene, meshWrites, meshDraws, copies } = recording(t)
  view.world.revision = 0
  const source = new Group(), material = new MeshBasicMaterial()
  material.name = 'blocks'
  const batch = createMeshBatcher({ source, name: 'Moglob cells', grid: 32000, budgetMs: Infinity })
  t.after(() => batch.dispose())
  scene.add(source, batch.root)

  function tile(vertices, indices, textured = false) {
    const item = new Group(), g = new BufferGeometry()
    item.userData.batchChunk = 1
    const xyz = new Float32Array(vertices * 3)
    for (let i = 0; i < vertices; i++) {
      xyz[3 * i] = Math.cos(i * 0.33)
      xyz[3 * i + 1] = Math.sin(i * 0.33)
      xyz[3 * i + 2] = -5 - source.children.length % 4
    }
    g.setAttribute('position', new BufferAttribute(xyz, 3))
    if (textured) g.setAttribute('uv', new BufferAttribute(new Float32Array(2 * vertices).fill(0.625), 2))
    g.setIndex(new BufferAttribute(Uint32Array.from({ length: indices }, (_, i) => i % vertices), 1))
    g.computeBoundingSphere()
    item.add(new Mesh(g, material))
    source.add(item)
    return item
  }

  let vertex, index
  function frame(label, vertexBytes, indexBytes, copyBytes = 0) {
    const rebuilt = batch.update()
    view.world.revision++
    render(false)
    let vb = 0, ib = 0
    for (const w of meshWrites) {
      if (w.buffer.label.startsWith('Mesh vertex')) {
        vertex = w.buffer
        vb += w.bytes
      } else {
        index = w.buffer
        ib += w.bytes
      }
    }
    assert.deepEqual([vb, ib], [vertexBytes, indexBytes], label)
    assert.deepEqual(copies.map(c => c.bytes), copyBytes ? [copyBytes] : [], label)
    for (const c of copies) {
      assert.ok(c.src.destroyed && !c.dst.destroyed)
      assert.equal(c.dst, vertex)
      assert.equal(c.from + c.at, 0)
      for (const w of meshWrites) if (w.buffer === c.dst) assert.ok(w.offset >= c.bytes)
    }
    if (rebuilt) assert.equal(batch.stats.written, vb + ib + copyBytes, label)
    assert.deepEqual(meshDraws.map(d => d.mirrored), [true, false], label)
    let geometry
    batch.root.traverse(m => {
      const g = m.geometry
      if (!g?.userData.partial) return
      assert.ok(!geometry)
      geometry = g
      for (const d of meshDraws) {
        assert.equal(d.vertex, vertex, label)
        assert.equal(d.index, index, label)
        assert.equal(d.first, 0)
        assert.equal(d.count, g.drawRange.count)
      }
      assert.equal(vertex.size, g.attributes.position.count * 112)
      assert.equal(index.size, g.index.array.byteLength)
      const ids = new Uint32Array(index.data.buffer, 0, g.drawRange.count)
      assert.deepEqual(ids, g.index.array.subarray(0, ids.length))
      // Every referenced vertex must still be present, including older rows after a hole.
      for (const id of ids) {
        for (let j = 0; j < 3; j++) assert.equal(vertex.data[28 * id + j], g.attributes.position.array[3 * id + j])
        for (let j = 0; j < 3; j++) assert.equal(vertex.data[28 * id + j + 3], g.attributes.normal.array[3 * id + j])
        for (let j = 6; j < 10; j++) assert.equal(vertex.data[28 * id + j], 1)
        for (let j = g.attributes.uv ? 12 : 10; j < 28; j++) assert.equal(vertex.data[28 * id + j], 0)
      }
      if (g.attributes.uv) {
        for (const id of ids) {
          assert.equal(vertex.data[28 * id + 10], g.attributes.uv.getX(id))
          assert.equal(vertex.data[28 * id + 11], g.attributes.uv.getY(id))
        }
      }
    })
    assert.ok(geometry, label)
    return { vertex, index, ...geometry.userData.partial }
  }

  return { frame, tile, batch }
}

test('Streamed buildings copy the resident prefix on growth and refill the used span on compaction', (t) => {
  const { frame, tile } = buildingBatch(t)
  const start = tile(18501, 42810)
  frame('cold', 2072112, 171240)
  frame('still', 0, 0)
  const added = tile(1800, 4890)
  frame('grow', 201600, 190800, 2072112)
  tile(2010, 4500)
  frame('append', 225120, 208800)
  added.visible = false
  frame('hole', 0, 189240)
  tile(900, 2130)
  frame('reuse', 100800, 197760)
  start.visible = false
  frame('compact', 325920, 26520)
  frame('still after compaction', 0, 0)
  start.visible = true
  frame('return', 2072112, 197760, 325920)
})

test('Two unseen grows retain only the rows before the earliest hidden hole reuse', (t) => {
  const { frame, tile, batch } = buildingBatch(t)
  tile(400, 1200, true)
  const middle = tile(200, 600, true)
  tile(200, 600, true)
  const cold = frame('cold', 800 * 112, 800 * 12)
  middle.visible = false
  batch.update()
  tile(180, 540)
  batch.update()
  tile(350, 1050, true)
  batch.update()
  tile(500, 1500, true)
  batch.update()
  const warm = frame('resumed', 1250 * 112, 1630 * 12, 400 * 112)
  assert.equal(warm.base, cold.base)
  assert.equal(warm.vertex.size, 2304 * 112)
  assert.ok(cold.vertex.destroyed)
  frame('unchanged', 0, 0)
})

test('A new UV field, hidden compaction or expired edit log invalidates the prefix across growth', (t) => {
  const { frame, tile, batch } = buildingBatch(t)
  const first = tile(4200, 12600)
  frame('cold', 4200 * 112, 4200 * 12)
  tile(600, 1800, true)
  const changed = frame('new attributes', 4800 * 112, 4800 * 12)
  first.visible = false
  batch.update()
  tile(5800, 17400, true)
  const compact = frame('compacted out of view', 6400 * 112, 6400 * 12)
  assert.notEqual(compact.base, changed.base)
  for (let i = 0; i < 257; i++) tile(3, 9)
  batch.update()
  const expired = frame('expired while growing', 7171 * 112, 7171 * 12)
  assert.equal(expired.base, compact.base)
  assert.ok(expired.floor > compact.version)
})

test('A cold slab, new attribute and expired edits refill both views without sending unused capacity', (t) => {
  const { frame, tile, batch } = buildingBatch(t)
  tile(3, 3)
  const cold = frame('one triangle', 336, 12)
  assert.equal(cold.vertex.size, 1024 * 112)
  tile(3, 3, true)
  const textured = frame('UV added', 672, 24)
  assert.notEqual(textured.base, cold.base)
  assert.equal(textured.vertex, cold.vertex)
  assert.equal(textured.index, cold.index)
  // The batch changes while no view draws it. Its capacity stays fixed.
  for (let i = 0; i < 257; i++) tile(3, 3)
  batch.update()
  const resumed = frame('after the log expired', 259 * 3 * 112, 259 * 3 * 4)
  assert.equal(resumed.base, textured.base)
  assert.ok(resumed.floor > textured.version)
  assert.equal(resumed.vertex, cold.vertex)
  frame('no more edits', 0, 0)
})
